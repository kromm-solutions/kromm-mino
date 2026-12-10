import { execFileSync, spawn } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

function loadDotEnvIfNeeded() {
  if (process.env.FIRST_USER_EMAIL && process.env.FIRST_USER_PASSWORD) return
  if (!existsSync(".env")) return
  const lines = readFileSync(".env", "utf8").split(/\r?\n/)
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith("#")) continue
    const eqIndex = line.indexOf("=")
    if (eqIndex <= 0) continue
    const key = line.slice(0, eqIndex).trim()
    let value = line.slice(eqIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) {
      process.env[key] = value
    }
  }
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean)

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  throw new Error(
    "Chrome/Chromium binary not found. Set CHROME_BIN to your browser executable."
  )
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitForHttp(url, timeoutMs = 25_000) {
  const startedAt = Date.now()
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url)
      if (response.ok) return response
    } catch {
      // Server still booting.
    }
    await sleep(250)
  }
  throw new Error(`Timed out waiting for ${url}`)
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl)
    this.id = 1
    this.pending = new Map()
    this.events = []
    this.ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data)
      if (message.id) {
        const entry = this.pending.get(message.id)
        if (!entry) return
        this.pending.delete(message.id)
        if (message.error) entry.reject(new Error(message.error.message))
        else entry.resolve(message.result)
      } else {
        this.events.push(message)
      }
    })
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true })
      this.ws.addEventListener("error", reject, { once: true })
    })
  }

  send(method, params = {}) {
    const id = this.id++
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async evalJson(expression) {
    const result = await this.send("Runtime.evaluate", {
      expression: `(async () => JSON.stringify((await (${expression})) ?? null))()`,
      awaitPromise: true,
      returnByValue: true,
    })
    if (result.exceptionDetails) {
      throw new Error(
        result.exceptionDetails.exception?.description ??
          result.exceptionDetails.text ??
          "Runtime.evaluate failed"
      )
    }
    return JSON.parse(result.result.value)
  }

  close() {
    this.ws.close()
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

loadDotEnvIfNeeded()

const PORT = Number(process.env.KROMMINO_E2E_PORT ?? 4179)
const CDP_PORT = Number(process.env.KROMMINO_E2E_CDP_PORT ?? 9229)
const BASE_URL = `http://localhost:${PORT}`
const SHOTS_DIR = process.env.KROMMINO_E2E_SHOTS_DIR ?? null
const CHROME_BIN = findChromeBinary()
const EMAIL = process.env.FIRST_USER_EMAIL
const PASSWORD = process.env.FIRST_USER_PASSWORD

assert(
  Boolean(EMAIL && PASSWORD),
  "FIRST_USER_EMAIL and FIRST_USER_PASSWORD must be configured in env or .env"
)

if (SHOTS_DIR) {
  mkdirSync(SHOTS_DIR, { recursive: true })
}

const chromeProfileDir = mkdtempSync(join(tmpdir(), "krommino-e2e-"))
const previewCommand =
  process.platform === "win32"
    ? ["cmd.exe", ["/c", "pnpm", "preview", "--port", String(PORT)]]
    : ["pnpm", ["preview", "--port", String(PORT)]]

const serverProcess = spawn(previewCommand[0], previewCommand[1], {
  cwd: process.cwd(),
  env: { ...process.env, BETTER_AUTH_URL: BASE_URL },
  stdio: "ignore",
})

let chromeProcess = null
let cdp = null

try {
  // 1. Health, security headers & auth gate checks
  const healthResponse = await waitForHttp(`${BASE_URL}/api/health`)
  assert(
    healthResponse.headers.get("x-content-type-options") === "nosniff",
    "Missing X-Content-Type-Options header"
  )
  assert(
    healthResponse.headers.get("x-frame-options") === "DENY",
    "Missing X-Frame-Options header"
  )
  assert(
    Boolean(healthResponse.headers.get("referrer-policy")),
    "Missing Referrer-Policy header"
  )

  const dbHealthResponse = await fetch(`${BASE_URL}/api/health?check=db`)
  const dbHealthBody = await dbHealthResponse.json()
  assert(
    dbHealthResponse.ok &&
      dbHealthBody.status === "ok" &&
      dbHealthBody.database === "ok",
    `DB health check failed: ${JSON.stringify(dbHealthBody)}`
  )

  const unauthPlatformResponse = await fetch(`${BASE_URL}/api/platform/me`)
  assert(
    unauthPlatformResponse.status === 401,
    `Expected /api/platform/me unauthenticated to return 401, got ${unauthPlatformResponse.status}`
  )

  // 2. Launch headless Chrome & sign in
  chromeProcess = spawn(
    CHROME_BIN,
    [
      "--headless=new",
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${chromeProfileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--window-size=1440,900",
      `${BASE_URL}/iniciar-sesion`,
    ],
    { stdio: "ignore" }
  )

  const targets = await (
    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`)
  ).json()
  const pageTarget = targets.find((item) => item.type === "page") ?? targets[0]
  assert(Boolean(pageTarget?.webSocketDebuggerUrl), "No CDP page target found")

  cdp = new CdpClient(pageTarget.webSocketDebuggerUrl)
  await cdp.connect()
  await cdp.send("Page.enable")
  await cdp.send("Runtime.enable")
  await cdp.send("Network.enable")
  await cdp.send("Page.navigate", { url: `${BASE_URL}/iniciar-sesion` })
  await cdp.evalJson(`(async () => {
    const start = Date.now();
    while (Date.now() - start < 10000) {
      if (window.location.origin === ${JSON.stringify(BASE_URL)}) return true;
      await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('Timed out waiting for login origin: ' + window.location.href);
  })()`)

  const signInResult = await cdp.evalJson(`(async () => {
    const res = await fetch('/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: ${JSON.stringify(EMAIL)},
        password: ${JSON.stringify(PASSWORD)},
      }),
    })
    return { status: res.status, ok: res.ok }
  })()`)
  assert(
    signInResult.ok,
    `Sign-in failed with status ${String(signInResult.status)}`
  )

  async function maybeSaveShot(name) {
    if (!SHOTS_DIR) return
    const shot = await cdp.send("Page.captureScreenshot", { format: "png" })
    writeFileSync(
      join(SHOTS_DIR, `${name}.png`),
      Buffer.from(shot.data, "base64")
    )
  }

  async function checkViewport(label, width, height) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width < 640,
    })
    await sleep(350)

    const metrics = await cdp.evalJson(`(() => {
      const inset = document.querySelector('[data-slot="sidebar-inset"]');
      return {
        overflowX: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        insetOverflowX: inset ? inset.scrollWidth > inset.clientWidth : false,
        insetScrollWidth: inset?.scrollWidth ?? null,
        insetClientWidth: inset?.clientWidth ?? null,
      };
    })()`)

    const consoleErrors = cdp.events
      .filter(
        (event) =>
          (event.method === "Runtime.consoleAPICalled" &&
            event.params?.type === "error") ||
          event.method === "Runtime.exceptionThrown"
      )
      .map((event) => JSON.stringify(event.params))
    const serverErrors = cdp.events
      .filter(
        (event) =>
          event.method === "Network.responseReceived" &&
          event.params?.response?.status >= 400
      )
      .map(
        (event) =>
          `${event.params.response.status} ${event.params.response.url}`
      )

    await maybeSaveShot(`${label}-${width}x${height}`)

    assert(
      !metrics.overflowX,
      `${label} (${width}x${height}) horizontal page overflow: ${metrics.scrollWidth} > ${metrics.innerWidth}`
    )
    assert(
      !metrics.insetOverflowX,
      `${label} (${width}x${height}) sidebar inset overflow: ${metrics.insetScrollWidth} > ${metrics.insetClientWidth}`
    )
    assert(
      consoleErrors.length === 0,
      `${label} (${width}x${height}) console errors: ${consoleErrors.join(" | ")}`
    )
    assert(
      serverErrors.length === 0,
      `${label} (${width}x${height}) HTTP >= 400 responses: ${serverErrors.join(" | ")}`
    )
  }

  async function waitForSettledRoute(routePath) {
    cdp.events = []
    await cdp.send("Page.navigate", { url: `${BASE_URL}${routePath}` })
    const settled = await cdp.evalJson(`(async () => {
      const start = Date.now();
      while (Date.now() - start < 10000) {
        const text = document.body.innerText.trim();
        if (text.length > 0 && !text.includes('Cargando')) {
          return true;
        }
        await new Promise((r) => setTimeout(r, 120));
      }
      return false;
    })()`)
    assert(settled, `Route ${routePath} did not finish loading within 10s`)
    await sleep(450)
  }

  // 3. Audit every core route across desktop & mobile viewports
  const routes = [
    { path: "/", label: "panel" },
    { path: "/solicitudes", label: "solicitudes" },
    { path: "/reservas", label: "reservas" },
    { path: "/estacionamientos", label: "estacionamientos" },
    { path: "/checklists", label: "checklists" },
    { path: "/comunicados", label: "comunicados" },
    { path: "/comites", label: "comites" },
    { path: "/mensajeria", label: "mensajeria" },
    { path: "/filiales", label: "filiales" },
    { path: "/miembros", label: "miembros" },
    { path: "/plataforma", label: "plataforma" },
  ]

  for (const route of routes) {
    await waitForSettledRoute(route.path)
    await checkViewport(route.label, 1440, 900)
    await checkViewport(route.label, 390, 844)
    console.log(`PASS route ${route.path}`)
  }

  // 4. Interactive workflows verification (Desktop 1440x900)
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })

  // 4a. Panel customization drawer
  await waitForSettledRoute("/")
  const customizerOk = await cdp.evalJson(`(async () => {
    const trigger = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Personalizar')
    );
    if (!trigger) return { ok: false, reason: 'No Personalizar button' };
    trigger.click();
    await new Promise((r) => setTimeout(r, 250));
    const sheet = document.querySelector('[data-slot="sheet-content"]');
    if (!sheet) return { ok: false, reason: 'Drawer did not open' };
    const toggle = document.getElementById('widget-demand');
    if (!toggle) return { ok: false, reason: 'Missing widget-demand switch' };
    toggle.click();
    await new Promise((r) => setTimeout(r, 150));
    const canvas = document.querySelector('[data-slot="sidebar-inset"]');
    const hiddenOk = !canvas?.innerText.includes('Demanda de solicitudes');
    toggle.click();
    await new Promise((r) => setTimeout(r, 150));
    const restoredOk = Boolean(canvas?.innerText.includes('Demanda de solicitudes'));
    const doneBtn = [...sheet.querySelectorAll('button')].find((b) =>
      b.textContent?.trim() === 'Listo'
    );
    doneBtn?.click();
    return { ok: Boolean(hiddenOk && restoredOk), hiddenOk, restoredOk };
  })()`)
  assert(
    customizerOk.ok,
    `Panel customizer failed: ${JSON.stringify(customizerOk)}`
  )
  console.log("PASS interactive panel customizer")

  // 4b. Command palette navigation (Sidebar Buscar button -> Estacionamientos)
  const paletteOk = await cdp.evalJson(`(async () => {
    const searchBtn = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Buscar')
    );
    if (!searchBtn) return { ok: false, reason: 'No sidebar Buscar button' };
    searchBtn.click();
    await new Promise((r) => setTimeout(r, 250));
    const input = document.querySelector('[data-slot="command-input"]');
    if (!input) return { ok: false, reason: 'CommandInput missing' };
    const items = [...document.querySelectorAll('[data-slot="command-item"]')];
    const target = items.find((item) =>
      item.textContent?.includes('Estacionamientos')
    );
    if (!target) return { ok: false, reason: 'Estacionamientos command missing' };
    target.click();
    await new Promise((r) => setTimeout(r, 350));
    return { ok: window.location.pathname === '/estacionamientos', path: window.location.pathname };
  })()`)
  assert(paletteOk.ok, `Command palette failed: ${JSON.stringify(paletteOk)}`)
  await maybeSaveShot("command-palette-target")
  console.log("PASS interactive command palette")

  // 4c. Mensajería Stepper presence
  await waitForSettledRoute("/mensajeria")
  const stepperPresent = await cdp.evalJson(
    `Boolean(document.querySelector('[data-slot="stepper"]'))`
  )
  assert(stepperPresent, "Mensajería Stepper not rendered")
  console.log("PASS interactive mensajería stepper")

  // 4d. Solicitudes slide-over Sheet if at least one request exists
  await waitForSettledRoute("/solicitudes")
  const sheetCheck = await cdp.evalJson(`(async () => {
    const detailTrigger = [...document.querySelectorAll('button')].find((btn) =>
      btn.textContent?.trim().startsWith('Fuga') || btn.closest('[data-slot="kanban-item"]')
    );
    if (!detailTrigger) return { skipped: true };
    detailTrigger.click();
    await new Promise((r) => setTimeout(r, 250));
    const hasSheet = Boolean(document.querySelector('[data-slot="sheet-content"]'));
    return { skipped: false, hasSheet };
  })()`)
  assert(
    sheetCheck.skipped || sheetCheck.hasSheet,
    "Solicitudes detail did not open inside Sheet"
  )
  console.log(
    sheetCheck.skipped
      ? "PASS solicitudes route (no seeded items to click)"
      : "PASS interactive solicitudes detail Sheet"
  )

  // 4e. Reservas views check (Cronograma, Calendario, Lista)
  await waitForSettledRoute("/reservas")
  await maybeSaveShot("reservas-cronograma-view")
  const calSwitch = await cdp.evalJson(`(async () => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.trim() === 'Calendario'
    );
    btn?.click();
    await new Promise((r) => setTimeout(r, 300));
    return Boolean(btn && document.querySelector('[data-slot="event-calendar"]'));
  })()`)
  assert(calSwitch, "Reservas Calendario view failed to render")
  await maybeSaveShot("reservas-calendario-view")

  const listSwitch = await cdp.evalJson(`(async () => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.trim() === 'Lista'
    );
    btn?.click();
    await new Promise((r) => setTimeout(r, 250));
    return Boolean(btn);
  })()`)
  assert(listSwitch, "Reservas Lista view failed to render")
  await maybeSaveShot("reservas-lista-view")
  console.log("PASS interactive reservas views (Cronograma, Calendario, Lista)")

  console.log("ALL E2E CHECKS PASSED")
} finally {
  try {
    cdp?.close()
  } catch {
    // Ignore close errors.
  }
  if (chromeProcess?.pid) {
    try {
      chromeProcess.kill("SIGTERM")
    } catch {
      // Ignore kill errors.
    }
  }
  if (serverProcess?.pid) {
    try {
      if (process.platform === "win32") {
        execFileSync(
          "taskkill",
          ["/PID", String(serverProcess.pid), "/T", "/F"],
          { stdio: "ignore" }
        )
      } else {
        serverProcess.kill("SIGTERM")
      }
    } catch {
      // Ignore cleanup errors.
    }
  }
  try {
    rmSync(chromeProfileDir, { recursive: true, force: true })
  } catch {
    // Ignore temp dir cleanup errors.
  }
}
