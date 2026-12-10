import { describe, expect, it } from "vitest"
import { renderMessageTemplate, variablesIn } from "../template-rendering"

describe("messaging template rendering", () => {
  it("extracts unique variable names ignoring surrounding whitespace", () => {
    expect(
      variablesIn(
        "Hola {{ recipientName }}, aviso de {{condominiumName}}",
        "Unidad {{ filialCode }} · {{ recipientName }}"
      )
    ).toEqual(["recipientName", "condominiumName", "filialCode"])
  })

  it("renders allowed variables and substitutes empty string for null or unknown values", () => {
    const output = renderMessageTemplate(
      "Hola {{recipientName}}, filial {{ filialCode }} en {{condominiumName}} ({{unknownVar}}).",
      {
        recipientName: "Ana",
        filialCode: null,
        condominiumName: "Vista Real",
      }
    )
    expect(output).toBe("Hola Ana, filial  en Vista Real ().")
  })
})
