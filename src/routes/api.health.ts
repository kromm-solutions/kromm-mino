import { createFileRoute } from "@tanstack/react-router"
import { getHealthStatus } from "@/modules/system/server/get-health"

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: () =>
        Response.json(getHealthStatus(), {
          headers: {
            "Cache-Control": "no-store",
          },
        }),
    },
  },
})
