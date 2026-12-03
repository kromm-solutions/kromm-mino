import { relations } from "drizzle-orm"
import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"
import { user } from "./auth"
import { condominiums } from "./condominiums"

export const announcementStatus = pgEnum("announcement_status", [
  "draft",
  "published",
  "archived",
])

export const announcements = pgTable(
  "announcement",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    condominiumId: uuid("condominium_id")
      .notNull()
      .references(() => condominiums.id, { onDelete: "cascade" }),
    authorUserId: text("author_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 160 }).notNull(),
    body: text("body").notNull(),
    status: announcementStatus("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("announcement_condominium_created_idx").on(
      table.condominiumId,
      table.createdAt
    ),
    index("announcement_condominium_visibility_idx").on(
      table.condominiumId,
      table.status,
      table.publishedAt
    ),
  ]
)

export const announcementRelations = relations(announcements, ({ one }) => ({
  condominium: one(condominiums, {
    fields: [announcements.condominiumId],
    references: [condominiums.id],
  }),
  author: one(user, {
    fields: [announcements.authorUserId],
    references: [user.id],
  }),
}))
