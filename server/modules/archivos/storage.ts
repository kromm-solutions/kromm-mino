import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import process from "node:process"

export interface StorageDriver {
  put: (key: string, data: Uint8Array) => Promise<void>
  get: (key: string) => Promise<Uint8Array | null>
  delete: (key: string) => Promise<void>
}

export function buildCondominiumStorageKey(
  condominiumId: string,
  objectId: string,
  extension?: string
) {
  const cleanExt = extension
    ? extension.replace(/[^a-zA-Z0-9]/g, "").toLowerCase()
    : ""
  const suffix = cleanExt ? `.${cleanExt}` : ""
  return path.posix.join("condominiums", condominiumId, `${objectId}${suffix}`)
}

export function resolveSafeStoragePath(rootDir: string, storageKey: string) {
  const normalizedRoot = path.resolve(rootDir)
  const segments = storageKey
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment.length > 0)
  if (
    segments.length === 0 ||
    segments.some((segment) => segment === "." || segment === "..")
  ) {
    throw new Error("Invalid storage key.")
  }
  const resolved = path.resolve(normalizedRoot, ...segments)
  const prefix = normalizedRoot.endsWith(path.sep)
    ? normalizedRoot
    : `${normalizedRoot}${path.sep}`
  if (!resolved.startsWith(prefix)) {
    throw new Error("Storage key escapes root directory.")
  }
  return resolved
}

export class LocalDiskStorageDriver implements StorageDriver {
  constructor(private readonly rootDir: string) {}

  async put(key: string, data: Uint8Array): Promise<void> {
    const filePath = resolveSafeStoragePath(this.rootDir, key)
    await mkdir(path.dirname(filePath), { recursive: true })
    await writeFile(filePath, data)
  }

  async get(key: string): Promise<Uint8Array | null> {
    const filePath = resolveSafeStoragePath(this.rootDir, key)
    try {
      const buffer = await readFile(filePath)
      return new Uint8Array(buffer)
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        return null
      }
      throw error
    }
  }

  async delete(key: string): Promise<void> {
    const filePath = resolveSafeStoragePath(this.rootDir, key)
    try {
      await rm(filePath, { force: true })
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        return
      }
      throw error
    }
  }
}

let cachedDriver: StorageDriver | null = null

export function getStorageDriver(): StorageDriver {
  if (cachedDriver) return cachedDriver
  const configuredDir = process.env.KROMMINO_STORAGE_DIR?.trim()
  const baseDir = configuredDir
    ? path.resolve(configuredDir)
    : path.resolve(process.cwd(), "storage")
  cachedDriver = new LocalDiskStorageDriver(baseDir)
  return cachedDriver
}
