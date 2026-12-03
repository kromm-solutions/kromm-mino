import "dotenv/config"
import { env } from "node:process"
import { defineConfig } from "drizzle-kit"

const databaseUrl = env.DATABASE_URL
if (!databaseUrl) {
  throw new Error("Set DATABASE_URL before running a Drizzle command.")
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
})
