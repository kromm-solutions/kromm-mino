import { TabsContent } from "@/components/ui/tabs"
import { ParkingSettings } from "./parking-settings"
import { ReservationSettings } from "./reservation-settings"
import { RequestCategorySettings } from "./request-category-settings"
import { MemberSettings } from "./member-settings"
import { GeneralSettings } from "./general-settings"
import { CondominiumSettings } from "./condominium-settings"
import { settingsSections } from "@/components/app-shell/settings-sections"

export function SettingsDialogPanels({
  activeSection,
  open,
}: {
  activeSection: string
  open: boolean
}) {
  return settingsSections.map((section) => (
    <TabsContent
      key={section.value}
      value={section.value}
      className="m-0 min-h-full min-w-0 flex-1"
    >
      <SettingsSection
        section={section}
        active={open && activeSection === section.value}
      />
    </TabsContent>
  ))
}

export function SettingsSection({
  section: { value, label, description },
  active,
}: {
  section: (typeof settingsSections)[number]
  active: boolean
}) {
  return (
    <section className="flex min-h-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-semibold tracking-tight">
          {label}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      {value === "requests" ? (
        <RequestCategorySettings active={active} />
      ) : value === "members" ? (
        <MemberSettings active={active} />
      ) : value === "reservations" ? (
        <ReservationSettings active={active} />
      ) : value === "parking" ? (
        <ParkingSettings active={active} />
      ) : value === "general" ? (
        <GeneralSettings />
      ) : (
        <CondominiumSettings />
      )}
    </section>
  )
}
