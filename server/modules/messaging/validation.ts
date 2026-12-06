import { z } from "zod"

const allowedVariables = new Set([
  "condominiumName",
  "filialCode",
  "recipientName",
])

function variablesIn(text: string) {
  return [...text.matchAll(/\{\{\s*([^{}]*?)\s*\}\}/g)].map((match) =>
    match[1].trim()
  )
}

function addUnknownVariableIssues(
  value: { subject?: string; body?: string },
  context: z.RefinementCtx
) {
  for (const field of ["subject", "body"] as const) {
    const text = value[field]
    if (!text) continue
    for (const variable of variablesIn(text)) {
      if (
        !/^[A-Za-z][A-Za-z0-9]*$/.test(variable) ||
        !allowedVariables.has(variable)
      ) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: `Unsupported template variable: ${variable}`,
        })
      }
    }
    const remaining = text.replace(/\{\{\s*([^{}]*?)\s*\}\}/g, "")
    if (remaining.includes("{{") || remaining.includes("}}")) {
      context.addIssue({
        code: "custom",
        path: [field],
        message: "Template variables must use the {{variableName}} form.",
      })
    }
  }
}

const listMemberSchema = z.object({
  membershipId: z.uuid(),
  unitMembershipId: z.uuid().nullable().optional(),
})

export const createMailSettingsSchema = z
  .object({
    provider: z.enum(["smtp", "sendgrid", "mailgun", "postmark"]),
    fromName: z.string().trim().min(1).max(120),
    fromEmail: z.string().trim().max(254).pipe(z.email()),
    host: z.string().trim().min(1).max(255).nullable().optional(),
    port: z.number().int().min(1).max(65535).nullable().optional(),
    encryption: z.enum(["none", "ssl", "starttls"]).default("starttls"),
    username: z.string().trim().max(255).nullable().optional(),
    credentialReference: z
      .string()
      .trim()
      .regex(/^secretref:\/\/[A-Za-z0-9._/-]+$/)
      .nullable()
      .optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.provider === "smtp" && (!value.host || !value.port)) {
      context.addIssue({
        code: "custom",
        path: ["host"],
        message: "SMTP requires both host and port.",
      })
    }
    if (value.provider === "mailgun" && !value.host) {
      context.addIssue({
        code: "custom",
        path: ["host"],
        message: "Mailgun requires a sending domain.",
      })
    } else if (
      value.provider === "mailgun" &&
      value.host &&
      !/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(
        value.host
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["host"],
        message: "Mailgun requires a valid sending domain.",
      })
    }
  })

export const checkMailSettingsSchema = z.object({
  action: z.literal("check-connection"),
})

export const createMailingListSchema = z.object({
  name: z.string().trim().min(1).max(120),
  members: z.array(listMemberSchema).min(1).max(5000),
})

export const updateMailingListSchema = z
  .object({
    listKey: z.uuid(),
    expectedVersion: z.number().int().positive(),
    name: z.string().trim().min(1).max(120).optional(),
    members: z.array(listMemberSchema).max(5000).optional(),
    status: z.enum(["active", "archived"]).optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.members !== undefined ||
      value.status !== undefined,
    { message: "At least one field must be changed." }
  )

export const createTemplateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    subject: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(20000),
  })
  .superRefine(addUnknownVariableIssues)

export const updateTemplateSchema = z
  .object({
    templateKey: z.uuid(),
    expectedVersion: z.number().int().positive(),
    name: z.string().trim().min(1).max(120).optional(),
    subject: z.string().trim().min(1).max(200).optional(),
    body: z.string().trim().min(1).max(20000).optional(),
    status: z.enum(["active", "archived"]).optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.subject !== undefined ||
      value.body !== undefined ||
      value.status !== undefined,
    { message: "At least one field must be changed." }
  )
  .superRefine(addUnknownVariableIssues)

export const previewMessageSchema = z.object({
  templateVersionId: z.uuid(),
  selection: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("list"), listVersionId: z.uuid() }),
    z.object({
      kind: z.literal("recipients"),
      recipients: z.array(listMemberSchema).min(1).max(1000),
    }),
  ]),
  resolutions: z
    .array(
      z.object({
        email: z.email().transform((value) => value.trim().toLowerCase()),
        recipientRef: z.string().min(1).max(100),
      })
    )
    .max(1000)
    .optional()
    .superRefine((resolutions, context) => {
      if (!resolutions) return
      const seen = new Set<string>()
      for (const [index, resolution] of resolutions.entries()) {
        if (seen.has(resolution.email)) {
          context.addIssue({
            code: "custom",
            path: [index, "email"],
            message: "A recipient email can only be resolved once.",
          })
        }
        seen.add(resolution.email)
      }
    }),
})

export const confirmMessageSchema = z.object({ previewId: z.uuid() })

export const retryMessageSchema = z.object({ campaignId: z.uuid() })

export const idempotencyKeySchema = z.string().trim().min(8).max(120)

export type CreateMailSettingsInput = z.infer<typeof createMailSettingsSchema>
export type CreateMailingListInput = z.infer<typeof createMailingListSchema>
export type UpdateMailingListInput = z.infer<typeof updateMailingListSchema>
export type CreateTemplateInput = z.infer<typeof createTemplateSchema>
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>
export type PreviewMessageInput = z.infer<typeof previewMessageSchema>
