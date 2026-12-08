import { isNotNull, relations, sql } from "drizzle-orm"
import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { user } from "./auth"
import { condominiumMemberships, condominiums } from "./condominiums"
import { unitMemberships } from "./units"

export const mailProvider = pgEnum("mail_provider", [
  "smtp",
  "sendgrid",
  "mailgun",
  "postmark",
])

export const mailEncryption = pgEnum("mail_encryption", [
  "none",
  "ssl",
  "starttls",
])

export const mailingListStatus = pgEnum("mailing_list_status", [
  "active",
  "archived",
])

export const messageTemplateStatus = pgEnum("message_template_status", [
  "active",
  "archived",
])

export const messageCampaignStatus = pgEnum("message_campaign_status", [
  "pending",
  "processing",
  "partial",
  "complete",
  "needs_reconciliation",
  "provider_unconfigured",
])

export const messageRecipientStatus = pgEnum("message_recipient_status", [
  "pending",
  "processing",
  "accepted",
  "delivered",
  "failed",
  "needs_reconciliation",
])

export type FrozenMessageRecipient = {
  membershipId: string
  unitMembershipId: string | null
  email: string
  recipientName: string
  filialCode: string | null
  subject: string
  body: string
}

export type MessageSelectionSnapshot = {
  kind: "list" | "recipients"
  listVersionId?: string
  recipients?: Array<{
    membershipId: string
    unitMembershipId: string | null
  }>
}

export type MessageResolutionSnapshot = Array<{
  email: string
  recipientRef: string
}>

export const condominiumMailSettings = pgTable(
  "condominium_mail_settings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    provider: mailProvider("provider").notNull(),
    fromName: varchar("from_name", { length: 120 }).notNull(),
    fromEmail: varchar("from_email", { length: 254 }).notNull(),
    host: varchar("host", { length: 255 }),
    port: integer("port"),
    encryption: mailEncryption("encryption").notNull().default("starttls"),
    username: varchar("username", { length: 255 }),
    credentialReference: text("credential_reference"),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("condominium_mail_settings_condominium_unique_idx").on(
      table.condominiumId
    ),
  ]
)

export const mailingListVersions = pgTable(
  "mailing_list_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listKey: uuid("list_key").notNull(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    version: integer("version").notNull(),
    status: mailingListStatus("status").notNull().default("active"),
    isCurrent: boolean("is_current").notNull().default(true),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("mailing_list_version_key_unique_idx").on(
      table.condominiumId,
      table.listKey,
      table.version
    ),
    uniqueIndex("mailing_list_current_key_unique_idx")
      .on(table.condominiumId, table.listKey)
      .where(sql`${table.isCurrent} = true`),
    index("mailing_list_current_lookup_idx").on(
      table.condominiumId,
      table.isCurrent,
      table.status
    ),
  ]
)

export const mailingListMembers = pgTable(
  "mailing_list_member",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listVersionId: uuid("list_version_id")
      .notNull()
      .references(() => mailingListVersions.id, { onDelete: "cascade" }),
    condominiumMembershipId: uuid("condominium_membership_id")
      .notNull()
      .references(() => condominiumMemberships.id, { onDelete: "cascade" }),
    unitMembershipId: uuid("unit_membership_id").references(
      () => unitMemberships.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("mailing_list_member_version_idx").on(table.listVersionId),
    index("mailing_list_member_membership_idx").on(
      table.condominiumMembershipId
    ),
  ]
)

export const messageTemplateVersions = pgTable(
  "message_template_version",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    templateKey: uuid("template_key").notNull(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    version: integer("version").notNull(),
    subject: varchar("subject", { length: 200 }).notNull(),
    body: text("body").notNull(),
    status: messageTemplateStatus("status").notNull().default("active"),
    isCurrent: boolean("is_current").notNull().default(true),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("message_template_version_key_unique_idx").on(
      table.condominiumId,
      table.templateKey,
      table.version
    ),
    uniqueIndex("message_template_current_key_unique_idx")
      .on(table.condominiumId, table.templateKey)
      .where(sql`${table.isCurrent} = true`),
    index("message_template_current_lookup_idx").on(
      table.condominiumId,
      table.isCurrent,
      table.status
    ),
  ]
)

export const messagePreviews = pgTable(
  "message_preview",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    listVersionId: uuid("list_version_id").references(
      () => mailingListVersions.id,
      { onDelete: "restrict" }
    ),
    templateVersionId: uuid("template_version_id")
      .notNull()
      .references(() => messageTemplateVersions.id, { onDelete: "restrict" }),
    selection: jsonb("selection").$type<MessageSelectionSnapshot>().notNull(),
    resolutions: jsonb("resolutions")
      .$type<MessageResolutionSnapshot>()
      .notNull(),
    recipients: jsonb("recipients").$type<FrozenMessageRecipient[]>().notNull(),
    subjectTemplate: varchar("subject_template", { length: 200 }).notNull(),
    bodyTemplate: text("body_template").notNull(),
    snapshotHash: varchar("snapshot_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("message_preview_owner_expiry_idx").on(
      table.condominiumId,
      table.createdByUserId,
      table.expiresAt
    ),
  ]
)

export const messageCampaigns = pgTable(
  "message_campaign",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    previewId: uuid("preview_id").references(() => messagePreviews.id, {
      onDelete: "restrict",
    }),
    listVersionId: uuid("list_version_id").references(
      () => mailingListVersions.id,
      { onDelete: "restrict" }
    ),
    templateVersionId: uuid("template_version_id")
      .notNull()
      .references(() => messageTemplateVersions.id, { onDelete: "restrict" }),
    templateVersion: integer("template_version").notNull(),
    subjectTemplate: varchar("subject_template", { length: 200 }).notNull(),
    bodyTemplate: text("body_template").notNull(),
    status: messageCampaignStatus("status")
      .notNull()
      .default("provider_unconfigured"),
    idempotencyKey: varchar("idempotency_key", { length: 120 }).notNull(),
    requestHash: varchar("request_hash", { length: 64 }).notNull(),
    retryOfCampaignId: uuid("retry_of_campaign_id").references(
      (): AnyPgColumn => messageCampaigns.id,
      { onDelete: "restrict" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("message_campaign_idempotency_unique_idx").on(
      table.condominiumId,
      table.idempotencyKey
    ),
    uniqueIndex("message_campaign_preview_unique_idx").on(table.previewId),
    index("message_campaign_condominium_created_idx").on(
      table.condominiumId,
      table.createdAt
    ),
    index("message_campaign_retry_parent_idx").on(table.retryOfCampaignId),
  ]
)

export const messageRecipients = pgTable(
  "message_recipient",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => messageCampaigns.id, { onDelete: "cascade" }),
    recipientKey: varchar("recipient_key", { length: 64 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    recipientName: varchar("recipient_name", { length: 120 }).notNull(),
    filialCode: varchar("filial_code", { length: 40 }),
    subjectSnapshot: varchar("subject_snapshot", { length: 200 }).notNull(),
    bodySnapshot: text("body_snapshot").notNull(),
    status: messageRecipientStatus("status").notNull().default("pending"),
    providerMessageId: varchar("provider_message_id", { length: 255 }),
    errorCode: varchar("error_code", { length: 120 }),
    attemptCount: integer("attempt_count").notNull().default(0),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
    retryOfRecipientId: uuid("retry_of_recipient_id").references(
      (): AnyPgColumn => messageRecipients.id,
      { onDelete: "restrict" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("message_recipient_campaign_key_unique_idx").on(
      table.campaignId,
      table.recipientKey
    ),
    index("message_recipient_retry_parent_idx").on(table.retryOfRecipientId),
    uniqueIndex("message_recipient_retry_once_unique_idx")
      .on(table.retryOfRecipientId)
      .where(isNotNull(table.retryOfRecipientId)),
    index("message_recipient_campaign_status_idx").on(
      table.campaignId,
      table.status
    ),
  ]
)

export const mailSettingsRelations = relations(
  condominiumMailSettings,
  ({ one }) => ({
    condominium: one(condominiums, {
      fields: [condominiumMailSettings.condominiumId],
      references: [condominiums.id],
    }),
  })
)

export const mailingListRelations = relations(
  mailingListVersions,
  ({ one, many }) => ({
    condominium: one(condominiums, {
      fields: [mailingListVersions.condominiumId],
      references: [condominiums.id],
    }),
    createdBy: one(user, {
      fields: [mailingListVersions.createdByUserId],
      references: [user.id],
    }),
    members: many(mailingListMembers),
  })
)

export const mailingListMemberRelations = relations(
  mailingListMembers,
  ({ one }) => ({
    list: one(mailingListVersions, {
      fields: [mailingListMembers.listVersionId],
      references: [mailingListVersions.id],
    }),
    membership: one(condominiumMemberships, {
      fields: [mailingListMembers.condominiumMembershipId],
      references: [condominiumMemberships.id],
    }),
    unitMembership: one(unitMemberships, {
      fields: [mailingListMembers.unitMembershipId],
      references: [unitMemberships.id],
    }),
  })
)

export const messageTemplateRelations = relations(
  messageTemplateVersions,
  ({ one }) => ({
    condominium: one(condominiums, {
      fields: [messageTemplateVersions.condominiumId],
      references: [condominiums.id],
    }),
    createdBy: one(user, {
      fields: [messageTemplateVersions.createdByUserId],
      references: [user.id],
    }),
  })
)

export const messagePreviewRelations = relations(
  messagePreviews,
  ({ one }) => ({
    condominium: one(condominiums, {
      fields: [messagePreviews.condominiumId],
      references: [condominiums.id],
    }),
    list: one(mailingListVersions, {
      fields: [messagePreviews.listVersionId],
      references: [mailingListVersions.id],
    }),
    template: one(messageTemplateVersions, {
      fields: [messagePreviews.templateVersionId],
      references: [messageTemplateVersions.id],
    }),
  })
)

export const messageCampaignRelations = relations(
  messageCampaigns,
  ({ one, many }) => ({
    condominium: one(condominiums, {
      fields: [messageCampaigns.condominiumId],
      references: [condominiums.id],
    }),
    recipients: many(messageRecipients),
    preview: one(messagePreviews, {
      fields: [messageCampaigns.previewId],
      references: [messagePreviews.id],
    }),
  })
)

export const messageRecipientRelations = relations(
  messageRecipients,
  ({ one }) => ({
    campaign: one(messageCampaigns, {
      fields: [messageRecipients.campaignId],
      references: [messageCampaigns.id],
    }),
  })
)
