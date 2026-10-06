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
    const val = fd[k]
    if (val !== undefined && val !== null) {
      const str = String(val).trim()
      if (str) return str
    }
  }

  // 2. Class formSchema matching
  let schemaArr: any[] = []
  const rawSchema = r.kelas?.formSchema
  if (Array.isArray(rawSchema)) schemaArr = rawSchema
  else if (typeof rawSchema === "string") {
    try { schemaArr = JSON.parse(rawSchema) } catch {}
  }
  if (!schemaArr.length && classes?.length) {
    const classId = r.kelas_id || r.kelasId
    const matched = classes.find((c: any) => c.id === classId)
    if (matched?.formSchema) {
      schemaArr = Array.isArray(matched.formSchema)
        ? matched.formSchema
        : (typeof matched.formSchema === "string" ? JSON.parse(matched.formSchema || "[]") : [])
    }
  }

  for (const f of schemaArr) {
    const lbl = (f.label || "").toLowerCase()
    if (
      (lbl.includes("whatsapp") || lbl.includes("wa") || lbl.includes("telepon") || lbl.includes("telp") || lbl.includes("hp") || lbl.includes("phone")) &&
      !lbl.includes("ayah") && !lbl.includes("ibu")
    ) {
      const val = fd[f.id] ?? (f.name ? fd[f.name] : undefined)
      if (val !== undefined && val !== null) {
        const str = String(val).trim()
        if (str) return str
      }
    }
  }

  // 3. Scan formData key names
  for (const [key, val] of Object.entries(fd)) {
    if (val === undefined || val === null) continue
    const k = key.toLowerCase()
    if (
      (k.includes("whatsapp") || k.includes("wa") || k.includes("telepon") || k.includes("telp") || k.includes("hp") || k.includes("phone") || k.includes("kontak")) &&
      !k.includes("ayah") && !k.includes("ibu")
    ) {
      const str = String(val).trim()
      if (str) return str
    }
  }

  // 4. Regex fallback: format nomor Indonesia (08..., 628..., +628...)
  for (const val of Object.values(fd)) {
    if (val === undefined || val === null) continue
    const str = String(val).trim()
    const cleaned = str.replace(/[\s-]/g, "")
    if (/^(\+?62|08)[0-9]{8,13}$/.test(cleaned)) {
      return str
    }
  }

  return ""
}

