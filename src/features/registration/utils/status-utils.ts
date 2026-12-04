/**
 * Utility functions for Registrant Status Labels, Colors, and Field Extractor (SSOT)
 */

export const getStatusBadgeColor = (status: string): string => {
  switch (status) {
    case "Siswa_Aktif":
      return "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20 font-black"
    case "Disetujui":
      return "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20 font-bold"
    case "Menunggu_Verifikasi":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-bold"
    case "Follow_Up":
    case "Follow Up":
      return "bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20 font-bold"
    case "Menunggu_Pembayaran":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 font-bold"
    case "Revisi_Diperlukan":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20 font-bold"
    case "Ditolak":
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 font-bold"
    default:
      return "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20 font-bold"
  }
}

export const getStatusDotColor = (status: string): string => {
  switch (status) {
    case "Siswa_Aktif":
    case "Disetujui":
      return "bg-green-500"
    case "Menunggu_Verifikasi":
      return "bg-amber-500"
    case "Follow_Up":
    case "Follow Up":
      return "bg-violet-500"
    case "Menunggu_Pembayaran":
      return "bg-blue-500"
    case "Revisi_Diperlukan":
      return "bg-orange-500"
    case "Ditolak":
      return "bg-rose-500"
    default:
      return "bg-slate-500"
  }
}

export const getStatusLabel = (status: string): string => {
  switch (status) {
    case "Disetujui":
      return "Disetujui"
    case "Menunggu_Verifikasi":
      return "Menunggu Verifikasi"
    case "Follow_Up":
    case "Follow Up":
      return "Follow Up"
    case "Menunggu_Pembayaran":
      return "Menunggu Pembayaran"
    case "Revisi_Diperlukan":
      return "Butuh Revisi"
    case "Ditolak":
      return "Telah Ditolak"
    case "Siswa_Aktif":
      return "Siswa Aktif"
    default:
      return status || "—"
  }
}

export const extractRegistrantName = (r: any, classes?: any[]): string => {
  if (!r) return "—"
  if (r.nama && typeof r.nama === "string" && r.nama.trim()) return r.nama.trim()
  const fd = r.formData || {}
  if (!fd || typeof fd !== "object") return "—"

  const directKeys = ["nama", "nama_lengkap", "namaLengkap", "name", "full_name"]
  for (const k of directKeys) {
    if (fd[k] && typeof fd[k] === "string" && fd[k].trim()) return fd[k].trim()
  }

  // Scan key matching nama (excluding ortu)
  for (const [k, val] of Object.entries(fd)) {
    const kLower = k.toLowerCase()
    if ((kLower.includes("nama") || kLower === "name") && !kLower.includes("ayah") && !kLower.includes("ibu") && !kLower.includes("ortu")) {
      if (val && typeof val === "string" && val.trim()) return val.trim()
    }
  }

  return Object.values(fd)[0] ? String(Object.values(fd)[0]).trim() : "—"
}

function resolveClassFormSchema(r: any, classes?: any[]): any[] {
  let rawSchema = r?.kelas?.formSchema
  if (!rawSchema && classes?.length) {
    const classId = r?.kelas_id || r?.kelasId
    const matched = classes.find((c: any) => c.id === classId)
    rawSchema = matched?.formSchema
  }
  if (Array.isArray(rawSchema)) return rawSchema
  if (typeof rawSchema === "string" && rawSchema.trim()) {
    try {
      const parsed = JSON.parse(rawSchema)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  return []
}

function readStringValue(val: unknown): string {
  if (val === undefined || val === null || typeof val === "object") return ""
  const str = String(val).trim()
  if (!str) return ""
  // Abaikan JSON file object atau path storage
  if (str.startsWith("{") || str.startsWith("sim-rumah-tahsin/")) return ""
  return str
}

export const extractRegistrantPhone = (r: any, classes?: any[]): string => {
  if (!r) return ""
  if (r.whatsapp && typeof r.whatsapp === "string" && r.whatsapp.trim()) return r.whatsapp.trim()
  if (r.phone && typeof r.phone === "string" && r.phone.trim()) return r.phone.trim()

  const fd = r.formData || {}
  if (!fd || typeof fd !== "object") return ""

  // 1. Direct standard keys
  const directKeys = [
    "whatsapp", "no_whatsapp", "nomor_whatsapp", "no_wa", "nomor_wa", "wa",
    "hp", "no_hp", "nomor_hp", "telepon", "no_telepon", "nomor_telepon", "telp", "no_telp",
    "phone", "kontak"
  ]
  for (const k of directKeys) {
    const str = readStringValue(fd[k])
    if (str) return str
  }

  // 2. Class formSchema matching
  const schemaArr = resolveClassFormSchema(r, classes)

  for (const f of schemaArr) {
    const lbl = (f.label || "").toLowerCase()
    if (
      (lbl.includes("whatsapp") || lbl.includes("wa") || lbl.includes("telepon") || lbl.includes("telp") || lbl.includes("hp") || lbl.includes("phone")) &&
      !lbl.includes("ayah") && !lbl.includes("ibu")
    ) {
      const val = fd[f.id] ?? (f.name ? fd[f.name] : undefined)
      const str = readStringValue(val)
      if (str) return str
    }
  }

  // 3. Scan formData key names
  for (const [key, val] of Object.entries(fd)) {
    const k = key.toLowerCase()
    if (
      (k.includes("whatsapp") || k.includes("wa") || k.includes("telepon") || k.includes("telp") || k.includes("hp") || k.includes("phone") || k.includes("kontak")) &&
      !k.includes("ayah") && !k.includes("ibu")
    ) {
      const str = readStringValue(val)
      if (str) return str
    }
  }

  // 4. Regex fallback: format nomor Indonesia (08..., 628..., +628...)
  for (const val of Object.values(fd)) {
    const str = readStringValue(val)
    if (!str) continue
    const cleaned = str.replace(/[\s-]/g, "")
    if (/^(\+?62|08)[0-9]{8,13}$/.test(cleaned)) {
      return str
    }
  }

  return ""
}

const ALAMAT_INCLUDE_RE = /(alamat|domisili|tempat\s*tinggal|address)/i
const ALAMAT_EXCLUDE_RE = /(lahir|ttl|birth|e-?mail|surel|whatsapp|\bwa\b|\bhp\b|telepon|telp|foto|file|ktp|kk|bukti)/i
const ALAMAT_OFFICE_RE = /(kantor|kerja|pekerjaan|instansi|perusahaan|sekolah|kampus)/i
const EMAIL_LABEL_RE = /(e-?mail|surel)/i
const EMAIL_VALUE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * Ekstrak alamat domisili pendaftar/siswa secara cerdas dari formSchema (mendukung judul input panjang).
 */
export const extractRegistrantAlamat = (r: any, classes?: any[]): string => {
  if (!r) return ""
  if (r.alamat && typeof r.alamat === "string" && r.alamat.trim()) return r.alamat.trim()

  const fd = r.formData || {}
  if (!fd || typeof fd !== "object") return ""

  // 1. Direct standard keys
  const directKeys = [
    "alamat", "alamat_lengkap", "alamatLengkap", "domisili",
    "alamat_domisili", "alamatDomisili", "alamat_siswa", "alamatSiswa",
    "address", "tempat_tinggal"
  ]
  for (const k of directKeys) {
    const str = readStringValue(fd[k])
    if (str) return str
  }

  // 2. Class formSchema matching (prioritas alamat tempat tinggal utama sebelum alamat kantor)
  const schemaArr = resolveClassFormSchema(r, classes)
  let secondaryAlamat = ""
  for (const f of schemaArr) {
    const lbl = String(f.label || "")
    const fType = String(f.type || "").toLowerCase()
    if (fType === "file" || fType === "email") continue
    if (!ALAMAT_INCLUDE_RE.test(lbl) || ALAMAT_EXCLUDE_RE.test(lbl)) continue

    const str = readStringValue(fd[f.id] ?? (f.name ? fd[f.name] : undefined))
    if (!str) continue

    if (!ALAMAT_OFFICE_RE.test(lbl)) return str
    if (!secondaryAlamat) secondaryAlamat = str
  }
  if (secondaryAlamat) return secondaryAlamat

  // 3. Fallback scan key formData
  for (const [key, val] of Object.entries(fd)) {
    if (!ALAMAT_INCLUDE_RE.test(key) || ALAMAT_EXCLUDE_RE.test(key)) continue
    const str = readStringValue(val)
    if (str) return str
  }

  return ""
}

/**
 * Ekstrak email pendaftar secara cerdas melalui field type="email", label formSchema, atau pola '@'.
 */
export const extractRegistrantEmail = (r: any, classes?: any[]): string => {
  if (!r) return ""
  if (r.email && typeof r.email === "string" && r.email.trim()) return r.email.trim()

  const fd = r.formData || {}
  if (!fd || typeof fd !== "object") return ""

  // 1. Direct standard keys
  const directKeys = ["email", "e_mail", "email_aktif", "emailAktif", "email_siswa", "emailSiswa", "surel"]
  for (const k of directKeys) {
    const str = readStringValue(fd[k])
    if (str) return str
  }

  // 2. Class formSchema matching (cek field.type === "email" terlebih dahulu)
  const schemaArr = resolveClassFormSchema(r, classes)
  let fallbackOrtuEmail = ""

  for (const f of schemaArr) {
    const lbl = String(f.label || "")
    const fType = String(f.type || "").toLowerCase()
    if (fType !== "email" && !EMAIL_LABEL_RE.test(lbl)) continue

    const str = readStringValue(fd[f.id] ?? (f.name ? fd[f.name] : undefined))
    if (!str) continue

    if (!/(ayah|ibu|ortu|orang\s*tua|wali)/i.test(lbl)) return str
    if (!fallbackOrtuEmail) fallbackOrtuEmail = str
  }
  if (fallbackOrtuEmail) return fallbackOrtuEmail

  // 3. Scan key formData
  for (const [key, val] of Object.entries(fd)) {
    if (!EMAIL_LABEL_RE.test(key)) continue
    const str = readStringValue(val)
    if (str) return str
  }

  // 4. Value regex fallback
  for (const val of Object.values(fd)) {
    const str = readStringValue(val)
    if (str && EMAIL_VALUE_RE.test(str)) return str
  }

  return ""
}

export interface CandidateThirdInfo {
  type: "alamat" | "email"
  value: string
}

/**
 * Informasi pembeda ke-3 pada modal penempatan kelompok:
 * Prioritas Alamat -> Email (jika tidak ada alamat) -> null (cukup Nama & No. Pendaftaran).
 */
export const extractCandidateThirdInfo = (r: any, classes?: any[]): CandidateThirdInfo | null => {
  const alamat = extractRegistrantAlamat(r, classes)
  if (alamat) return { type: "alamat", value: alamat }

  const email = extractRegistrantEmail(r, classes)
  if (email) return { type: "email", value: email }

  return null
}

