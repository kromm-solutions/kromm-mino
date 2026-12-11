import {
  Building2,
  CalendarDays,
  ClipboardList,
  ParkingSquare,
  Settings2,
  UsersRound,
} from "lucide-react"

export const settingsSections = [
  {
    value: "general",
    label: "General",
    description: "Información general del espacio de trabajo.",
    icon: Settings2,
  },
  {
    value: "condominium",
    label: "Condominio",
    description: "Datos y unidades del condominio.",
    icon: Building2,
  },
  {
    value: "members",
    label: "Miembros",
    description: "Accesos, roles y asignaciones.",
    icon: UsersRound,
  },
  {
    value: "requests",
    label: "Solicitudes",
    description: "Categorías y permisos de atención.",
    icon: ClipboardList,
  },
  {
    value: "reservations",
    label: "Reservas",
    description: "Espacios, horarios y políticas.",
    icon: CalendarDays,
  },
  {
    value: "parking",
    label: "Estacionamientos",
    description: "Edificios, espacios y asignaciones.",
    icon: ParkingSquare,
  },
] as const

export type SettingsSectionId = (typeof settingsSections)[number]["value"]
