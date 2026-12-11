import { describe, expect, it } from "vitest"
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
} from "../validation"

describe("announcements validation schemas", () => {
  it("allows valid published announcement when expiresAt is after publishedAt", () => {
    const parsed = createAnnouncementSchema.safeParse({
      title: "  Corte programado de agua  ",
      body: "  Mañana de 08:00 a 11:00 h.  ",
      status: "published",
      publishedAt: "2026-12-06T08:00:00Z",
      expiresAt: "2026-12-07T08:00:00Z",
    })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.title).toBe("Corte programado de agua")
      expect(parsed.data.publishedAt).toBeInstanceOf(Date)
    }
  })

  it("rejects draft announcements with a publication date", () => {
    const parsed = createAnnouncementSchema.safeParse({
      title: "Borrador inválido",
      body: "Contenido",
      status: "draft",
      publishedAt: "2026-12-06T08:00:00Z",
    })
    expect(parsed.success).toBe(false)
  })

  it("rejects empty updates and expiration dates earlier than publication", () => {
    expect(updateAnnouncementSchema.safeParse({}).success).toBe(false)
    expect(
      updateAnnouncementSchema.safeParse({
        status: "published",
        publishedAt: "2026-12-07T08:00:00Z",
        expiresAt: "2026-12-06T08:00:00Z",
      }).success
    ).toBe(false)
  })
})
