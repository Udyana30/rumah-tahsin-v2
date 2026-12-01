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

/**
 * Parses either ISO date strings, Date objects, or Indonesian short/long date strings
 * (e.g. "1 Des 2026", "15 Oktober 2026") into a valid Date object.
 */
export function parseFlexibleDate(dateInput: Date | string | null | undefined): Date | null {
  if (!dateInput) return null
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? null : dateInput
  }

  const trimmed = String(dateInput).trim()
  if (!trimmed) return null

  const isoDateOnly = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z)?$/)
  if (isoDateOnly) {
    const year = parseInt(isoDateOnly[1], 10)
    const month = parseInt(isoDateOnly[2], 10)
    const day = parseInt(isoDateOnly[3], 10)
    return new Date(year, month - 1, day)
  }

  const indoMatch = trimmed.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/)
  if (indoMatch) {
    const day = parseInt(indoMatch[1], 10)
    const monthKey = indoMatch[2].toLowerCase().substring(0, 3)
    const monthNum = INDO_MONTHS_MAP[monthKey]
    const year = parseInt(indoMatch[3], 10)
    if (monthNum && !isNaN(day) && !isNaN(year)) {
      return new Date(year, monthNum - 1, day)
    }
  }

  const parsed = new Date(trimmed)
  return isNaN(parsed.getTime()) ? null : parsed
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
 * Formats a list of days into a compact, human-readable day combination.
 * Rules:
 * 1. Range of 3+ consecutive days: e.g. "Senin-Rabu"
 * 2. Exactly 2 days: e.g. "Senin dan Selasa", "Senin dan Kamis"
 * 3. Mixed combinations: e.g. "Senin, Rabu-Jumat"
 */
export function formatJadwalDays(jadwalVal: any): string {
  if (!jadwalVal) return "Belum ditentukan"
  
  let list: any[] = []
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

  const DAY_NAMES = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]

  const parseDayIndex = (item: any): number => {
    const raw = typeof item === "object" && item !== null && "hari" in item ? item.hari : item
    const s = String(raw || "").trim().toLowerCase()
    if (s.startsWith("sen")) return 0
    if (s.startsWith("sel")) return 1
    if (s.startsWith("rab")) return 2
    if (s.startsWith("kam")) return 3
    if (s.startsWith("jum")) return 4
    if (s.startsWith("sab")) return 5
    if (s.startsWith("min") || s.startsWith("ahad")) return 6
    return -1
  }

  const validIndices = Array.from(
    new Set(
      list
        .map(parseDayIndex)
        .filter((idx): idx is number => idx >= 0)
    )
  ).sort((a, b) => a - b)

  if (validIndices.length === 0) {
    return list.map(String).join(", ")
  }

  // 1 hari
  if (validIndices.length === 1) {
    return DAY_NAMES[validIndices[0]]
  }

  // 2 hari total
  if (validIndices.length === 2) {
    return `${DAY_NAMES[validIndices[0]]} dan ${DAY_NAMES[validIndices[1]]}`
  }

  // Semua 7 hari
  if (validIndices.length === 7) {
    return "Senin-Minggu"
  }

  // Kelompokkan hari-hari yang berurutan
  const chunks: number[][] = []
  let currentChunk: number[] = [validIndices[0]]

  for (let i = 1; i < validIndices.length; i++) {
    const prev = validIndices[i - 1]
    const curr = validIndices[i]
    if (curr === prev + 1) {
      currentChunk.push(curr)
    } else {
      chunks.push(currentChunk)
      currentChunk = [curr]
    }
  }
  chunks.push(currentChunk)

  // Format setiap kelompok: >= 3 hari gunakan rentang "A-C", 2 hari "A, B", 1 hari "A"
  const formattedChunks = chunks.map((chunk) => {
    if (chunk.length >= 3) {
      return `${DAY_NAMES[chunk[0]]}-${DAY_NAMES[chunk[chunk.length - 1]]}`
    }
    if (chunk.length === 2) {
      return `${DAY_NAMES[chunk[0]]}, ${DAY_NAMES[chunk[1]]}`
    }
    return DAY_NAMES[chunk[0]]
  })

  return formattedChunks.join(", ")
}

