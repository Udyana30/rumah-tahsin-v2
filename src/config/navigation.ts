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
  IconStaff,
} from "@/components/icons"

export interface MenuItem {
  to: string
  label: string
  icon: React.ComponentType<{ className?: string; width?: number; height?: number; strokeWidth?: number }>
  roles: string[]
  loadingLabel: string
}

export const MENU_ITEMS: MenuItem[] = [
  { to: "/", label: "Dashboard", icon: IconDashboard, roles: ["master_admin", "admin", "bendahara"], loadingLabel: "Menyiapkan Dasbor" },
  { to: "/registrants", label: "Pendaftaran", icon: IconPendaftaran, roles: ["master_admin", "admin", "bendahara"], loadingLabel: "Memuat Data Pendaftaran" },
  { to: "/students", label: "Siswa", icon: IconSiswa, roles: ["master_admin", "admin", "bendahara"], loadingLabel: "Memuat Data Siswa" },
  { to: "/classes", label: "Kelas", icon: IconKelas, roles: ["master_admin", "admin", "bendahara"], loadingLabel: "Memuat Halaman Kelas" },
  { to: "/groups", label: "Kelompok Belajar", icon: IconKelompok, roles: ["master_admin", "admin", "bendahara"], loadingLabel: "Memuat Kelompok Belajar" },
  { to: "/payments", label: "Pembayaran SPP", icon: IconPembayaran, roles: ["master_admin", "bendahara"], loadingLabel: "Memuat Pembayaran SPP" },
  { to: "/reports", label: "Laporan Keuangan", icon: IconLaporan, roles: ["master_admin", "bendahara"], loadingLabel: "Memuat Laporan Keuangan" },
  { to: "/staff", label: "Manajemen Pegawai", icon: IconStaff, roles: ["master_admin"], loadingLabel: "Memuat Manajemen Pegawai" },
  { to: "/settings", label: "Pengaturan", icon: IconPengaturan, roles: ["master_admin", "admin", "bendahara"], loadingLabel: "Memuat Pengaturan" },
]
