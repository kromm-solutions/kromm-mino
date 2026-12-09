import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { getSession } from "@/api/auth-session"
import { jsonError, parseJsonBody } from "@/api/http"
import {
  createFolder,
  listCondominiumFiles,
  uploadFile,
} from "@server/modules/archivos/service"
import {
  MAX_SINGLE_UPLOAD_BYTES,
  createFolderSchema,
  fileNameSchema,
  listFilesQuerySchema,
} from "@server/modules/archivos/validation"

export const Route = createFileRoute("/api/condominiums/$condominiumId/files")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const url = new URL(request.url)
        const parsedQuery = listFilesQuerySchema.safeParse({
          view: url.searchParams.get("view") ?? undefined,
          parentId: url.searchParams.get("parentId") ?? undefined,
        })
        if (!parsedQuery.success) {
          return Response.json(
            {
              error: "Invalid query parameters.",
              issues: parsedQuery.error.issues,
            },
            { status: 422 }
          )
        }

        const result = await listCondominiumFiles(
          params.condominiumId,
          session.user.id,
          parsedQuery.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "folder-not-found") {
          return jsonError("Folder not found.", 404)
        }
        return Response.json({
          data: {
            items: result.items,
            breadcrumbs: result.breadcrumbs,
            storage: result.storage,
            canManage: result.canManage,
          },
        })
      },
      POST: async ({ request, params }) => {
        if (!z.uuid().safeParse(params.condominiumId).success) {
          return jsonError("Condominium not found.", 404)
        }
        const session = await getSession(request)
        if (!session) return jsonError("Authentication required.", 401)

        const contentType =
          request.headers.get("content-type")?.toLowerCase() ?? ""

        if (contentType.includes("multipart/form-data")) {
          let form: FormData
          try {
            form = await request.formData()
          } catch {
            return jsonError("A valid multipart upload is required.", 400)
          }

          const file = form.get("file")
          if (!(file instanceof File)) {
            return jsonError("Select a file to upload.", 422)
          }
          if (file.size === 0 || file.size > MAX_SINGLE_UPLOAD_BYTES) {
            return jsonError(
              "Selecciona un archivo no vacío de hasta 25 MB.",
              422
            )
          }

          const parsedName = fileNameSchema.safeParse(file.name)
          if (!parsedName.success) {
            return Response.json(
              {
                error: "Nombre de archivo inválido.",
                issues: parsedName.error.issues,
              },
              { status: 422 }
            )
          }

          const rawParentId = form.get("parentId")
          let parentId: string | null = null
          if (
            typeof rawParentId === "string" &&
            rawParentId.trim().length > 0
          ) {
            const parsedParent = z.uuid().safeParse(rawParentId.trim())
            if (!parsedParent.success) {
              return jsonError("Carpeta destino inválida.", 422)
            }
            parentId = parsedParent.data
          }

          const result = await uploadFile(
            params.condominiumId,
            session.user.id,
            {
              name: parsedName.data,
              mimeType: file.type,
              parentId,
              bytes: new Uint8Array(await file.arrayBuffer()),
            }
          )

          if (result.kind === "not-found") {
            return jsonError("Condominium not found.", 404)
          }
          if (result.kind === "forbidden") {
            return jsonError("Owner or manager access required.", 403)
          }
          if (result.kind === "folder-not-found") {
            return jsonError("Carpeta destino no encontrada.", 404)
          }
          if (result.kind === "duplicate-name") {
            return jsonError(
              "Ya existe un elemento con ese nombre en la carpeta.",
              409
            )
          }
          if (result.kind === "quota-exceeded") {
            return jsonError(
              "Se superó el límite de almacenamiento del condominio.",
              422
            )
          }
          return Response.json({ data: result.item }, { status: 201 })
        }

        const body = await parseJsonBody(request, createFolderSchema)
        if (!body) return jsonError("A valid JSON body is required.", 400)
        if (!body.success) {
          return Response.json(
            { error: "Invalid folder data.", issues: body.error.issues },
            { status: 422 }
          )
        }

        const result = await createFolder(
          params.condominiumId,
          session.user.id,
          body.data
        )
        if (result.kind === "not-found") {
          return jsonError("Condominium not found.", 404)
        }
        if (result.kind === "forbidden") {
          return jsonError("Owner or manager access required.", 403)
        }
        if (result.kind === "folder-not-found") {
          return jsonError("Carpeta padre no encontrada.", 404)
        }
        if (result.kind === "duplicate-name") {
          return jsonError(
            "Ya existe un elemento con ese nombre en la carpeta.",
            409
          )
        }
        return Response.json({ data: result.item }, { status: 201 })
      },
    },
  },
})
