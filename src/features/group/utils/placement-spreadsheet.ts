import * as XLSX from "xlsx-js-style"
import type { PlacementSpreadsheetRowInput } from "../types"

const INVISIBLE_AND_WS_RE = /[\u00A0\u200B-\u200D\uFEFF\r\n\t]+/g
const MULTI_SPACE_RE = /\s{2,}/g

const NIS_PREFIX_RE =
  /^(?:nomor\s*induk(?:\s*siswa|\s*santri)?|no\.?\s*induk(?:\s*siswa|\s*santri)?|id\s*siswa|nis)\s*[:=\-.]?\s*/i
const NAMA_PREFIX_RE =
  /^(?:nama(?:\s*lengkap|\s*peserta|\s*siswa|\s*santri)?|peserta|santri|siswa)\s*[:=\-]\s*/i
const KELOMPOK_DELIM_PREFIX_RE =
  /^(?:kelompok|kel\.?|halaqah|group|grup)\s*[:=\-]\s*/i
const KELOMPOK_NUMERIC_SPACE_RE =
  /^(?:kelompok|kel\.?|halaqah|group|grup)\s+(\d+)$/i
const ANGKATAN_PREFIX_RE =
  /^(?:angkatan|angk\.?|batch|periode|gelombang|thn|tahun)\s*[:=\-.]?\s*/i
const NO_REG_PREFIX_RE =
  /^(?:no\.?\s*pendaftaran|nomor\s*pendaftaran|id\s*pendaftaran|id\s*pendaftar|no\.?\s*reg)\s*[:=\-]\s*/i
const WA_PREFIX_RE =
  /^(?:whatsapp|no\.?\s*whatsapp|no\.?\s*wa|nomor\s*wa|wa|no\.?\s*hp|hp|telp|telepon)\s*[:=\-]\s*/i

export function cleanBaseText(raw: unknown): string {
  if (raw === undefined || raw === null) return ""
  return String(raw)
    .replace(INVISIBLE_AND_WS_RE, " ")
    .replace(MULTI_SPACE_RE, " ")
    .trim()
}

export function cleanNisValue(raw: unknown): string {
  let val = cleanBaseText(raw)
  if (!val) return ""
  for (let i = 0; i < 3; i++) {
    const next = val.replace(NIS_PREFIX_RE, "").replace(/^[:=\-.\s]+/, "").trim()
    if (next === val) break
    val = next
  }
  return val.replace(/[:=\s]+$/g, "").trim()
}

export function cleanNamaValue(raw: unknown): string {
  let val = cleanBaseText(raw)
  if (!val) return ""
  val = val.replace(NAMA_PREFIX_RE, "").replace(/^[•\-–—]+\s*/, "").trim()
  return val.replace(MULTI_SPACE_RE, " ")
}

export function cleanKelompokValue(raw: unknown): string {
  let val = cleanBaseText(raw)
  if (!val) return ""
  val = val.replace(KELOMPOK_DELIM_PREFIX_RE, "").trim()
  const numericOnlyMatch = KELOMPOK_NUMERIC_SPACE_RE.exec(val)
  if (numericOnlyMatch) {
    val = numericOnlyMatch[1].trim()
  }
  return val
}

export function cleanAngkatanValue(raw: unknown): string {
  let val = cleanBaseText(raw)
  if (!val) return ""
  val = val.replace(ANGKATAN_PREFIX_RE, "").trim()
  return val
}

export function cleanNoValue(raw: unknown): string {
  return cleanBaseText(raw).replace(/^no\.?\s*[:=\-]?\s*/i, "").replace(/\.$/, "").trim()
}

export function cleanNomorPendaftaranValue(raw: unknown): string {
  return cleanBaseText(raw).replace(NO_REG_PREFIX_RE, "").trim()
}

export function cleanWhatsappValue(raw: unknown): string {
  return cleanBaseText(raw).replace(WA_PREFIX_RE, "").trim()
}

export function normalizeNameKey(name: string): string {
  return cleanNamaValue(name)
    .toLowerCase()
    .replace(/[.,'`’"()]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export function extractAngkatanToken(text: string | null | undefined): string | null {
  const cleaned = cleanBaseText(text)
  if (!cleaned) return null

  const explicit = /(?:angkatan|angk\.?|gelombang|batch)\s*(?:ke[-\s]*)?(\d{1,4})/i.exec(cleaned)
  if (explicit) return explicit[1]

  const pureDigits = /^(\d{1,4})$/.exec(cleaned)
  if (pureDigits) return pureDigits[1]

  const cleanedPrefix = cleanAngkatanValue(cleaned)
  const leadingNum = /^(\d{1,4})\b/.exec(cleanedPrefix)
  if (leadingNum) return leadingNum[1]

  return null
}

export function doesAngkatanMatchPeriode(excelAngkatan: string, periodeNama: string): boolean {
  const cleanedExcel = cleanAngkatanValue(excelAngkatan)
  if (!cleanedExcel) return true

  const excelToken = extractAngkatanToken(cleanedExcel)
  const periodeToken = extractAngkatanToken(periodeNama)

  if (excelToken && periodeToken) {
    return excelToken === periodeToken
  }

  const normalizedPeriode = cleanBaseText(periodeNama).toLowerCase()
  const normalizedExcel = cleanedExcel.toLowerCase()
  if (normalizedPeriode === normalizedExcel) return true

  const escaped = normalizedExcel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(^|\\b)${escaped}(\\b|$)`, "i").test(normalizedPeriode)
}

type ColumnKey =
  | "no"
  | "nis"
  | "nama"
  | "kelompok"
  | "angkatan"
  | "noPendaftaran"
  | "whatsapp"

const HEADER_ALIASES: Record<ColumnKey, string[]> = {
  no: ["no", "nomor", "no urut", "urut"],
  nis: ["nis", "no induk", "nomor induk", "nis siswa", "nis peserta", "kode nis"],
  nama: ["nama", "nama lengkap", "nama siswa", "nama peserta", "nama santri", "peserta"],
  kelompok: ["kelompok", "kel", "nama kelompok", "kode kelompok", "halaqah", "group", "grup"],
  angkatan: ["angkatan", "angk", "periode", "gelombang", "batch"],
  noPendaftaran: [
    "no pendaftaran",
    "nomor pendaftaran",
    "id pendaftaran",
    "id pendaftar",
    "no reg",
    "kode pendaftaran",
  ],
  whatsapp: ["whatsapp", "no whatsapp", "no wa", "nomor wa", "wa", "hp", "no hp", "telepon", "telp"],
}

function normalizeHeaderCell(val: unknown): string {
  return cleanBaseText(val)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function matchHeaderColumn(headerText: string): ColumnKey | null {
  if (!headerText) return null
  for (const [key, aliases] of Object.entries(HEADER_ALIASES) as Array<[ColumnKey, string[]]>) {
    if (aliases.includes(headerText)) {
      return key
    }
  }
  return null
}

function resolveCellGridWithMerges(ws: XLSX.WorkSheet): unknown[][] {
  const ref = ws["!ref"]
  if (!ref) return []
  const range = XLSX.utils.decode_range(ref)
  const merges: XLSX.Range[] = Array.isArray(ws["!merges"]) ? ws["!merges"] : []

  const grid: unknown[][] = Array.from({ length: range.e.r + 1 }, () =>
    Array.from({ length: range.e.c + 1 }, () => undefined)
  )

  for (let r = range.s.r; r <= range.e.r; r++) {
    for (let c = range.s.c; c <= range.e.c; c++) {
      const addr = XLSX.utils.encode_cell({ r, c })
      const cell = ws[addr]
      if (cell) {
        grid[r][c] = cell.w !== undefined && typeof cell.v !== "number" ? cell.w : cell.v
      }
    }
  }

  for (const m of merges) {
    if (m.s.r > range.e.r || m.s.c > range.e.c) continue
    const masterVal = grid[m.s.r]?.[m.s.c]
    if (masterVal === undefined || masterVal === null || masterVal === "") continue

    const endR = Math.min(m.e.r, range.e.r)
    const endC = Math.min(m.e.c, range.e.c)
    for (let r = m.s.r; r <= endR; r++) {
      for (let c = m.s.c; c <= endC; c++) {
        if (grid[r][c] === undefined || grid[r][c] === null || grid[r][c] === "") {
          grid[r][c] = masterVal
        }
      }
    }
  }

  return grid
}

export const MAX_PLACEMENT_IMPORT_ROWS = 2000

export interface ParsedSpreadsheetOutput {
  rows: PlacementSpreadsheetRowInput[]
  sheetName: string
  hasAngkatanColumn: boolean
  hasNoPendaftaranColumn: boolean
  hasWhatsappColumn: boolean
}

export function parsePlacementSpreadsheet(buffer: ArrayBuffer): ParsedSpreadsheetOutput {
  const workbook = XLSX.read(buffer, { type: "array" })
  const firstSheetName = workbook.SheetNames[0]
  if (!firstSheetName) {
    throw new Error("Berkas spreadsheet tidak memiliki sheet yang dapat dibaca.")
  }

  const ws = workbook.Sheets[firstSheetName]
  const grid = resolveCellGridWithMerges(ws)
  if (grid.length === 0) {
    throw new Error("Isi spreadsheet kosong.")
  }

  // Deteksi baris header pada 15 baris pertama
  let headerRowIdx = -1
  let colMap: Partial<Record<ColumnKey, number>> = {}

  const scanLimit = Math.min(grid.length, 15)
  for (let r = 0; r < scanLimit; r++) {
    const row = grid[r]
    const candidateMap: Partial<Record<ColumnKey, number>> = {}
    for (let c = 0; c < row.length; c++) {
      const normalized = normalizeHeaderCell(row[c])
      const key = matchHeaderColumn(normalized)
      if (key && candidateMap[key] === undefined) {
        candidateMap[key] = c
      }
    }
    if (
      candidateMap.nis !== undefined &&
      candidateMap.nama !== undefined &&
      candidateMap.kelompok !== undefined
    ) {
      headerRowIdx = r
      colMap = candidateMap
      break
    }
  }

  if (headerRowIdx === -1 || colMap.nis === undefined || colMap.nama === undefined || colMap.kelompok === undefined) {
    throw new Error(
      "Header kolom wajib tidak ditemukan. Pastikan spreadsheet memiliki kolom: NIS, NAMA, dan KELOMPOK (opsional: NO, ANGKATAN, NO PENDAFTARAN, WHATSAPP)."
    )
  }

  const rows: PlacementSpreadsheetRowInput[] = []
  let lastKelompok = ""
  let lastAngkatan = ""

  for (let r = headerRowIdx + 1; r < grid.length; r++) {
    const row = grid[r]
    const rawNo = colMap.no !== undefined ? cleanBaseText(row[colMap.no]) : ""
    const rawNis = cleanBaseText(row[colMap.nis])
    const rawNama = cleanBaseText(row[colMap.nama])
    const rawKelompok = cleanBaseText(row[colMap.kelompok])
    const rawAngkatan = colMap.angkatan !== undefined ? cleanBaseText(row[colMap.angkatan]) : ""
    const rawNoReg = colMap.noPendaftaran !== undefined ? cleanBaseText(row[colMap.noPendaftaran]) : ""
    const rawWa = colMap.whatsapp !== undefined ? cleanBaseText(row[colMap.whatsapp]) : ""

    // Baris kosong total = pemisah, reset forward-fill kelompok agar tidak salah merembet ke tabel bawah
    if (!rawNo && !rawNis && !rawNama && !rawKelompok && !rawAngkatan) {
      lastKelompok = ""
      lastAngkatan = ""
      continue
    }

    // Lewati baris header berulang di tengah halaman cetak Excel
    if (
      normalizeHeaderCell(rawNis) === "nis" &&
      normalizeHeaderCell(rawNama).startsWith("nama") &&
      normalizeHeaderCell(rawKelompok).startsWith("kel")
    ) {
      lastKelompok = ""
      lastAngkatan = ""
      continue
    }

    // Abaikan baris catatan kaki jika hanya ada teks tanpa NIS & Nama
    if (!rawNis && !rawNama) {
      continue
    }

    const cleanedKelompokNow = cleanKelompokValue(rawKelompok)
    const cleanedAngkatanNow = cleanAngkatanValue(rawAngkatan)

    // Forward-fill khusus untuk tabel hasil copy-paste / CSV tanpa formal Excel !merges
    const effectiveKelompok = cleanedKelompokNow || lastKelompok
    if (cleanedKelompokNow) lastKelompok = cleanedKelompokNow

    const effectiveAngkatan = cleanedAngkatanNow || lastAngkatan
    if (cleanedAngkatanNow) lastAngkatan = cleanedAngkatanNow

    const cleanedNis = cleanNisValue(rawNis)
    const cleanedNama = cleanNamaValue(rawNama)
    const cleanedNo = cleanNoValue(rawNo)
    const cleanedNoReg = cleanNomorPendaftaranValue(rawNoReg)
    const cleanedWa = cleanWhatsappValue(rawWa)

    rows.push({
      rowNumber: r + 1,
      no: cleanedNo,
      nis: cleanedNis,
      rawNis,
      nama: cleanedNama,
      rawNama,
      kelompok: effectiveKelompok,
      rawKelompok: rawKelompok || effectiveKelompok,
      angkatan: effectiveAngkatan,
      rawAngkatan: rawAngkatan || effectiveAngkatan,
      ...(cleanedNoReg ? { noPendaftaran: cleanedNoReg } : {}),
      ...(cleanedWa ? { whatsapp: cleanedWa } : {}),
    })

    if (rows.length > MAX_PLACEMENT_IMPORT_ROWS) {
      throw new Error(
        `Jumlah baris melebihi batas maksimal ${MAX_PLACEMENT_IMPORT_ROWS} peserta per unggahan. Pecah file menjadi beberapa batch.`
      )
    }
  }

  if (rows.length === 0) {
    throw new Error("Tidak ada baris data peserta yang valid ditemukan di bawah baris header.")
  }

  return {
    rows,
    sheetName: firstSheetName,
    hasAngkatanColumn: colMap.angkatan !== undefined,
    hasNoPendaftaranColumn: colMap.noPendaftaran !== undefined,
    hasWhatsappColumn: colMap.whatsapp !== undefined,
  }
}

export function downloadPlacementTemplate(options?: {
  kelasNama?: string
  angkatanLabel?: string
}) {
  const angkatanVal = extractAngkatanToken(options?.angkatanLabel) || "58"
  const headers = ["NO", "NIS", "NAMA", "KELOMPOK", "ANGKATAN"]

  const sampleRows: Array<Array<string | number>> = [
    [1, "NIS: 112605493", "Emi Lianti", "698", angkatanVal],
    [2, "NIS: 112605494", "Hesti Weningtyas", "", angkatanVal],
    [3, "NIS: 112605495", "Nurfadillah", "", angkatanVal],
    [4, "NIS: 112605496", "Rafida Yasmin", "", angkatanVal],
    [1, "NIS: 112605497", "Hanisa", "699", angkatanVal],
    [2, "NIS: 112605498", "Harne Tsabbita", "", angkatanVal],
    [3, "NIS: 112605499", "Siti Eva Zulfa", "", angkatanVal],
    [4, "NIS: 112605500", "Sri Agustina Salsabila", "", angkatanVal],
  ]

  const aoa = [headers, ...sampleRows]
  const ws = XLSX.utils.aoa_to_sheet(aoa)

  ws["!cols"] = [
    { wch: 6 },
    { wch: 20 },
    { wch: 32 },
    { wch: 14 },
    { wch: 14 },
  ]

  // Merge vertikal kolom KELOMPOK seperti contoh template resmi
  ws["!merges"] = [
    { s: { r: 1, c: 3 }, e: { r: 4, c: 3 } },
    { s: { r: 5, c: 3 }, e: { r: 8, c: 3 } },
  ]

  const thinBorder = {
    top: { style: "thin", color: { rgb: "1E293B" } },
    bottom: { style: "thin", color: { rgb: "1E293B" } },
    left: { style: "thin", color: { rgb: "1E293B" } },
    right: { style: "thin", color: { rgb: "1E293B" } },
  }

  for (let c = 0; c < headers.length; c++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c })
    if (ws[addr]) {
      ws[addr].s = {
        font: { bold: true, sz: 11, color: { rgb: "0F172A" } },
        fill: { fgColor: { rgb: "FDE8D7" } },
        alignment: { horizontal: "center", vertical: "center" },
        border: thinBorder,
      }
    }
  }

  for (let r = 1; r < aoa.length; r++) {
    const isFirstGroup = r <= 4
    const fillHex = isFirstGroup ? "FDF2D6" : "DDF0E2"
    for (let c = 0; c < headers.length; c++) {
      const addr = XLSX.utils.encode_cell({ r, c })
      if (!ws[addr]) ws[addr] = { t: "s", v: "" }
      ws[addr].s = {
        font: { sz: 10.5, color: { rgb: "0F172A" } },
        fill: { fgColor: { rgb: fillHex } },
        alignment: {
          horizontal: c === 0 || c === 3 || c === 4 ? "center" : "left",
          vertical: "center",
        },
        border: thinBorder,
      }
    }
  }

  // Sheet Petunjuk Pengisian
  const guideAoa = [
    ["PANDUAN IMPOR PENEMPATAN KELOMPOK OTOMATIS"],
    [""],
    ["1. Kolom wajib: NIS, NAMA, dan KELOMPOK. Kolom NO dan ANGKATAN disarankan tetap diisi."],
    ["2. Penulisan seperti 'NIS: 112605493' atau 'Kelompok: 698' akan dibersihkan otomatis menjadi nilainya."],
    ["3. Kolom KELOMPOK dan ANGKATAN mendukung sel ter-merge vertikal (seperti contoh di Sheet 1)."],
    ["4. Nama peserta dicek ketat hanya pada Kelas dan Periode/Angkatan yang Anda pilih saat impor (status wajib 'Disetujui')."],
    ["5. NIS harus unik dan belum terdaftar pada siswa lain di sistem."],
    ["6. Opsional: Anda boleh menambah kolom 'NO PENDAFTARAN' atau 'WHATSAPP' jika banyak peserta bernama sama."],
  ]
  const guideWs = XLSX.utils.aoa_to_sheet(guideAoa)
  guideWs["!cols"] = [{ wch: 95 }]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Penempatan Kelompok")
  XLSX.utils.book_append_sheet(wb, guideWs, "Petunjuk")

  const safeKelas = (options?.kelasNama || "Kelompok")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
  const dateTag = new Date().toISOString().slice(0, 10)
  XLSX.writeFile(wb, `Template_Penempatan_${safeKelas}_${dateTag}.xlsx`)
}
