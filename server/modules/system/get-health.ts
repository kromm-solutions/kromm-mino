import { sql } from "drizzle-orm"
import { getDatabase } from "@server/db"

export type HealthStatus = {
  status: "ok" | "degraded"
  service: "krommino-api"
  database?: "ok" | "unreachable"
}

export function getHealthStatus(): HealthStatus {
  return {
    status: "ok",
    service: "krommino-api",
  }
}

export async function getReadinessStatus(
  probeDb: () => Promise<unknown> = () => getDatabase().execute(sql`SELECT 1`)
): Promise<{ statusCode: number; payload: HealthStatus }> {
  try {
    await probeDb()
    return {
      statusCode: 200,
      payload: {
        status: "ok",
        service: "krommino-api",
        database: "ok",
      },
    }
  } catch {
    return {
      statusCode: 503,
      payload: {
        status: "degraded",
        service: "krommino-api",
        database: "unreachable",
      },
    }
  }
}
