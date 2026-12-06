import process from "node:process"
import { closeDatabase } from "@server/db"
import {
  advanceStaleReservationStatusesBatch,
  RESERVATION_LIFECYCLE_BATCH_SIZE,
} from "@server/modules/reservations/service"
import { z } from "zod"

const workerConfigSchema = z.object({
  RESERVATION_WORKER_INTERVAL_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(60_000),
})

const { RESERVATION_WORKER_INTERVAL_MS: intervalMs } = workerConfigSchema.parse(
  process.env
)

let stopping = false
let runningCycle: Promise<void> | undefined
let shutdown: Promise<void> | undefined

async function runCycle() {
  if (stopping || runningCycle) return runningCycle

  runningCycle = (async () => {
    try {
      const transitioned = await advanceStaleReservationStatusesBatch(
        RESERVATION_LIFECYCLE_BATCH_SIZE
      )
      if (transitioned > 0) {
        console.info(
          `[reservation-worker] Actualizadas ${transitioned} reservas.`
        )
      }
    } catch (error) {
      console.error("[reservation-worker] Falló el ciclo de reservas.", error)
    }
  })().finally(() => {
    runningCycle = undefined
  })

  return runningCycle
}

const timer = setInterval(() => void runCycle(), intervalMs)
console.info(
  `[reservation-worker] Activo; intervalo de ${intervalMs} ms y lotes de ${RESERVATION_LIFECYCLE_BATCH_SIZE}.`
)
void runCycle()

function stopWorker(signal: NodeJS.Signals) {
  if (shutdown) return shutdown

  stopping = true
  clearInterval(timer)
  console.info(`[reservation-worker] Recibida ${signal}; cerrando.`)
  shutdown = (async () => {
    await runningCycle
    await closeDatabase()
  })()

  return shutdown
}

function handleShutdown(signal: NodeJS.Signals) {
  void stopWorker(signal).catch((error: unknown) => {
    console.error("[reservation-worker] Error durante el cierre.", error)
    process.exitCode = 1
  })
}

process.once("SIGINT", () => handleShutdown("SIGINT"))
process.once("SIGTERM", () => handleShutdown("SIGTERM"))
