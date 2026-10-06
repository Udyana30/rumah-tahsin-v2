import { INDO_DAYS_LONG } from "@/utils/date-utils"
import { FormFieldSchema } from "./types"

export const WEEKDAYS = [
  ...INDO_DAYS_LONG.slice(1),
  INDO_DAYS_LONG[0]
]

export const ESSENTIAL_STARTER_SCHEMA: FormFieldSchema[] = [
  { id: "nama", type: "text", label: "Nama Lengkap", placeholder: "Nama lengkap calon santri", required: true, options: [] },
  { id: "whatsapp", type: "text", label: "Nomor WhatsApp", placeholder: "08xx-xxxx-xxxx", required: true, options: [] }
]

export const DEFAULT_FORM_SCHEMA: FormFieldSchema[] = [
  { id: "nama", type: "text", label: "Nama Lengkap", placeholder: "Contoh: Ahmad Fauzi", required: true, options: [] },
  { id: "whatsapp", type: "text", label: "Nomor WhatsApp", placeholder: "08xx-xxxx-xxxx", required: true, options: [] },
  { id: "umur", type: "number", label: "Umur", placeholder: "Tahun", required: true, options: [] },
  { id: "jenisKelamin", type: "radio", label: "Jenis Kelamin", required: true, options: ["Laki-laki", "Perempuan"], placeholder: "" },
  { id: "sekolah", type: "text", label: "Asal Sekolah", placeholder: "SD/SMP", required: false, options: [] },
  { id: "alamat", type: "textarea", label: "Alamat Lengkap", placeholder: "Alamat domisili saat ini", required: true, options: [] },
  { id: "alasan", type: "textarea", label: "Alasan Ingin Mengikuti", placeholder: "Ceritakan motivasi Anda", required: false, options: [] }
]

export const CONFIRM_MESSAGES = {
  backToClasses: {
    title: "Kembali ke Daftar Kelas",
    description: "Ada perubahan data kelas yang belum disimpan. Tetap kembali dan batalkan perubahan?",
    confirmText: "Tetap Kembali"
  },
  resetForm: {
    title: "Reset Perubahan Lokal",
    description: "Apakah Anda yakin ingin membatalkan semua perubahan lokal pada formulir ini?",
    confirmText: "Reset Form"
  },
  deleteClass: (className: string) => ({
    title: "Hapus Kelas",
    description: `Apakah Anda yakin ingin menghapus kelas "${className}" secara permanen? Tindakan ini tidak dapat dibatalkan.`,
    confirmText: "Hapus Permanen"
  }),
  deletePamphlet: {
    title: "Hapus Pamflet",
    description: "Apakah Anda yakin ingin menghapus gambar pamflet ini? Tindakan ini tidak dapat dibatalkan.",
    confirmText: "Hapus Pamflet"
  }
}
