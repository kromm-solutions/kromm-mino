import { useId } from "react"

import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Field,
  FieldLabel,
  FieldDescription,
  FieldGroup,
  FieldSet,
  FieldLegend,
} from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import type { SpacePolicyInput } from "../services/reservas-api"

type SpaceInformationFieldsProps = {
  name: string
  description: string
  timezone: SpacePolicyInput["timezone"]
  blockMode: SpacePolicyInput["blockMode"]
  onNameChange: (value: string) => void
  onDescriptionChange: (value: string) => void
  onTimezoneChange: (value: string) => void
  onBlockModeChange: (value: SpacePolicyInput["blockMode"]) => void
  disabled?: boolean
}

export function SpaceInformationFields({
  name,
  description,
  timezone,
  blockMode,
  onNameChange,
  onDescriptionChange,
  onTimezoneChange,
  onBlockModeChange,
  disabled,
}: SpaceInformationFieldsProps) {
  const id = useId()

  return (
    <FieldSet disabled={disabled}>
      <FieldLegend variant="label">Información del espacio</FieldLegend>

      <FieldGroup className="gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>Nombre</FieldLabel>
            <Input
              id={`${id}-name`}
              autoFocus
              maxLength={120}
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              required
              disabled={disabled}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor={`${id}-timezone`}>Huso horario</FieldLabel>
            <Input
              id={`${id}-timezone`}
              maxLength={80}
              value={timezone}
              onChange={(event) => onTimezoneChange(event.target.value)}
              required
              disabled={disabled}
            />
            <FieldDescription>
              Los horarios de reservas usarán este huso.
            </FieldDescription>
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor={`${id}-description`}>Descripción</FieldLabel>
          <Textarea
            id={`${id}-description`}
            maxLength={2000}
            value={description}
            onChange={(event) => onDescriptionChange(event.target.value)}
            disabled={disabled}
          />
          <FieldDescription>
            Opcional. Máximo 2.000 caracteres.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor={`${id}-block-mode`}>
            Modalidad de reserva
          </FieldLabel>

          <Select
            value={blockMode}
            disabled={disabled}
            onValueChange={(value) => {
              if (value === "hourly" || value === "predefined") {
                onBlockModeChange(value)
              }
            }}
          >
            <SelectTrigger id={`${id}-block-mode`} className="w-full" size="sm">
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="hourly">Por hora</SelectItem>
              <SelectItem value="predefined">Bloques definidos</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </FieldGroup>
    </FieldSet>
  )
}
