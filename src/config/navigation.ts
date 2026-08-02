import * as React from "react"
import {
  IconDashboard,
  IconPendaftaran,
  IconSiswa,
  IconKelas,
  IconKelompok,
  IconPembayaran,
  IconLaporan,
  IconPengaturan,
} from "@/components/icons"

export interface MenuItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string; width?: number; height?: number; strokeWidth?: number }>
  roles: string[]
  loadingLabel: string
}

export const MENU_ITEMS: MenuItem[] = [
  { to: "/", label: "Dashboard", icon: IconDashboard, roles: ["admin", "bendahara"], loadingLabel: "Menyiapkan Dasbor" },
  { to: "/registrants", label: "Pendaftaran", icon: IconPendaftaran, roles: ["admin", "bendahara"], loadingLabel: "Memuat Data Pendaftaran" },
  { to: "/students", label: "Siswa", icon: IconSiswa, roles: ["admin", "bendahara"], loadingLabel: "Memuat Data Siswa" },
  { to: "/classes", label: "Kelas", icon: IconKelas, roles: ["admin", "bendahara"], loadingLabel: "Memuat Halaman Kelas" },
  { to: "/groups", label: "Kelompok Belajar", icon: IconKelompok, roles: ["admin", "bendahara"], loadingLabel: "Memuat Kelompok Belajar" },
  { to: "/payments", label: "Pembayaran SPP", icon: IconPembayaran, roles: ["admin", "bendahara"], loadingLabel: "Memuat Pembayaran SPP" },
  { to: "/reports", label: "Laporan Keuangan", icon: IconLaporan, roles: ["admin", "bendahara"], loadingLabel: "Memuat Laporan Keuangan" },
  { to: "/settings", label: "Pengaturan", icon: IconPengaturan, roles: ["admin", "bendahara"], loadingLabel: "Memuat Pengaturan" },
]
