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

export const extractRegistrantName = (r: any): string => {
  if (!r) return "—"
  const fd = r.formData || {}
  return fd.nama || fd.nama_lengkap || fd.name || Object.values(fd)[0] || "—"
}

export const extractRegistrantPhone = (r: any): string => {
  if (!r) return ""
  const fd = r.formData || {}
  return fd.whatsapp || fd.no_whatsapp || fd.hp || fd.telepon || fd.telp || ""
}
