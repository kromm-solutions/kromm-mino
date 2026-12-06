import process from "node:process"
import { closeDatabase } from "@server/db"
import { dispatchMessageCampaigns } from "@server/modules/messaging/dispatch"
import { z } from "zod"

const workerConfigSchema = z.object({
  MESSAGING_WORKER_INTERVAL_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(15_000),
})

const { MESSAGING_WORKER_INTERVAL_MS: intervalMs } = workerConfigSchema.parse(
  process.env
)

let stopping = false
let runningCycle: Promise<void> | undefined
let shutdown: Promise<void> | undefined

async function runCycle() {
  if (stopping || runningCycle) return runningCycle

  runningCycle = (async () => {
    try {
      const result = await dispatchMessageCampaigns()
      if (result.attemptedRecipients > 0) {
        console.info(
          `[messaging-worker] Procesados ${result.attemptedRecipients} destinatarios en ${result.campaignsVisited} campañas.`
        )
      }
    } catch (error) {
      console.error("[messaging-worker] Falló el ciclo de campañas.", error)
    }
  })().finally(() => {
    runningCycle = undefined
  })

  return runningCycle
}

const timer = setInterval(() => void runCycle(), intervalMs)
console.info(
  `[messaging-worker] Activo; intervalo de ${intervalMs} ms. Las campañas confirmadas se enviarán a los destinatarios guardados.`
)
void runCycle()

function stopWorker(signal: NodeJS.Signals) {
  if (shutdown) return shutdown

  stopping = true
  clearInterval(timer)
  console.info(`[messaging-worker] Recibida ${signal}; cerrando.`)
  shutdown = (async () => {
    await runningCycle
    await closeDatabase()
  })()

  return shutdown
}

function handleShutdown(signal: NodeJS.Signals) {
  void stopWorker(signal).catch((error: unknown) => {
    console.error("[messaging-worker] Error durante el cierre.", error)
    process.exitCode = 1
  })
}

process.once("SIGINT", () => handleShutdown("SIGINT"))
process.once("SIGTERM", () => handleShutdown("SIGTERM"))
