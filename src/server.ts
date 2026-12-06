import {
  createServerEntry,
  createStartHandler,
  defaultStreamHandler,
} from "@tanstack/react-start/server"
import { applySecurityHeaders } from "@server/modules/system/security-headers"

const baseFetch = createStartHandler(defaultStreamHandler)

export default createServerEntry({
  async fetch(request, ...rest) {
    const response = await baseFetch(request, ...rest)
    return applySecurityHeaders(response, request)
  },
})
