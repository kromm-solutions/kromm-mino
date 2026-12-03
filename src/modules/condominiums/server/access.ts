import { and, eq } from "drizzle-orm"
import { getDatabase } from "@/server/db"
import { condominiumMemberships } from "@/server/db/schema"

export async function getCondominiumMembership(
  condominiumId: string,
  userId: string
) {
  const [membership] = await getDatabase()
    .select({
      id: condominiumMemberships.id,
      role: condominiumMemberships.role,
    })
    .from(condominiumMemberships)
    .where(
      and(
        eq(condominiumMemberships.condominiumId, condominiumId),
        eq(condominiumMemberships.userId, userId)
      )
    )
    .limit(1)

  return membership ?? null
}
