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
  checkConnection(
    configuration: ProviderConfiguration | null
  ): Promise<ProviderCheckResult>
  send(
    configuration: ProviderConfiguration,
    message: ProviderMessage
  ): Promise<ProviderSendResult>
}

export const unconfiguredMailProvider: MailProviderAdapter = {
  configured: false,
  async checkConnection() {
    return { status: "unconfigured" }
  },
  async send() {
    return { status: "unconfigured" }
  },
}
