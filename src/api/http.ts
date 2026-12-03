import { z } from "zod"

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status })
}

export async function parseJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema
): Promise<z.ZodSafeParseResult<z.infer<Schema>> | null> {
  try {
    return schema.safeParse(await request.json())
  } catch {
    return null
  }
}
