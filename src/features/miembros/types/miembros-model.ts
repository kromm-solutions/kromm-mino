import type { CondominiumMember } from "../services/miembros-api"

export const roleLabels: Record<CondominiumMember["role"], string> = {
  owner: "Propietario",
  manager: "Administrador",
  finance: "Finanzas",
  security: "Seguridad",
  resident: "Residente",
}
