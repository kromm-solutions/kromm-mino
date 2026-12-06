import { Alert, AlertDescription } from "@/components/ui/alert"

export function PageNotice({
  children,
  ...props
}: React.ComponentProps<typeof Alert>) {
  return (
    <Alert {...props} role="status">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}
