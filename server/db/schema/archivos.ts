import { relations, sql } from "drizzle-orm"
import {
  bigint,
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core"
import { user } from "./auth"
import { condominiumMemberships, condominiums } from "./condominiums"

export const condominiumFileKind = pgEnum("condominium_file_kind", [
  "folder",
  "file",
])

export const condominiumFiles = pgTable(
  "condominium_file",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references(
      (): AnyPgColumn => condominiumFiles.id,
      { onDelete: "cascade" }
    ),
    kind: condominiumFileKind("kind").notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    extension: varchar("extension", { length: 32 }).notNull().default(""),
    mimeType: varchar("mime_type", { length: 180 })
      .notNull()
      .default("application/octet-stream"),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull().default(0),
    storageKey: text("storage_key"),
    ownerMembershipId: uuid("owner_membership_id").references(
      () => condominiumMemberships.id,
      { onDelete: "set null" }
    ),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    updatedByUserId: text("updated_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    isFavorite: boolean("is_favorite").notNull().default(false),
    trashedAt: timestamp("trashed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("condominium_file_condo_parent_idx").on(
      table.condominiumId,
      table.parentId
    ),
    index("condominium_file_condo_trashed_idx").on(
      table.condominiumId,
      table.trashedAt
    ),
    index("condominium_file_condo_favorite_idx").on(
      table.condominiumId,
      table.isFavorite
    ),
    uniqueIndex("condominium_file_active_name_unique_idx")
      .on(
        table.condominiumId,
        sql`COALESCE(${table.parentId}, '00000000-0000-0000-0000-000000000000'::uuid)`,
        sql`LOWER(${table.name})`
      )
      .where(sql`${table.trashedAt} IS NULL`),
  ]
)

export const condominiumFileRelations = relations(
  condominiumFiles,
  ({ one }) => ({
    condominium: one(condominiums, {
      fields: [condominiumFiles.condominiumId],
      references: [condominiums.id],
    }),
    parent: one(condominiumFiles, {
      fields: [condominiumFiles.parentId],
      references: [condominiumFiles.id],
    }),
    ownerMembership: one(condominiumMemberships, {
      fields: [condominiumFiles.ownerMembershipId],
      references: [condominiumMemberships.id],
    }),
    createdBy: one(user, {
      fields: [condominiumFiles.createdByUserId],
      references: [user.id],
    }),
    updatedBy: one(user, {
      fields: [condominiumFiles.updatedByUserId],
      references: [user.id],
    }),
  })
)
