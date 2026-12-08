import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface MemberAvatarProps {
  id: string
  name: string
  imageUrl?: string
  size?: "sm" | "default" | "lg"
}

export function MemberAvatar({
  id,
  name,
  imageUrl,
  size = "sm",
}: MemberAvatarProps) {
  return (
    <Avatar key={id} size={size}>
      {imageUrl ? (
        <AvatarImage src={imageUrl} alt={name} />
      ) : (
        <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
      )}
    </Avatar>
  )
}
