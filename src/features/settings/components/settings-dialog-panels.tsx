import { TabsContent } from "@/components/ui/tabs"
import { ParkingSettings } from "./parking-settings"
import { ReservationSettings } from "./reservation-settings"
import { RequestCategorySettings } from "./request-category-settings"
import { MemberSettings } from "./member-settings"
import { GeneralSettings } from "./general-settings"
import { CondominiumSettings } from "./condominium-settings"
import { settingsSections } from "./settings-sections"

export function SettingsDialogPanels({
  activeSection,
  open,
}: {
  activeSection: string
  open: boolean
}) {
  return settingsSections.map(({ value, label, description }) => (
    <TabsContent
      key={value}
      value={value}
      className="m-0 min-h-full min-w-0 flex-1"
    >
      <section className="flex min-h-full flex-1 flex-col gap-6 p-4 sm:p-6">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            {label}
          </h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </header>
        {value === "requests" ? (
          <RequestCategorySettings active={open && activeSection === value} />
        ) : value === "members" ? (
          <MemberSettings active={open && activeSection === value} />
        ) : value === "reservations" ? (
          <ReservationSettings active={open && activeSection === value} />
        ) : value === "parking" ? (
          <ParkingSettings active={open && activeSection === value} />
        ) : value === "general" ? (
          <GeneralSettings />
        ) : (
          <CondominiumSettings />
        )}
      </section>
    </TabsContent>
  ))
}
