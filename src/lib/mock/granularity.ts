/**
 * Groasis — Granularidad global de bloque de tiempo.
 *
 * El schema (docs/schema.dbml / prisma/schema.prisma) especifica que la
 * granularidad del bloque es una CONSTANTE GLOBAL DE SISTEMA (no una columna):
 * guardamos `timeBlocks` (int) en `TenantService` / `EmployeeService` y el
 * front multiplica por esta constante para obtener la duración en minutos.
 *
 *   duración_minutos = timeBlocks × BLOCK_DURATION_MINUTES
 *
 * BLOQUE NO AMBIGUO de 5 minutos.
 */
export const BLOCK_DURATION_MINUTES = 5

/** Granularidad en minutos, como cadena de display "5 min". */
export const BLOCK_DURATION_LABEL = `${BLOCK_DURATION_MINUTES} min`

/**
 * Convierte `timeBlocks` (cantidad de bloques) a duración en minutos.
 * Es la utilidad que el front usa para derivar la duración de un servicio
 * que viene de la BD (mismo cálculo que luego aplicará el motor real).
 */
export function blocksToMinutes(timeBlocks: number): number {
  return timeBlocks * BLOCK_DURATION_MINUTES
}