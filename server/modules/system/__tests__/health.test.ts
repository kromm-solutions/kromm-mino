import { describe, expect, it } from "vitest"
import { getHealthStatus, getReadinessStatus } from "../get-health"

describe("system health and readiness", () => {
  it("returns ok liveness payload without external calls", () => {
    expect(getHealthStatus()).toEqual({
      status: "ok",
      service: "krommino-api",
    })
  })

  it("reports 200 ok when database probe succeeds and 503 degraded when it fails", async () => {
    await expect(getReadinessStatus(async () => [{ ok: 1 }])).resolves.toEqual({
      statusCode: 200,
      payload: {
        status: "ok",
        service: "krommino-api",
        database: "ok",
      },
    })

    await expect(
      getReadinessStatus(async () => {
        throw new Error("connection refused")
      })
    ).resolves.toEqual({
      statusCode: 503,
      payload: {
        status: "degraded",
        service: "krommino-api",
        database: "unreachable",
      },
    })
  })
})
