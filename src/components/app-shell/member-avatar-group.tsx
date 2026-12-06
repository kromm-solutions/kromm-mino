import { Avatar, AvatarBadge, AvatarGroup } from "@/components/ui/avatar"
import { MemberAvatar } from "@/components/app-shell/member-avatar"

interface Member {
  id: string
  name: string
  imageUrl?: string
}

interface MemberAvatarGroupProps {
  members: Member[]
  maxVisible?: number
  size?: "sm" | "default" | "lg"
}

export function MemberAvatarGroup({
  members,
  maxVisible = 3,
  size = "sm",
}: MemberAvatarGroupProps) {
  const visible = members.slice(0, maxVisible)
  const hidden = members.length - maxVisible

  return (
    <AvatarGroup>
      {visible.map((member) => (
        <MemberAvatar
          key={member.id}
          id={member.id}
          name={member.name}
          imageUrl={member.imageUrl}
          size={size}
        />
      ))}
      {hidden > 0 && (
        <Avatar
          size={size}
          className="cursor-default"
          aria-label={`+${hidden} miembros más`}
        >
          <AvatarBadge>{hidden}</AvatarBadge>
        </Avatar>
      )}
    </AvatarGroup>
  )
}
