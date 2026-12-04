/**
 * Single Source of Truth (SSOT) untuk parsing pola Prefix & Sequence NIS Kelompok.
 *
 * Aturan pola:
 * - Kosong / whitespace       -> `RT-${year}-` + 4 digit mulai 0001 (mis. `RT-2026-0001`)
 * - Berakhir non-digit        -> prefix apa adanya + 4 digit mulai 0001 (mis. `RT-T4-` -> `RT-T4-0001`)
 * - Berakhir digit (`\d+$`)   -> bagian angka akhir menjadi nomor awal sekaligus panjang padding
 *   - `1126001`  -> `1126001`, `1126002`, `1126003`, ...
 *   - `1126002`  -> `1126002`, `1126003`, ...
 *   - `RT-A1-05` -> `RT-A1-05`, `RT-A1-06`, ...
 *
 * Menggunakan BigInt saat penjumlahan agar nilai di DB (`Kelompok.lastSeq`) tetap counter kecil (1, 2, 3...)
 * dan tidak pernah mengalami integer overflow pada PostgreSQL 32-bit `Int`.
 */

export interface ParsedNisPattern {
  /** Bagian awalan statis sebelum digit urutan */
  basePrefix: string
  /** Digit urutan awal dalam bentuk string asli (mempertahankan leading zero) */
  startDigits: string
  /** Panjang minimal padding digit urutan */
  paddingLength: number
  /** True jika admin menuliskan digit awal kustom di akhir prefix */
  hasCustomStart: boolean
}

const TRAILING_DIGITS_REGEX = /^(.*?)(\d+)$/

/**
 * Memecah string prefix NIS dari konfigurasi kelompok menjadi komponen base + angka awal + padding.
 */
export function parseNisPattern(
  rawPrefix: string | null | undefined,
  year: number = new Date().getFullYear()
): ParsedNisPattern {
  const trimmed = (rawPrefix ?? "").trim()

  if (!trimmed) {
    return {
      basePrefix: `RT-${year}-`,
      startDigits: "1",
      paddingLength: 4,
      hasCustomStart: false,
    }
  }

  const match = TRAILING_DIGITS_REGEX.exec(trimmed)
  if (match) {
    const [, basePrefix, startDigits] = match
    return {
      basePrefix,
      startDigits,
      paddingLength: startDigits.length,
      hasCustomStart: true,
    }
  }

  return {
    basePrefix: trimmed,
    startDigits: "1",
    paddingLength: 4,
    hasCustomStart: false,
  }
}

/**
 * Menghasilkan string NIS final untuk langkah urutan `stepSeq` (berbasis 1: 1, 2, 3...).
 * Langkah ke-1 menghasilkan tepat angka awal (atau 0001 untuk prefix lama).
 */
export function formatNisSequence(
  rawPrefix: string | null | undefined,
  stepSeq: number,
  year: number = new Date().getFullYear()
): string {
  const { basePrefix, startDigits, paddingLength } = parseNisPattern(rawPrefix, year)
  const normalizedStep = Number.isFinite(stepSeq) && stepSeq >= 1 ? Math.trunc(stepSeq) : 1
  const offset = BigInt(normalizedStep - 1)
  const nextNumber = BigInt(startDigits) + offset
  const paddedNumber = nextNumber.toString().padStart(paddingLength, "0")
  return `${basePrefix}${paddedNumber}`
}

/**
 * Menghasilkan preview NIS berikutnya dan contoh kedua untuk ditampilkan di UI.
 */
export function previewNisSequence(
  rawPrefix: string | null | undefined,
  nextStepSeq: number = 1,
  year: number = new Date().getFullYear()
): { current: string; next: string; hasCustomStart: boolean } {
  const safeStep = Number.isFinite(nextStepSeq) && nextStepSeq >= 1 ? Math.trunc(nextStepSeq) : 1
  const { hasCustomStart } = parseNisPattern(rawPrefix, year)
  return {
    current: formatNisSequence(rawPrefix, safeStep, year),
    next: formatNisSequence(rawPrefix, safeStep + 1, year),
    hasCustomStart,
  }
}
