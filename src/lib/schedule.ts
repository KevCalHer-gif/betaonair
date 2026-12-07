/**
 * Horarios de programas — mapa por slug (horarios reales confirmados).
 *
 * Todas las horas son de La Paz (UTC-4, sin horario de verano) y se calculan con
 * esa zona sin importar la del servidor ni la del navegador.
 *
 * TODO: migrar a un campo `schedule` en la colección Programs (Payload) y
 * eliminar este archivo cuando se haga el lanzamiento de base de datos.
 */

export interface ProgramSchedule {
  /** Días en texto corto, ej. "Lun a Vie" */
  daysLabel: string
  /** Hora de inicio en formato "HH:MM" */
  time: string
  /** Rango completo para mostrar, ej. "09:00–11:00" */
  timeRange: string
  hour: number
  minute: number
  /** Días de la semana según JS: 0 = domingo … 6 = sábado */
  weekdays: number[]
}

/** La Paz está en UTC-4 todo el año. */
const LA_PAZ_OFFSET_HOURS = 4
const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export const PROGRAM_SCHEDULES: Record<string, ProgramSchedule> = {
  '3-bs': {
    daysLabel: 'Lun a Vie', time: '09:00', timeRange: '09:00–11:00',
    hour: 9, minute: 0, weekdays: [1, 2, 3, 4, 5],
  },
  'seamos-serios': {
    daysLabel: 'Lun', time: '18:00', timeRange: '18:00–20:00',
    hour: 18, minute: 0, weekdays: [1],
  },
  'modo-aleatorio': {
    daysLabel: 'Mar', time: '18:00', timeRange: '18:00–19:00',
    hour: 18, minute: 0, weekdays: [2],
  },
  'no-tan-calladitas': {
    daysLabel: 'Jue', time: '19:30', timeRange: '19:30–20:30',
    hour: 19, minute: 30, weekdays: [4],
  },
  'esto-no-es-politica': {
    daysLabel: 'Vie', time: '16:00', timeRange: '16:00–17:00',
    hour: 16, minute: 0, weekdays: [5],
  },
  yukast: {
    daysLabel: 'Sáb', time: '17:00', timeRange: '17:00–18:00',
    hour: 17, minute: 0, weekdays: [6],
  },
}

export function getProgramSchedule(slug: string): ProgramSchedule | null {
  return PROGRAM_SCHEDULES[slug] ?? null
}

export interface NextSchedule {
  slug: string
  daysLabel: string
  time: string
  timeRange: string
  /** Día de la semana (hora de La Paz) del próximo inicio */
  weekday: number
  /** Fecha/hora del próximo inicio */
  start: Date
}

/** Devuelve el próximo horario de programa más cercano (para la píldora y el estado offline). */
export function getNextSchedule(now: Date = new Date()): NextSchedule | null {
  // "Reloj de pared" de La Paz expresado en campos UTC.
  const wall = new Date(now.getTime() - LA_PAZ_OFFSET_HOURS * 3600_000)
  let best: NextSchedule | null = null

  for (const [slug, schedule] of Object.entries(PROGRAM_SCHEDULES)) {
    for (let offset = 0; offset <= 7; offset += 1) {
      const day = new Date(Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate() + offset))
      const weekday = day.getUTCDay()
      if (!schedule.weekdays.includes(weekday)) continue
      const startMs =
        Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), schedule.hour, schedule.minute) +
        LA_PAZ_OFFSET_HOURS * 3600_000
      if (startMs <= now.getTime()) continue
      if (!best || startMs < best.start.getTime()) {
        best = {
          slug,
          daysLabel: schedule.daysLabel,
          time: schedule.time,
          timeRange: schedule.timeRange,
          weekday,
          start: new Date(startMs),
        }
      }
      break
    }
  }
  return best
}

/** Formatea el próximo horario para la píldora, ej. "Jue 19:30". */
export function formatNextSchedule(next: NextSchedule): string {
  return `${DAY_SHORT[next.weekday]} ${next.time}`
}
