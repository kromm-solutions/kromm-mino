import type {
  FilterLabels,
  FilterQuery,
  FilterRule,
} from "@/components/reui/filters/filters"
import {
  isFilterGroup,
  isFilterRuleComplete,
} from "@/components/reui/filters/filters-query"

export const filterLabelsEs: Partial<FilterLabels> = {
  addFilter: "Filtrar",
  advancedFilter: "Filtro avanzado",
  showRecords: "En esta vista, mostrar registros",
  builderEmpty: "Sin filtros activos",
  builderEmptyHint: "Agrega un filtro para acotar los resultados.",
  addCondition: "Agregar filtro",
  addConditionGroup: "Agregar grupo",
  addToGroup: "Agregar filtro a este grupo",
  removeGroup: "Quitar grupo",
  wrapInGroup: "Agrupar",
  ungroup: "Desagrupar",
  moveToTopLevel: "Mover al nivel principal",
  moveToGroup: (position) => `Mover al grupo ${position}`,
  reorder: "Reordenar",
  reorderHint: "Usa Alt + Flecha arriba o abajo para reordenar",
  groupAll: "Cumplir todas estas condiciones…",
  groupAny: "Cumplir cualquiera de estas condiciones…",
  groupPlaceholder: "Arrastra filtros aquí",
  clearAll: "Limpiar todo",
  groupMenu: "Opciones de grupo",
  searchFields: "Buscar atributos…",
  searchOperators: "Buscar operadores…",
  searchOptions: "Buscar…",
  back: "Atrás",
  clear: "Limpiar",
  apply: "Aplicar",
  discard: "Descartar cambios",
  empty: "Sin resultados",
  loading: "Cargando…",
  loadingMore: "Cargando más…",
  loadMore: "Cargar más",
  error: "No se pudo cargar",
  retry: "Reintentar",
  where: "Donde",
  and: "Y",
  or: "O",
  combinator: "Cambiar combinador",
  combinatorLabel: (word) => `${word}, cambiar combinador`,
  duplicate: "Duplicar",
  negate: "Negar",
  convertToAdvanced: "Editor avanzado",
  remove: "Quitar",
  filtersLabel: "Filtros",
  readOnly: "Solo lectura. Estos filtros no pueden editarse.",
  valuePlaceholder: "escribe un valor…",
  selectPlaceholder: "Seleccionar…",
  noValue: "sin valor",
  selectCondition: "Seleccionar condición",
  incomplete: "filtro incompleto",
  fieldsLabel: "Atributos",
  actionsLabel: "Acciones",
  valueCount: (count) => `${count} seleccionados`,
  negated: (operatorLabel) => `no ${operatorLabel}`,
}

export const filterOperatorLabelsEs: Record<string, string> = {
  contains: "contiene",
  not_contains: "no contiene",
  starts_with: "empieza con",
  ends_with: "termina con",
  is: "es",
  is_not: "no es",
  is_any_of: "es alguno de",
  is_none_of: "no es ninguno de",
  has_any_of: "incluye alguno de",
  has_all_of: "incluye todos",
  has_none_of: "no incluye ninguno",
  eq: "igual a",
  neq: "distinto de",
  gt: "mayor que",
  gte: "mayor o igual que",
  lt: "menor que",
  lte: "menor o igual que",
  between: "entre",
  not_between: "fuera de",
  empty: "está vacío",
  not_empty: "no está vacío",
}

function evaluateRule<T>(
  item: T,
  rule: FilterRule,
  accessors: Record<string, (entry: T) => string | number | null | undefined>
): boolean {
  if (!isFilterRuleComplete(rule)) return true
  const fieldKey = rule.path[0] ?? ""
  if (!Object.hasOwn(accessors, fieldKey)) return true
  const accessor = accessors[fieldKey]

  const raw = accessor(item)
  const textValue =
    raw === null || raw === undefined ? "" : String(raw).toLocaleLowerCase()
  const isEmpty = raw === null || raw === undefined || textValue === ""
  const values = Array.isArray(rule.value)
    ? rule.value.map((entry) => String(entry).toLocaleLowerCase())
    : rule.value === undefined || rule.value === null
      ? []
      : [String(rule.value).toLocaleLowerCase()]
  const first = values[0] ?? ""

  let matched = true
  switch (rule.operator) {
    case "empty":
      matched = isEmpty
      break
    case "not_empty":
      matched = !isEmpty
      break
    case "is":
    case "eq":
      matched = values.length === 0 || textValue === first
      break
    case "is_not":
    case "neq":
      matched = values.length === 0 || textValue !== first
      break
    case "is_any_of":
    case "has_any_of":
      matched = values.length === 0 || values.includes(textValue)
      break
    case "is_none_of":
    case "has_none_of":
      matched = values.length === 0 || !values.includes(textValue)
      break
    case "contains":
      matched = !first || textValue.includes(first)
      break
    case "not_contains":
      matched = !first || !textValue.includes(first)
      break
    case "starts_with":
      matched = !first || textValue.startsWith(first)
      break
    case "ends_with":
      matched = !first || textValue.endsWith(first)
      break
    default:
      matched = true
  }

  return rule.negated ? !matched : matched
}

export function matchesFilterQuery<T>(
  item: T,
  query: FilterQuery,
  accessors: Record<string, (entry: T) => string | number | null | undefined>
): boolean {
  if (query.rules.length === 0) return true
  const results = query.rules.map((node) =>
    isFilterGroup(node)
      ? matchesFilterQuery(item, node, accessors)
      : evaluateRule(item, node, accessors)
  )
  return query.combinator === "or"
    ? results.some(Boolean)
    : results.every(Boolean)
}
