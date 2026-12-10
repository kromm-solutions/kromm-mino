import type { MailingList, MessageTemplate } from "../services/mensajeria-api"

export type MensajeriaArchiveTarget =
  | { kind: "template"; item: MessageTemplate }
  | { kind: "list"; item: MailingList }
  | null
