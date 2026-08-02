# Rencana Migrasi & Standar Layout Halaman SIM Rumah Tahsin Al Fatih

Dokumen ini berisi peta jalan migrasi terstruktur (sequential) dari sistem lama (legacy) ke sistem baru (SIM), analisis status sistem saat ini, serta spesifikasi standar layout halaman untuk menjaga konsistensi UI/UX di seluruh modul sistem yang baru.

---

## Bagian 1 — Analisis Status Sistem Saat Ini

### 1.1 Perbandingan Arsitektur Dual-Stack

| Aspek | Sistem Lama (Legacy) | Sistem Baru (SIM) |
|---|---|---|
| **Frontend** | React + Vite (JSX) — port 3000 | Next.js 14 App Router (TSX) — port 3001 |
| **Backend** | Python FastAPI + MongoDB | Next.js API Routes (sebagai proxy BFF ke FastAPI) |
| **Auth** | JWT manual via `localStorage` | NextAuth.js (`credentials` provider) |
| **Styling** | Tailwind CSS v3 | Tailwind CSS v4 + custom neumorphic design system |
| **State** | Client-side fetch + local state | Server components + client fetch via services |

### 1.2 Status Implementasi Halaman & API di SIM Baru

1. **Dashboard** (`/`): ⚠️ Placeholder (masih berupa UI showcase/test component).
2. **Pendaftaran** (`/registrants`): ❌ UI belum dibuat; API proxy (`/api/registrants`) sudah tersedia.
3. **Siswa** (`/students`): ❌ UI belum dibuat; API proxy (`/api/students`) sudah tersedia.
4. **Kelas & Kelompok** (`/classes`, `/groups`): ❌ UI belum dibuat; API proxy sudah tersedia.
5. **Pembayaran SPP** (`/payments`): ❌ UI belum dibuat; API proxy sudah tersedia.
6. **Laporan Keuangan** (`/reports`): ❌ Halaman & API belum dibuat.
7. **Pengaturan** (`/settings`): ✅ Selesai (6 tab modular & terhubung ke API backend).

---

## Bagian 2 — Peta Jalan Migrasi Sequential (Fase 1 - 8)

Migrasi dilakukan secara bertahap dari modul dengan dependensi terendah hingga yang paling kompleks demi meminimalkan downtime dan mempermudah testing.

### 🔷 FASE 1 — Dashboard Utama (Real Data)
- **Langkah**: Migrasi KPI, widget grafik rekapitulasi, dan tabel tunggakan dari `frontend/src/pages/Dashboard.jsx`.
- **API**: Konsumsi `/api/dashboard/stats` (atau padanannya di backend FastAPI).
- **Output**: Halaman `/` menampilkan ringkasan data riil, bukan placeholder UI.

### 🔷 FASE 2 — Manajemen Pendaftaran
- **Langkah**: Migrasi tabel pendaftar, alur verifikasi, aksi persetujuan/penolakan, serta fitur unduh PDF/Excel kustom dari `frontend/src/pages/Pendaftar.jsx`.
- **API**: Menghubungkan UI ke `/api/registrants` (termasuk sub-route detail dan finalisasi bulk).

### 🔷 FASE 3 — Manajemen Siswa
- **Langkah**: Migrasi tabel siswa aktif/tidak aktif, pencarian berbasis NIS/Nama, profil detail siswa, dan integrasi link template WhatsApp dari `frontend/src/pages/Siswa.jsx`.
- **API**: Menggunakan `/api/students` & `/api/students/[nis]`.

### 🔷 FASE 4 — Kelas & Kelompok Belajar
- **Langkah**: Migrasi master data kelas dan pembagian kelompok belajar (tahsin dasar, lanjutan, tahfidz).
- **RBAC**: Batasi hak akses mutasi (tambah/edit) kelompok hanya untuk peran tertentu (misal: bukan Bendahara).

### 🔷 FASE 5 — Pembayaran SPP (Modul Utama)
- **Langkah**: Migrasi pencatatan SPP bulanan, pencetakan kwitansi digital (receipt PDF), dan deteksi tunggakan siswa. Ini merupakan modul paling krusial secara operasional.
- **API**: Menggunakan `/api/payments`, `/api/payments/per-class`, dan `/api/payments/[id]/receipt`.

### 🔷 FASE 6 — Laporan Keuangan
- **Langkah**: Pembuatan modul laporan baru dengan tabel matriks bulanan dan filter dinamis berdasarkan tahun/bulan awal/bulan akhir dari `frontend/src/pages/Laporan.jsx`.
- **API**: Implementasi proxy `/api/laporan` ke backend Python.

### 🔷 FASE 7 — Portal Siswa (Akses Publik)
- **Langkah**: Pembuatan halaman portal mandiri untuk siswa agar dapat memeriksa status pembayaran dan info kelompok tanpa perlu login sebagai admin/staf.

### 🔷 FASE 8 — Hardening, E2E Testing, & Switchover
- **Langkah**: Penerapan skeleton loading, penanganan error boundary, E2E testing alur kritis, dan pengalihan port produksi ke aplikasi Next.js yang baru secara penuh.

---

## Bagian 3 — Standar Layout Halaman SIM Baru

Untuk memastikan semua halaman memiliki padding, margin, judul, subjudul, dan alur visual yang konsisten serta profesional, disepakati penggunaan standar berikut:

### 3.1 Komponen Kontainer Standar (`PageLayout`)

Gunakan komponen pembungkus universal untuk setiap halaman guna memastikan margin dan padding yang seragam:

```tsx
// src/components/page-layout.tsx
import * as React from "react"

interface PageLayoutProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode // Untuk meletakkan tombol aksi seperti "Cetak Laporan" atau "Refresh"
  children: React.ReactNode
}

export function PageLayout({ title, subtitle, actions, children }: PageLayoutProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-border/50">
        <div className="space-y-1 min-w-0">
          <h1 className="text-[22px] font-black leading-tight tracking-tight text-foreground">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {/* Page Content Area */}
      <div className="space-y-6">
        {children}
      </div>
    </div>
  )
}
```

### 3.2 Token Visual & Grid Konsisten

1. **Ukuran Judul & Subjudul**:
   - Judul Halaman: `text-[22px] font-black tracking-tight text-foreground`
   - Deskripsi/Subjudul: `text-sm font-medium text-muted-foreground`
2. **Margin & Spacing**:
   - Pembatas Header Halaman: `border-b border-border/50 pb-5`
   - Jarak Antar Seksi Vertikal: `space-y-6`
3. **KPI / Stats Card Grid**:
   - Menggunakan Grid 2 kolom di mobile dan 4 kolom di desktop: `grid grid-cols-2 md:grid-cols-4 gap-4`
   - Card Style: `bg-card border border-border/50 rounded-2xl p-5 shadow-outset`
4. **Toolbar Filter & Search**:
   - Style Box: `bg-card border border-border/40 rounded-2xl p-4 shadow-outset`
   - Penempatan Search: Selalu berada di sebelah kiri dengan ikon magnify glass (`Search`).
5. **Table Style**:
   - Pembungkus Tabel: `bg-card border border-border/40 rounded-2xl overflow-hidden shadow-outset`
   - Header Tabel: `bg-muted/30 border-b border-border/40 px-5 py-3.5 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground`
   - Padding Baris: `px-5 py-4` (lebih kompak untuk optimalisasi kepadatan informasi)
   - Transisi Baris: `hover:bg-primary/3 transition-colors duration-150`

---

## Bagian 4 — Alternatif Pengisian Topbar Kiri

Topbar kiri didesain untuk menampilkan informasi global yang persisten. Judul halaman tetap diletakkan di dalam konten halaman utama (menggunakan `PageLayout`).

### 4.1 Khusus Halaman Dashboard (Berbeda)
Di halaman Dashboard, sisi kiri topbar diisi dengan:
- **Greeting & Waktu**: Menyapa pengguna berdasarkan nama dan menampilkan tanggal hari ini secara elegan.
  - *Contoh*: `Selamat pagi, Ahmad 👋 · Kamis, 10 Juli 2026` (dengan font `text-[13px] font-black`)

### 4.2 Halaman Umum (Selain Dashboard)
Di seluruh halaman selain Dashboard, sisi kiri topbar diisi secara seragam dengan salah satu opsi berikut (Opsi 1 direkomendasikan pada tahap awal):

- **Opsi 1: Periode Aktif Indicator (Rekomendasi Utama Tahap Awal)**
  - Menampilkan badge periode pendaftaran yang sedang aktif di sistem.
  - *Contoh*: `● Gelombang 2 — Jul 2026`
  - *Fungsionalitas*: Dapat diklik untuk langsung membuka menu preferensi periode di Pengaturan.
- **Opsi 2: Global Search Trigger (Rekomendasi Tahap Lanjut)**
  - Pill button pencarian global yang memicu Command Palette (`⌘K`) untuk mencari lintas siswa, kelas, atau transaksi.
