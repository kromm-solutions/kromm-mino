import { eq, isNull } from "drizzle-orm"
import { createHash, randomBytes } from "node:crypto"
import process from "node:process"
import { z } from "zod"
import { auth } from "@server/auth/better-auth"
import { closeDatabase, getDatabase } from "@server/db"
import {
  announcements,
  checklistRunTasks,
  checklistRuns,
  checklistVersionTasks,
  checklistVersions,
  checklists,
  committees,
  condominiumInvitationEvents,
  condominiumInvitations,
  condominiumMemberships,
  condominiums,
  condominiumUnits,
  parkingAssignments,
  parkingBuildings,
  parkingSpaces,
  plans,
  requestCategories,
  requests,
  reservableSpacePolicies,
  reservableSpaceSchedules,
  reservableSpaces,
  reservations,
  user,
} from "@server/db/schema"

// Env is a trust boundary: fail with the variable names instead of a Zod dump.
const seedUserSchema = z.object({
  FIRST_USER_NAME: z.string().trim().min(1).max(120),
  FIRST_USER_EMAIL: z.email().trim().toLowerCase(),
  FIRST_USER_PASSWORD: z.string().min(12).max(128),
})

const INVITABLE_SEED_ACCOUNTS = [
  { name: "Camila Rojas", email: "camila.rojas@krommino.local" },
  { name: "Diego Morales", email: "diego.morales@krommino.local" },
  { name: "Valeria Silva", email: "valeria.silva@krommino.local" },
  { name: "Mateo Herrera", email: "mateo.herrera@krommino.local" },
  { name: "Sofía Castro", email: "sofia.castro@krommino.local" },
] as const

const PLATFORM_ADMIN_ACCOUNT = {
  name: "Dueño de Plataforma",
  email: "plataforma@krommino.local",
} as const

const SAMPLE_PENDING_INVITATIONS = [
  {
    email: "lucia.fernandez@krommino.local",
    role: "resident" as const,
    status: "provider_unconfigured" as const,
  },
  {
    email: "tomas.vega@krommino.local",
    role: "finance" as const,
    status: "pending" as const,
  },
] as const

const DEFAULT_PLANS = [
  {
    code: "starter",
    name: "Inicial",
    description: "Ideal para condominios pequeños con hasta 5 asientos.",
    maxSeats: 5,
    maxStorageBytes: 1_073_741_824, // 1 GB
    isDefault: true,
    isActive: true,
  },
  {
    code: "pro",
    name: "Profesional",
    description: "Para comunidades medianas con hasta 25 asientos.",
    maxSeats: 25,
    maxStorageBytes: null,
    isDefault: false,
    isActive: true,
  },
  {
    code: "enterprise",
    name: "Empresarial",
    description: "Para condominios grandes o complejos con hasta 100 asientos.",
    maxSeats: 100,
    maxStorageBytes: null,
    isDefault: false,
    isActive: true,
  },
  {
    code: "unlimited",
    name: "Ilimitado",
    description: "Sin límite de asientos para cuentas corporativas.",
    maxSeats: null,
    maxStorageBytes: null,
    isDefault: false,
    isActive: true,
  },
] as const

async function ensurePlans() {
  const db = getDatabase()
  let defaultPlanId: string | null = null

  for (const plan of DEFAULT_PLANS) {
    const existing = await db
      .select({
        id: plans.id,
        isDefault: plans.isDefault,
        maxStorageBytes: plans.maxStorageBytes,
      })
      .from(plans)
      .where(eq(plans.code, plan.code))
      .limit(1)
      .then((rows) => rows.at(0))

    if (existing) {
      if (existing.maxStorageBytes === null && plan.maxStorageBytes !== null) {
        await db
          .update(plans)
          .set({
            maxStorageBytes: plan.maxStorageBytes,
            updatedAt: new Date(),
          })
          .where(eq(plans.id, existing.id))
      }
      if (plan.isDefault || existing.isDefault) {
        defaultPlanId ??= existing.id
      }
      continue
    }

    const [created] = await db
      .insert(plans)
      .values(plan)
      .returning({ id: plans.id })
    if (plan.isDefault) defaultPlanId = created.id
  }

  if (defaultPlanId) {
    await db
      .update(condominiums)
      .set({ planId: defaultPlanId, updatedAt: new Date() })
      .where(isNull(condominiums.planId))
  }

  console.info(`[seed] Planes disponibles (${DEFAULT_PLANS.length}).`)
  return defaultPlanId
}

async function ensureAccount(input: {
  name: string
  email: string
  password: string
}) {
  const db = getDatabase()
  const existing = await db
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1)
    .then((rows) => rows.at(0))
  if (existing) return { ...existing, created: false as const }

  const { user: createdUser } = await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: input.email,
      password: input.password,
    },
  })
  console.info(`[seed] Cuenta ${createdUser.email} creada.`)
  return {
    id: createdUser.id,
    email: createdUser.email,
    created: true as const,
  }
}

async function ensureUser() {
  const config = seedUserSchema.parse(process.env)
  const account = await ensureAccount({
    name: config.FIRST_USER_NAME,
    email: config.FIRST_USER_EMAIL,
    password: config.FIRST_USER_PASSWORD,
  })
  await getDatabase()
    .update(user)
    .set({ isPlatformAdmin: true })
    .where(eq(user.id, account.id))

  return {
    id: account.id,
    email: account.email,
    password: config.FIRST_USER_PASSWORD,
  }
}

async function ensurePlatformAdminAccount(password: string) {
  const account = await ensureAccount({
    ...PLATFORM_ADMIN_ACCOUNT,
    password,
  })
  await getDatabase()
    .update(user)
    .set({ isPlatformAdmin: true })
    .where(eq(user.id, account.id))
  console.info(`[seed] Administrador de plataforma: ${account.email}`)
}

async function ensureInvitableAccounts(password: string) {
  for (const account of INVITABLE_SEED_ACCOUNTS) {
    await ensureAccount({ ...account, password })
  }
  console.info(
    `[seed] Cuentas invitables disponibles (${INVITABLE_SEED_ACCOUNTS.length}): ${INVITABLE_SEED_ACCOUNTS.map((a) => a.email).join(", ")}`
  )
}

async function seedSampleInvitations(
  condominiumId: string,
  actorUserId: string
) {
  const db = getDatabase()
  const existing = await db
    .select({ id: condominiumInvitations.id })
    .from(condominiumInvitations)
    .where(eq(condominiumInvitations.condominiumId, condominiumId))
    .limit(1)
    .then((rows) => rows.at(0))
  if (existing) return

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  for (const item of SAMPLE_PENDING_INVITATIONS) {
    const tokenHash = createHash("sha256")
      .update(randomBytes(32).toString("base64url"))
      .digest("hex")

    const [invitation] = await db
      .insert(condominiumInvitations)
      .values({
        condominiumId,
        email: item.email,
        role: item.role,
        invitedByUserId: actorUserId,
        tokenHash,
        status: item.status,
        expiresAt,
        lastSentAt: item.status === "pending" ? new Date() : null,
        deliveryErrorCode:
          item.status === "provider_unconfigured"
            ? "provider_unconfigured"
            : null,
      })
      .returning({ id: condominiumInvitations.id })

    await db.insert(condominiumInvitationEvents).values({
      invitationId: invitation.id,
      actorUserId,
      type: item.status === "pending" ? "sent" : "provider_unconfigured",
      errorCode:
        item.status === "provider_unconfigured"
          ? "provider_unconfigured"
          : null,
    })
  }

  console.info(
    `[seed] Invitaciones de ejemplo creadas (${SAMPLE_PENDING_INVITATIONS.length}).`
  )
}

async function seedCondominium(
  actorUserId: string,
  name: string,
  defaultPlanId: string | null,
  data: {
    units: Array<{
      building: string
      number: string
      floor: number
      area: string
      coefficient: string
    }>
    categories: Array<{
      name: string
      group: "administration" | "finance" | "security" | "all"
      isInternal?: boolean
    }>
    requests: Array<{
      title: string
      description: string
      categoryName: string
      status: "new" | "in_progress" | "resolved" | "closed"
      unitNumber?: string
      daysAgo: number
    }>
    spaces: Array<{
      name: string
      description: string
      terms: string
      requiresApproval: boolean
    }>
    announcements: Array<{
      title: string
      body: string
      status: "draft" | "published"
      daysAgo: number
    }>
    committee?: { name: string }
    parking?: { building: string; spaces: string[] }
    checklist?: { name: string; tasks: string[] }
  }
) {
  const db = getDatabase()
  const existing = await db
    .select({ id: condominiums.id })
    .from(condominiums)
    .where(eq(condominiums.name, name))
    .limit(1)
    .then((rows) => rows.at(0))
  if (existing) {
    console.info(`[seed] "${name}" ya existe; se omite.`)
    return existing.id
  }

  const [condo] = await db
    .insert(condominiums)
    .values({ name, planId: defaultPlanId })
    .returning({ id: condominiums.id })

  await db.insert(condominiumMemberships).values({
    condominiumId: condo.id,
    userId: actorUserId,
    role: "owner",
  })

  const unitRows = await db
    .insert(condominiumUnits)
    .values(
      data.units.map((u) => ({
        condominiumId: condo.id,
        building: u.building,
        number: u.number,
        code: `${u.building}-${u.number}`.toLowerCase().replace(/\s+/g, "-"),
        floor: u.floor,
        area: u.area,
        coefficient: u.coefficient,
        status: "active" as const,
      }))
    )
    .returning({ id: condominiumUnits.id, number: condominiumUnits.number })

  const categoryRows = await db
    .insert(requestCategories)
    .values(
      data.categories.map((c) => ({
        condominiumId: condo.id,
        name: c.name,
        group: c.group,
        isInternal: c.isInternal ?? false,
        status: "active" as const,
      }))
    )
    .returning({ id: requestCategories.id, name: requestCategories.name })

  const categoryByName = new Map(categoryRows.map((c) => [c.name, c.id]))
  const unitByNumber = new Map(unitRows.map((u) => [u.number, u.id]))

  if (data.requests.length > 0) {
    await db.insert(requests).values(
      data.requests.map((r) => ({
        condominiumId: condo.id,
        unitId: r.unitNumber ? (unitByNumber.get(r.unitNumber) ?? null) : null,
        createdByUserId: actorUserId,
        title: r.title,
        description: r.description,
        categoryId: categoryByName.get(r.categoryName)!,
        status: r.status,
        createdAt: daysAgo(r.daysAgo),
        updatedAt: daysAgo(Math.max(0, r.daysAgo - 1)),
      }))
    )
  }

  for (const s of data.spaces) {
    const [space] = await db
      .insert(reservableSpaces)
      .values({
        condominiumId: condo.id,
        createdByUserId: actorUserId,
        name: s.name,
        description: s.description,
        isActive: true,
        currentPolicyVersion: 1,
      })
      .returning({ id: reservableSpaces.id })

    const [policy] = await db
      .insert(reservableSpacePolicies)
      .values({
        spaceId: space.id,
        version: 1,
        timezone: "America/Santiago",
        blockMode: "hourly",
        minDurationMinutes: 60,
        maxDurationMinutes: 240,
        maxPeople: 20,
        physicalCapacity: 30,
        maxConcurrentPeople: 30,
        maxReservationsPerBranchPerDay: 1,
        maxReservationsPerBranchPerWeek: 2,
        maxReservationsPerYear: 24,
        minMinutesBetweenStarts: 60,
        maxReservationsPerSlot: 1,
        requiresApproval: s.requiresApproval,
        allowHolidayBookings: false,
        terms: s.terms,
        createdByUserId: actorUserId,
      })
      .returning({ id: reservableSpacePolicies.id })

    // Lun-Dom (0=Dom..6=Sab) available 10:00-22:00
    for (let day = 0; day <= 6; day++) {
      await db.insert(reservableSpaceSchedules).values({
        policyId: policy.id,
        dayOfWeek: day,
        mode: "available",
        opensAt: "10:00:00",
        closesAt: "22:00:00",
      })
    }

    // one sample reservation for the first unit
    const firstUnit = unitRows.at(0)
    if (firstUnit) {
      const start = nextSlot()
      const end = new Date(start.getTime() + 2 * 60 * 60 * 1000)
      await db.insert(reservations).values({
        condominiumId: condo.id,
        spaceId: space.id,
        unitId: firstUnit.id,
        policyId: policy.id,
        policyVersion: 1,
        createdByUserId: actorUserId,
        startAt: start,
        endAt: end,
        attendeeCount: 10,
        note: "Cumpleaños familiar",
        acceptedTerms: s.terms,
        termsAcceptedAt: new Date(),
        status: s.requiresApproval ? "pending" : "approved",
      })
    }
  }

  if (data.announcements.length > 0) {
    await db.insert(announcements).values(
      data.announcements.map((a) => ({
        condominiumId: condo.id,
        authorUserId: actorUserId,
        title: a.title,
        body: a.body,
        status: a.status,
        publishedAt: a.status === "published" ? daysAgo(a.daysAgo) : null,
        createdAt: daysAgo(a.daysAgo),
        updatedAt: daysAgo(a.daysAgo),
      }))
    )
  }

  if (data.committee) {
    await db.insert(committees).values({
      condominiumId: condo.id,
      name: data.committee.name,
      administrativeReports: true,
      financialReports: false,
      status: "active",
      createdByUserId: actorUserId,
    })
  }

  if (data.parking) {
    const [building] = await db
      .insert(parkingBuildings)
      .values({ condominiumId: condo.id, name: data.parking.building })
      .returning({ id: parkingBuildings.id })
    const spaceRows = await db
      .insert(parkingSpaces)
      .values(
        data.parking.spaces.map((code) => ({
          condominiumId: condo.id,
          buildingId: building.id,
          code,
          status: "operational" as const,
        }))
      )
      .returning({ id: parkingSpaces.id })
    // assign first two spaces to first two units
    for (let i = 0; i < Math.min(2, spaceRows.length, unitRows.length); i++) {
      await db.insert(parkingAssignments).values({
        condominiumId: condo.id,
        parkingSpaceId: spaceRows[i].id,
        filialId: unitRows[i].id,
        startsAt: daysAgo(30),
        assignedByUserId: actorUserId,
      })
    }
  }

  if (data.checklist) {
    const [checklist] = await db
      .insert(checklists)
      .values({
        condominiumId: condo.id,
        createdByUserId: actorUserId,
        nextVersion: 2,
      })
      .returning({ id: checklists.id })

    const [version] = await db
      .insert(checklistVersions)
      .values({
        checklistId: checklist.id,
        version: 1,
        name: data.checklist.name,
        description: "Rutina diaria de conserjería",
        status: "active",
        createdByUserId: actorUserId,
        activatedByUserId: actorUserId,
        activatedAt: daysAgo(7),
      })
      .returning({ id: checklistVersions.id })

    const taskRows = await db
      .insert(checklistVersionTasks)
      .values(
        data.checklist.tasks.map((title, i) => ({
          versionId: version.id,
          position: i + 1,
          title,
        }))
      )
      .returning({
        id: checklistVersionTasks.id,
        position: checklistVersionTasks.position,
        title: checklistVersionTasks.title,
      })

    const [run] = await db
      .insert(checklistRuns)
      .values({
        condominiumId: condo.id,
        checklistId: checklist.id,
        versionId: version.id,
        startedByUserId: actorUserId,
        status: "completed",
        startedAt: daysAgo(1),
        completedAt: daysAgo(1),
      })
      .returning({ id: checklistRuns.id })

    await db.insert(checklistRunTasks).values(
      taskRows.map((t, i) => ({
        runId: run.id,
        versionTaskId: t.id,
        position: t.position,
        title: t.title,
        result:
          i === taskRows.length - 1
            ? ("incident" as const)
            : ("complete" as const),
        incidentReason:
          i === taskRows.length - 1
            ? "Ampolleta quemada en pasillo piso 2"
            : null,
        markedByUserId: actorUserId,
        markedAt: daysAgo(1),
      }))
    )
  }

  console.info(`[seed] "${name}" creado con datos de ejemplo.`)
  return condo.id
}

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  d.setHours(10, 0, 0, 0)
  return d
}

function nextSlot() {
  const d = new Date()
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)) // next Saturday
  d.setHours(12, 0, 0, 0)
  return d
}

async function main() {
  const defaultPlanId = await ensurePlans()
  const actor = await ensureUser()
  console.info(`[seed] Usuario base (superadmin): ${actor.email}`)
  await ensurePlatformAdminAccount(actor.password)
  await ensureInvitableAccounts(actor.password)

  const alercesId = await seedCondominium(
    actor.id,
    "Condominio Los Alerces",
    defaultPlanId,
    {
      units: [
        {
          building: "Torre A",
          number: "101",
          floor: 1,
          area: "54.50",
          coefficient: "0.0416000000",
        },
        {
          building: "Torre A",
          number: "102",
          floor: 1,
          area: "62.00",
          coefficient: "0.0473000000",
        },
        {
          building: "Torre A",
          number: "201",
          floor: 2,
          area: "54.50",
          coefficient: "0.0416000000",
        },
        {
          building: "Torre A",
          number: "202",
          floor: 2,
          area: "62.00",
          coefficient: "0.0473000000",
        },
        {
          building: "Torre A",
          number: "301",
          floor: 3,
          area: "78.00",
          coefficient: "0.0595000000",
        },
        {
          building: "Torre B",
          number: "101",
          floor: 1,
          area: "48.00",
          coefficient: "0.0366000000",
        },
        {
          building: "Torre B",
          number: "102",
          floor: 1,
          area: "48.00",
          coefficient: "0.0366000000",
        },
        {
          building: "Torre B",
          number: "201",
          floor: 2,
          area: "70.00",
          coefficient: "0.0534000000",
        },
      ],
      categories: [
        { name: "Mantención", group: "administration" },
        { name: "Conserjería", group: "administration" },
        { name: "Seguridad", group: "security" },
        { name: "Gastos comunes", group: "finance" },
        { name: "Áreas comunes", group: "administration" },
        { name: "Uso interno", group: "administration", isInternal: true },
      ],
      requests: [
        {
          title: "Goteo en cielo del baño",
          description:
            "Se observa filtración desde el departamento superior en el baño principal. Empeora con la lluvia.",
          categoryName: "Mantención",
          status: "in_progress",
          unitNumber: "101",
          daysAgo: 3,
        },
        {
          title: "Ampolleta quemada en pasillo piso 2",
          description:
            "El pasillo del piso 2 (Torre A) quedó sin luz en el sector oriente.",
          categoryName: "Conserjería",
          status: "new",
          unitNumber: "201",
          daysAgo: 1,
        },
        {
          title: "Ruidos molestos después de las 23:00",
          description:
            "Se reportan ruidos reiterados en horario de descanso. Solicito gestión según reglamento.",
          categoryName: "Seguridad",
          status: "new",
          unitNumber: "202",
          daysAgo: 0,
        },
        {
          title: "Duda sobre cobro de gastos comunes",
          description:
            "El cobro de marzo incluye ítem de fondo de reserva que no reconozco. Pido detalle.",
          categoryName: "Gastos comunes",
          status: "resolved",
          unitNumber: "301",
          daysAgo: 12,
        },
        {
          title: "Portón de acceso vehicular lento",
          description:
            "El portón norte demora más de 40 segundos en abrir y a veces se detiene.",
          categoryName: "Mantención",
          status: "closed",
          daysAgo: 20,
        },
      ],
      spaces: [
        {
          name: "Quincho",
          description:
            "Quincho equipado con parrilla, lavaplatos y comedor para 20 personas.",
          terms:
            "Dejar el espacio limpio, apagar parrilla y retirar basura. Horario máximo hasta las 22:00.",
          requiresApproval: true,
        },
        {
          name: "Sala multiuso",
          description:
            "Sala para reuniones y celebraciones pequeñas. Incluye mesas y sillas.",
          terms:
            "No mover mobiliario fuera de la sala. Respetar horario reservado.",
          requiresApproval: false,
        },
      ],
      announcements: [
        {
          title: "Corte de agua programado",
          body: "El martes 15 de 09:00 a 13:00 se realizará mantención de bombas. Favor almacenar agua.",
          status: "published",
          daysAgo: 2,
        },
        {
          title: "Asamblea ordinaria de copropietarios",
          body: "Se convoca a asamblea ordinaria el jueves 24 a las 19:30 en la sala multiuso. Tabla enviada por correo.",
          status: "published",
          daysAgo: 5,
        },
        {
          title: "Recordatorio: uso de quincho",
          body: "Recordamos reservar el quincho con al menos 48 horas de anticipación y respetar el aforo máximo.",
          status: "draft",
          daysAgo: 0,
        },
      ],
      committee: { name: "Comité de administración 2026" },
      parking: {
        building: "Subterráneo -1",
        spaces: ["A-01", "A-02", "A-03", "A-04", "B-01", "B-02"],
      },
      checklist: {
        name: "Ronda diaria conserjería",
        tasks: [
          "Revisar acceso principal y portones",
          "Recorrer pasillos y escaleras de emergencia",
          "Verificar iluminación de áreas comunes",
          "Revisar sala de basura y contenedores",
          "Registrar novedades en bitácora",
        ],
      },
    }
  )
  await seedSampleInvitations(alercesId, actor.id)

  await seedCondominium(actor.id, "Edificio Parque Central", defaultPlanId, {
    units: [
      {
        building: "Único",
        number: "11",
        floor: 1,
        area: "42.00",
        coefficient: "0.0833000000",
      },
      {
        building: "Único",
        number: "12",
        floor: 1,
        area: "42.00",
        coefficient: "0.0833000000",
      },
      {
        building: "Único",
        number: "21",
        floor: 2,
        area: "55.00",
        coefficient: "0.1092000000",
      },
      {
        building: "Único",
        number: "22",
        floor: 2,
        area: "55.00",
        coefficient: "0.1092000000",
      },
      {
        building: "Único",
        number: "31",
        floor: 3,
        area: "60.00",
        coefficient: "0.1190000000",
      },
      {
        building: "Único",
        number: "32",
        floor: 3,
        area: "60.00",
        coefficient: "0.1190000000",
      },
    ],
    categories: [
      { name: "Mantención", group: "administration" },
      { name: "Seguridad", group: "security" },
      { name: "Gastos comunes", group: "finance" },
      { name: "Áreas comunes", group: "administration" },
    ],
    requests: [
      {
        title: "Citófono sin audio",
        description:
          "El citófono del dpto 21 no recibe audio desde la portería.",
        categoryName: "Mantención",
        status: "new",
        unitNumber: "21",
        daysAgo: 2,
      },
      {
        title: "Luz del estacionamiento apagada",
        description: "La luminaria sobre el estacionamiento 3 no enciende.",
        categoryName: "Seguridad",
        status: "in_progress",
        unitNumber: "31",
        daysAgo: 5,
      },
    ],
    spaces: [
      {
        name: "Terraza",
        description: "Terraza común piso 5 con vista y mobiliario exterior.",
        terms: "No dejar basura. Cerrar acceso al retirarse.",
        requiresApproval: false,
      },
    ],
    announcements: [
      {
        title: "Mantención ascensor",
        body: "El ascensor estará fuera de servicio el viernes de 10:00 a 12:00 por mantención preventiva.",
        status: "published",
        daysAgo: 1,
      },
    ],
    parking: {
      building: "Estacionamiento",
      spaces: ["E-1", "E-2", "E-3", "E-4"],
    },
  })
}

try {
  await main()
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error(
      "[seed] Define en .env FIRST_USER_NAME, FIRST_USER_EMAIL y FIRST_USER_PASSWORD (mínimo 12 caracteres)."
    )
  } else {
    console.error("[seed] No se pudo completar el seed.", error)
  }
  process.exitCode = 1
} finally {
  await closeDatabase()
}
