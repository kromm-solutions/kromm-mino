import type * as React from "react"
import { SearchIcon, XIcon } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

export type SearchInputProps = Omit<
  React.ComponentProps<typeof InputGroupInput>,
  "value" | "defaultValue"
> & {
  search: string
  onSearch: (value: string) => void
  clear?: () => void
  showClear?: boolean
}

export function SearchInput({
  search,
  onSearch,
  clear,
  showClear = true,
  onChange,
  disabled,
  ...props
}: SearchInputProps) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>

      <InputGroupInput
        placeholder="Buscar..."
        {...props}
        disabled={disabled}
        value={search}
        onChange={(event) => {
          onSearch(event.target.value)
          onChange?.(event)
        }}
      />

      {showClear && search.length > 0 && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            type="button"
            size="icon-xs"
            disabled={disabled}
            aria-label="Limpiar búsqueda"
            onClick={() => {
              if (clear) clear()
              else onSearch("")
            }}
          >
            <XIcon />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
