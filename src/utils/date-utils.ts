export const INDO_MONTHS_LONG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember"
]

export const INDO_MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
]

export const INDO_DAYS_LONG = [
  "Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"
]

export const INDO_MONTHS_MAP: Record<string, number> = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, mei_indo: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, agustus: 8, august: 8, agt: 8,
  sep: 9, september: 9,
  okt: 10, oktober: 10, october: 10,
  nov: 11, november: 11,
  des: 12, desember: 12, dec: 12, december: 12
}

export function getMonthIndex(mStr: string): number {
  const clean = mStr.trim().toLowerCase().substring(0, 3)
  return INDO_MONTHS_MAP[clean] ?? 1
}

export function parseMonthStr(mStr: string, fallbackYear?: number): { year: number; month: number } | null {
  if (!mStr) return null
  const parts = mStr.trim().split(/\s+/)
  const mName = parts[0].toLowerCase().substring(0, 3)
  const month = INDO_MONTHS_MAP[mName]
  if (!month) return null

  if (parts.length >= 2) {
    const year = parseInt(parts[1], 10)
    if (!isNaN(year)) {
      return { year, month }
    }
  }

  const year = fallbackYear || new Date().getFullYear()
  return { year, month }
}

export function formatDateIndo(
  dateInput: Date | string | null,
  format: "short" | "long" = "long"
): string {
  if (!dateInput) return "—"
  const date = new Date(dateInput)
  if (isNaN(date.getTime())) return "—"
  const months = format === "short" ? INDO_MONTHS_SHORT : INDO_MONTHS_LONG
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`
}

export function formatDateTimeIndo(
  dateInput: Date | string | null,
  format: "short" | "long" = "long"
): string {
  if (!dateInput) return "—"
  const date = new Date(dateInput)
  if (isNaN(date.getTime())) return "—"
  const months = format === "short" ? INDO_MONTHS_SHORT : INDO_MONTHS_LONG
  const dayStr = `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  return `${hours}:${minutes}, ${dayStr}`
}

export function getGreetingAndDate(name: string): string {
  const hr = new Date().getHours()
  let greet = "Selamat pagi"
  if (hr >= 11 && hr < 15) greet = "Selamat siang"
  else if (hr >= 15 && hr < 19) greet = "Selamat sore"
  else if (hr >= 19 || hr < 4) greet = "Selamat malam"

  const now = new Date()
  const dayName = INDO_DAYS_LONG[now.getDay()]
  const dateStr = formatDateIndo(now, "long")
  return `${greet}, ${name} 👋 · ${dayName}, ${dateStr}`
}

export interface ScheduleSlot {
  hari: string
  jam_mulai: string
  jam_selesai: string
}

/**
 * Parses schedule data from different possible representations (JSON string, array of slots)
 * into a typed ScheduleSlot array.
 */
export function parseScheduleArray(jadwalVal: any): ScheduleSlot[] {
  if (!jadwalVal) return []
  if (Array.isArray(jadwalVal)) return jadwalVal as ScheduleSlot[]
  try {
    const parsed = typeof jadwalVal === "string" ? JSON.parse(jadwalVal) : jadwalVal
    if (Array.isArray(parsed)) return parsed as ScheduleSlot[]
  } catch {
    // do nothing
  }
  return []
}

/**
 * Parses days list from a JSON string or array of strings.
 */
export function parseDaysArray(jadwalVal: any): string[] {
  if (!jadwalVal) return []
  if (Array.isArray(jadwalVal)) return jadwalVal as string[]
  try {
    const parsed = typeof jadwalVal === "string" ? JSON.parse(jadwalVal) : jadwalVal
    if (Array.isArray(parsed)) return parsed as string[]
  } catch {
    // do nothing
  }
  return []
}

/**
 * Formats a schedule array or JSON string into a human-readable list of slots.
 * E.g., "Senin (08:00 - 10:00), Rabu (10:00 - 12:00)"
 */
export function formatSchedule(jadwalVal: any): string {
  if (!jadwalVal) return "Belum diset"
  if (typeof jadwalVal === "string") {
    try {
      const parsed = JSON.parse(jadwalVal)
      if (Array.isArray(parsed)) jadwalVal = parsed
    } catch {
      return jadwalVal
    }
  }
  if (Array.isArray(jadwalVal)) {
    if (jadwalVal.length === 0) return "Belum diset"
    return jadwalVal
      .map((s: any) => {
        if (s && typeof s === "object" && "hari" in s && "jam_mulai" in s && "jam_selesai" in s) {
          return `${s.hari} (${s.jam_mulai} - ${s.jam_selesai})`
        }
        return String(s)
      })
      .join(", ")
  }
  return "Belum diset"
}

/**
 * Formats a list of days into a human-readable day combination.
 * E.g., "Senin dan Rabu", "Senin, Selasa, dan Rabu"
 */
export function formatJadwalDays(jadwalVal: any): string {
  if (!jadwalVal) return "Belum ditentukan"
  
  let list: string[] = []
  if (Array.isArray(jadwalVal)) {
    list = jadwalVal
  } else {
    try {
      const parsed = typeof jadwalVal === "string" ? JSON.parse(jadwalVal) : jadwalVal
      if (Array.isArray(parsed)) list = parsed
    } catch {
      // do nothing
    }
  }

  if (list.length === 0) return "Belum ditentukan"
  if (list.length === 7) return "Satu Minggu"

  const dayOrder = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Ahad"]
  
  // Sort days based on standard order
  const sortedDays = [...list].sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b))
  
  if (sortedDays.length === 1) return sortedDays[0]
  
  if (sortedDays.length === 2) {
    return `${sortedDays[0]} dan ${sortedDays[1]}`
  }
  
  const indices = sortedDays.map(d => dayOrder.indexOf(d))
  let isSequential = true
  for (let i = 1; i < indices.length; i++) {
    if (indices[i] !== indices[i-1] + 1) {
      isSequential = false
      break
    }
  }
  
  if (isSequential) {
    return `${sortedDays[0]} - ${sortedDays[sortedDays.length - 1]}`
  } else {
    const lastDay = sortedDays[sortedDays.length - 1]
    const otherDays = sortedDays.slice(0, -1).join(", ")
    return `${otherDays}, dan ${lastDay}`
  }
}

