import { createFileRoute } from "@tanstack/react-router"
import {
  getHealthStatus,
  getReadinessStatus,
} from "@server/modules/system/get-health"

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        if (url.searchParams.get("check") === "db") {
          const { statusCode, payload } = await getReadinessStatus()
          return Response.json(payload, {
            status: statusCode,
            headers: {
              "Cache-Control": "no-store",
            },
          })
        }

        return Response.json(getHealthStatus(), {
          headers: {
            "Cache-Control": "no-store",
          },
        })
      },
    },
  },
})
