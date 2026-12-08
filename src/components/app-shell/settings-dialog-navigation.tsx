import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { settingsSections, type SettingsSectionId } from "./settings-sections"

export function SettingsDialogNavigation({
  activeSection,
  onSectionChange,
}: {
  activeSection: SettingsSectionId
  onSectionChange: (section: SettingsSectionId) => void
}) {
  return settingsSections.map(({ value, label, icon: Icon }) => (
    <SidebarMenuItem key={value}>
      <SidebarMenuButton
        type="button"
        isActive={activeSection === value}
        onClick={() => onSectionChange(value)}
      >
        <Icon aria-hidden="true" />
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  ))
}
