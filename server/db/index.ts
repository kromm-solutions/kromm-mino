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

  client = postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  })

  return drizzle(client, { schema })
}

export type Database = ReturnType<typeof createDatabase>
type DatabaseClient = ReturnType<typeof postgres>

let database: Database | undefined
let client: DatabaseClient | undefined

export function getDatabase(): Database {
  database ??= createDatabase()
  return database
}

export async function closeDatabase() {
  if (!client) return

  const activeClient = client
  client = undefined
  database = undefined
  await activeClient.end({ timeout: 5 })
}
