import nodemailer from "nodemailer"

export type ProviderCheckResult =
  | { status: "unconfigured" }
  | { status: "connected" }
  | { status: "failed"; errorCode: string }

export type ProviderSendResult =
  | { status: "unconfigured" }
  | { status: "accepted"; providerMessageId?: string }
  | { status: "delivered"; providerMessageId?: string }
  | { status: "failed"; errorCode: string }
  | { status: "uncertain"; errorCode: string }

export type ProviderMessage = {
  idempotencyKey: string
  to: string
  subject: string
  body: string
}

export type ProviderConfiguration = {
  provider: string
  fromName: string
  fromEmail: string
  host: string | null
  port: number | null
  encryption: string
  username: string | null
  credentialReference: string | null
}

export interface MailProviderAdapter {
  readonly configured: boolean
  checkConnection: (
    configuration: ProviderConfiguration | null
  ) => Promise<ProviderCheckResult>
  send: (
    configuration: ProviderConfiguration,
    message: ProviderMessage
  ) => Promise<ProviderSendResult>
}

const REQUEST_TIMEOUT_MS = 10_000

export function resolveMailCredential(reference: string | null) {
  if (!reference?.startsWith("secretref://")) return null
  const name = reference
    .slice("secretref://".length)
    .replace(/[./-]+/g, "_")
    .toUpperCase()
  if (!name) return null
  return process.env[`KROMMINO_SECRET_${name}`]?.trim() || null
}

function errorForResponse(status: number) {
  if (status === 401 || status === 403) return "credentials_rejected"
  if (status === 404) return "provider_resource_not_found"
  if (status === 429) return "provider_rate_limited"
  if (status >= 500) return "provider_unavailable"
  return `provider_response_${status}`
}

function configuredMailSender(configuration: ProviderConfiguration) {
  const safeName = configuration.fromName.replace(/[\\"]/g, "\\$&")
  return `"${safeName}" <${configuration.fromEmail}>`
}

async function requestProvider(
  url: string,
  init: RequestInit
): Promise<Response> {
  return fetch(url, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
}

function createSmtpTransport(configuration: ProviderConfiguration) {
  if (!configuration.host || !configuration.port) {
    throw new Error("smtp_configuration_incomplete")
  }

  const encryption = configuration.encryption
  const password = configuration.username
    ? resolveMailCredential(configuration.credentialReference)
    : null
  if (configuration.username && !password) {
    throw new Error("smtp_credentials_missing")
  }
  return nodemailer.createTransport({
    host: configuration.host,
    port: configuration.port,
    secure: encryption === "ssl",
    ...(encryption === "starttls" ? { requireTLS: true } : {}),
    ...(encryption === "none" ? { ignoreTLS: true } : {}),
    ...(configuration.username
      ? {
          auth: {
            user: configuration.username,
            pass: password!,
          },
        }
      : {}),
    connectionTimeout: REQUEST_TIMEOUT_MS,
    greetingTimeout: REQUEST_TIMEOUT_MS,
    socketTimeout: 30_000,
  })
}

function smtpErrorResult(error: unknown): ProviderSendResult {
  const smtpError = error as { responseCode?: unknown }
  if (
    typeof smtpError.responseCode === "number" &&
    smtpError.responseCode >= 400 &&
    smtpError.responseCode < 600
  ) {
    return {
      status: "failed",
      errorCode:
        smtpError.responseCode === 535 || smtpError.responseCode === 530
          ? "credentials_rejected"
          : "smtp_server_rejected",
    }
  }

  return { status: "uncertain", errorCode: "smtp_delivery_outcome_unknown" }
}

async function checkSmtpProvider(
  configuration: ProviderConfiguration
): Promise<ProviderCheckResult> {
  try {
    await createSmtpTransport(configuration).verify()
    return { status: "connected" }
  } catch (error) {
    const smtpError = error as { responseCode?: unknown }
    return {
      status: "failed",
      errorCode:
        smtpError.responseCode === 535 || smtpError.responseCode === 530
          ? "credentials_rejected"
          : "smtp_connection_failed",
    }
  }
}

async function sendThroughSmtp(
  configuration: ProviderConfiguration,
  message: ProviderMessage
): Promise<ProviderSendResult> {
  try {
    const result = await createSmtpTransport(configuration).sendMail({
      from: configuredMailSender(configuration),
      to: message.to,
      subject: message.subject,
      text: message.body,
      headers: { "X-Krommino-Idempotency-Key": message.idempotencyKey },
    })
    if (!result.accepted.length) {
      return { status: "failed", errorCode: "smtp_recipient_rejected" }
    }
    return {
      status: "accepted",
      ...(result.messageId ? { providerMessageId: result.messageId } : {}),
    }
  } catch (error) {
    return smtpErrorResult(error)
  }
}

async function checkHttpProvider(
  configuration: ProviderConfiguration,
  credential: string
): Promise<ProviderCheckResult> {
  try {
    let response: Response
    switch (configuration.provider) {
      case "postmark":
        response = await requestProvider("https://api.postmarkapp.com/server", {
          headers: {
            accept: "application/json",
            "x-postmark-server-token": credential,
          },
        })
        break
      case "sendgrid":
        response = await requestProvider(
          "https://api.sendgrid.com/v3/mail/send",
          {
            method: "POST",
            headers: {
              authorization: `Bearer ${credential}`,
              "content-type": "application/json",
            },
            body: JSON.stringify({
              personalizations: [
                { to: [{ email: "validation@example.invalid" }] },
              ],
              from: {
                email: configuration.fromEmail,
                name: configuration.fromName,
              },
              subject: "Krommino connection check",
              content: [
                {
                  type: "text/plain",
                  value:
                    "This request is validated in sandbox mode and is not delivered.",
                },
              ],
              mail_settings: { sandbox_mode: { enable: true } },
            }),
          }
        )
        break
      case "mailgun": {
        if (!configuration.host) {
          return { status: "failed", errorCode: "mailgun_domain_required" }
        }
        const domain = configuration.host.trim().toLowerCase()
        if (
          !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
            domain
          )
        ) {
          return { status: "failed", errorCode: "mailgun_domain_invalid" }
        }
        response = await requestProvider(
          `https://api.mailgun.net/v4/domains/${encodeURIComponent(domain)}`,
          {
            headers: {
              authorization: `Basic ${Buffer.from(`api:${credential}`).toString("base64")}`,
              accept: "application/json",
            },
          }
        )
        break
      }
      default:
        return { status: "failed", errorCode: "smtp_adapter_unavailable" }
    }

    if (!response.ok) {
      return { status: "failed", errorCode: errorForResponse(response.status) }
    }
    if (configuration.provider === "mailgun") {
      const payload = (await response.json().catch(() => null)) as {
        domain?: { state?: string }
      } | null
      if (payload?.domain?.state && payload.domain.state !== "active") {
        return { status: "failed", errorCode: "mailgun_domain_not_active" }
      }
    }
    return { status: "connected" }
  } catch {
    return { status: "failed", errorCode: "provider_network_error" }
  }
}

async function sendThroughHttpProvider(
  configuration: ProviderConfiguration,
  credential: string,
  message: ProviderMessage
): Promise<ProviderSendResult> {
  try {
    let response: Response
    switch (configuration.provider) {
      case "postmark":
        response = await requestProvider("https://api.postmarkapp.com/email", {
          method: "POST",
          headers: {
            accept: "application/json",
            "content-type": "application/json",
            "x-postmark-server-token": credential,
          },
          body: JSON.stringify({
            From: configuredMailSender(configuration),
            To: message.to,
            Subject: message.subject,
            TextBody: message.body,
            Metadata: { idempotencyKey: message.idempotencyKey },
          }),
        })
        break
      case "sendgrid":
        response = await requestProvider(
          "https://api.sendgrid.com/v3/mail/send",
          {
            method: "POST",
            headers: {
              authorization: `Bearer ${credential}`,
              "content-type": "application/json",
            },
            body: JSON.stringify({
              personalizations: [
                {
                  to: [{ email: message.to }],
                  custom_args: { idempotency_key: message.idempotencyKey },
                },
              ],
              from: {
                email: configuration.fromEmail,
                name: configuration.fromName,
              },
              subject: message.subject,
              content: [{ type: "text/plain", value: message.body }],
            }),
          }
        )
        break
      case "mailgun": {
        if (!configuration.host) {
          return { status: "failed", errorCode: "mailgun_domain_required" }
        }
        const domain = configuration.host.trim().toLowerCase()
        if (
          !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
            domain
          )
        ) {
          return { status: "failed", errorCode: "mailgun_domain_invalid" }
        }
        const body = new FormData()
        body.set("from", configuredMailSender(configuration))
        body.set("to", message.to)
        body.set("subject", message.subject)
        body.set("text", message.body)
        body.set("v:idempotency-key", message.idempotencyKey)
        response = await requestProvider(
          `https://api.mailgun.net/v3/${encodeURIComponent(domain)}/messages`,
          {
            method: "POST",
            headers: {
              authorization: `Basic ${Buffer.from(`api:${credential}`).toString("base64")}`,
            },
            body,
          }
        )
        break
      }
      default:
        return { status: "failed", errorCode: "smtp_adapter_unavailable" }
    }

    if (!response.ok) {
      return response.status === 408 || response.status >= 500
        ? { status: "uncertain", errorCode: errorForResponse(response.status) }
        : { status: "failed", errorCode: errorForResponse(response.status) }
    }

    const payload = (await response.json().catch(() => null)) as {
      MessageID?: string
      id?: string
    } | null
    return {
      status: "accepted",
      ...(payload?.MessageID || payload?.id
        ? { providerMessageId: payload.MessageID ?? payload.id }
        : response.headers.get("x-message-id")
          ? { providerMessageId: response.headers.get("x-message-id")! }
          : {}),
    }
  } catch {
    return { status: "uncertain", errorCode: "provider_network_error" }
  }
}

export function createMailProviderAdapter(
  configuration: ProviderConfiguration | null
): MailProviderAdapter {
  const credential = resolveMailCredential(
    configuration?.credentialReference ?? null
  )

  return {
    configured: Boolean(
      configuration &&
      (configuration.provider === "smtp"
        ? configuration.host &&
          configuration.port &&
          (!configuration.username || credential)
        : credential)
    ),
    async checkConnection(candidate) {
      if (!candidate) return { status: "unconfigured" }
      if (candidate.provider === "smtp") {
        if (!candidate.host || !candidate.port) {
          return { status: "unconfigured" }
        }
        if (
          candidate.username &&
          !resolveMailCredential(candidate.credentialReference)
        ) {
          return { status: "failed", errorCode: "credential_missing" }
        }
        return checkSmtpProvider(candidate)
      }
      if (!candidate.credentialReference) return { status: "unconfigured" }
      const secret = resolveMailCredential(candidate.credentialReference)
      if (!secret) return { status: "failed", errorCode: "credential_missing" }
      return checkHttpProvider(candidate, secret)
    },
    async send(candidate, message) {
      if (candidate.provider === "smtp") {
        if (!candidate.host || !candidate.port)
          return { status: "unconfigured" }
        if (
          candidate.username &&
          !resolveMailCredential(candidate.credentialReference)
        ) {
          return { status: "failed", errorCode: "credential_missing" }
        }
        return sendThroughSmtp(candidate, message)
      }
      if (!candidate.credentialReference) return { status: "unconfigured" }
      const secret = resolveMailCredential(candidate.credentialReference)
      if (!secret) return { status: "failed", errorCode: "credential_missing" }
      return sendThroughHttpProvider(candidate, secret, message)
    },
  }
}

export const unconfiguredMailProvider = createMailProviderAdapter(null)
