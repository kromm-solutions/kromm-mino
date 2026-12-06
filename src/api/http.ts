import type { z } from "zod"

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status })
}

export async function parseJsonBody<TSchema extends z.ZodType>(
  request: Request,
  schema: TSchema
): Promise<z.ZodSafeParseResult<z.infer<TSchema>> | null> {
  try {
    return schema.safeParse(await request.json())
  } catch {
    return null
  }
}
