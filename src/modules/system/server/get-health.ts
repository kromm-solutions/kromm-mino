export type HealthStatus = {
  status: "ok"
  service: "krommino-api"
}

export function getHealthStatus(): HealthStatus {
  return {
    status: "ok",
    service: "krommino-api",
  }
}
