export const allowedMessageVariables = [
  "condominiumName",
  "filialCode",
  "recipientName",
] as const

export type MessageVariables = Record<
  (typeof allowedMessageVariables)[number],
  string | null
>

export function variablesIn(...values: string[]) {
  const variables = new Set<string>()
  for (const value of values) {
    for (const match of value.matchAll(/\{\{\s*([^{}]*?)\s*\}\}/g)) {
      if (match[1]) variables.add(match[1].trim())
    }
  }
  return [...variables]
}

export function renderMessageTemplate(
  template: string,
  variables: MessageVariables
) {
  return template.replace(
    /\{\{\s*([A-Za-z][A-Za-z0-9]*)\s*\}\}/g,
    (_match, name: string) => variables[name as keyof MessageVariables] ?? ""
  )
}
