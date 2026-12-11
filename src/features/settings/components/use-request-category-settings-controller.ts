import { useEffect, useState, type FormEvent } from "react"
import { useCondominium } from "@/components/app-shell/condominium-context"
import {
  createRequestCategory,
  listRequestCategories,
  updateRequestCategory,
  type RequestCategory,
} from "@/features/solicitudes/services/solicitudes-api"

export function useRequestCategorySettingsController({
  active,
}: {
  active: boolean
}) {
  const { activeCondominiumId, activeCondominium } = useCondominium()
  const [categories, setCategories] = useState<RequestCategory[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [group, setGroup] = useState<RequestCategory["group"]>("administration")
  const [isInternal, setIsInternal] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const canManage =
    activeCondominium?.role === "owner" || activeCondominium?.role === "manager"

  useEffect(() => {
    let current = true
    if (!active || !activeCondominiumId || !canManage) {
      setCategories([])
      setLoading(false)
      return () => {
        current = false
      }
    }

    setLoading(true)
    setError(null)
    void listRequestCategories(activeCondominiumId)
      .then((result) => {
        if (current) setCategories(result)
      })
      .catch((cause: unknown) => {
        if (current) {
          setCategories([])
          setError(
            cause instanceof Error
              ? cause.message
              : "No se pudieron cargar las categorías."
          )
        }
      })
      .finally(() => {
        if (current) setLoading(false)
      })

    return () => {
      current = false
    }
  }, [active, activeCondominiumId, canManage, reloadKey])

  async function submitNewCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeCondominiumId) return
    setSaving(true)
    setError(null)
    try {
      await createRequestCategory(activeCondominiumId, {
        name: name.trim(),
        group,
        isInternal,
      })
      setName("")
      setGroup("administration")
      setIsInternal(false)
      setReloadKey((current) => current + 1)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo crear la categoría."
      )
    } finally {
      setSaving(false)
    }
  }

  async function updateCategory(
    event: FormEvent<HTMLFormElement>,
    category: RequestCategory
  ) {
    event.preventDefault()
    if (!activeCondominiumId) return
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setError(null)
    try {
      await updateRequestCategory(activeCondominiumId, category.id, {
        name: String(form.get("name") ?? "").trim(),
        group: String(form.get("group")) as RequestCategory["group"],
        isInternal: form.has("isInternal"),
      })
      setReloadKey((current) => current + 1)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo guardar la categoría."
      )
    } finally {
      setSaving(false)
    }
  }

  async function setCategoryStatus(category: RequestCategory) {
    if (!activeCondominiumId) return
    setSaving(true)
    setError(null)
    try {
      await updateRequestCategory(activeCondominiumId, category.id, {
        status: category.status === "active" ? "archived" : "active",
      })
      setReloadKey((current) => current + 1)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo actualizar el estado de la categoría."
      )
    } finally {
      setSaving(false)
    }
  }

  return {
    activeCondominium,
    activeCondominiumId,
    canManage,
    categories,
    loading,
    saving,
    error,
    name,
    setName,
    group,
    setGroup,
    isInternal,
    setIsInternal,
    submitNewCategory,
    updateCategory,
    setCategoryStatus,
  }
}
