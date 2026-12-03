import "dotenv/config"
import { env } from "node:process"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import * as schema from "./schema"

function createDatabase() {
  const connectionString = env.DATABASE_URL
  if (!connectionString) {
    throw new Error("DATABASE_URL must be set before using the database.")
  }

  const client = postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  })

  return drizzle(client, { schema })
}

export type Database = ReturnType<typeof createDatabase>

let database: Database | undefined

export function getDatabase(): Database {
  database ??= createDatabase()
  return database
}
