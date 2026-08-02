# 📋 MIGRATION STEPS: Langkah Demi Langkah Migrasi Sistem Rumah Tahsin

Dokumen ini membagi proses migrasi menjadi 4 fase utama secara terperinci. Setiap fase memuat daftar tindakan konkret, lokasi file baru, referensi file lama, dan cara verifikasinya.

---

## 🛠️ Fase 1: Setup Fondasi Global & Desain Neumorphic (Skeuomorphic)
Fase ini berfokus pada penyusunan fondasi sistem agar siap dipakai oleh modul-modul fitur di atasnya.

### Langkah 1.1: Konfigurasi Tema & CSS Variables
*   **Tujuan**: Menyiapkan variabel CSS Tailwind untuk tema 3D taktil / Skeuomorphic.
*   **File Baru**: `src/app/globals.css` (Modifikasi file bawaan Next.js).
*   **Detail Kode**:
    *   Definisikan warna dasar mode terang (bersih, dengan aksen **Pink tersaturasi tinggi** sebagai primary).
    *   Definisikan warna dasar mode gelap (slate pekat `#121620`, dengan aksen **Pink terang / pastel bervolume**).
    *   Definisikan token bayangan: `shadow-outset-light`, `shadow-inset-light`, `shadow-outset-dark`, `shadow-inset-dark`.
*   **Verifikasi**: Jalankan server dev (`npm run dev`) dan pastikan tidak ada sintaks CSS Tailwind v4/v3 yang salah.

### Langkah 1.2: Inisialisasi Database Client (SSOT Prisma)
*   **Tujuan**: Membuat instance Prisma Client tunggal agar terhindar dari error "too many connections" saat Next.js melakukan hot-reload di mode pengembangan.
*   **File Baru**: `src/lib/prisma.ts`
*   **Detail Kode**:
    ```typescript
    import { PrismaClient } from '@prisma/client'
    const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }
    export const prisma = globalForPrisma.prisma ?? new PrismaClient()
    if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
    ```
*   **Verifikasi**: Lakukan import instansi `prisma` di modul tes kecil atau API route awal, jalankan query `prisma.user.findFirst()` dan pastikan data terpanggil.

### Langkah 1.3: Pembuatan Komponen Atom UI Neumorphic (SSOT UI)
*   **Tujuan**: Membaca komponen UI global lama di `frontend/src/components/ui/` dan menulis ulang ke versi skeuomorphic bervolume.
*   **File-File Baru**:
    *   `src/components/ui/button.tsx` (Tombol elastis taktil 3D: active state memicu `shadow-inset` & `translate-y-[1px]`).
    *   `src/components/ui/input.tsx` (Input text cekung: fokus memicu `shadow-inset` tajam).
    *   `src/components/ui/card.tsx` (Panel timbul bevel lembut: `shadow-outset`).
    *   `src/components/ui/dialog.tsx` (Modal popup bertema kaca buram / glassmorphism di dark mode).
*   **Verifikasi**: Render seluruh tombol dan input di halaman beranda sementara (`src/app/page.tsx`), periksa kecocokan bayangan dan transisinya pada mode terang & mode gelap.

---

## 🌐 Fase 2: Pemisahan Logika Backend (Services & Controllers)
Fase ini memecah file tunggal raksasa `backend/server.py` (2300+ baris) menjadi modul-modul bisnis logic kecil terpisah yang mematuhi SRP (Single Responsibility Principle).

### Langkah 2.1: Pembuatan Auth Service & API Rute
*   **Tujuan**: Menyediakan login credential admin dan bendahara menggunakan database PostgreSQL.
*   **File Baru**:
    *   `src/services/auth.service.ts` (Validasi password menggunakan `bcrypt`, decode/encode JWT jika diperlukan).
    *   `src/app/api/auth/[...nextauth]/route.ts` (Konfigurasi NextAuth API route untuk menangani otentikasi sesi).
*   **Verifikasi**: Lakukan pengujian login via Postman/Client ke endpoint `/api/auth/callback/credentials`.

### Langkah 2.2: Pembuatan Siswa & Kelompok Service
*   **Tujuan**: Migrasi logika CRUD profil siswa, pemindahan kelas/kelompok, dan generate NIS otomatis.
*   **File Sumber Lama**: `backend/server.py` (Fungsi CRUD siswa & kelompok).
*   **File Baru**:
    *   `src/services/siswa.service.ts` (CRUD, relasi junction `siswa_kelas` & `siswa_kelompok`).
    *   `src/app/api/siswa/route.ts` & `/api/siswa/[nis]/route.ts` (API controller tipis).
*   **Verifikasi**: Hit API POST `/api/siswa` untuk membuat data siswa baru, pastikan relasi `siswa_kelas` di database terisi otomatis secara konsisten.

### Langkah 2.3: Pembuatan Pendaftaran & WhatsApp Link Service
*   **Tujuan**: Mengelola form pendaftaran dinamis, status pendaftar, dan merakit text template notifikasi WhatsApp.
*   **File Sumber Lama**: `backend/server.py` & `backend/whatsapp_router.py`.
*   **File Baru**:
    *   `src/services/pendaftaran.service.ts` (Logika persetujuan pendaftar, konversi pendaftar menjadi siswa aktif).
    *   `src/services/whatsapp.service.ts` (Pengambil template dari tabel `settings_whatsapp` dan perakit link `https://wa.me/`).
    *   `src/app/api/pendaftar/route.ts` & `/api/pendaftar/[id]/route.ts`.
*   **Verifikasi**: Tes skenario persetujuan pendaftar lewat API PATCH `/api/pendaftar/[id]`, verifikasi data siswa baru ter-insert otomatis dengan status pendaftaran berubah menjadi `Siswa_Aktif`.

### Langkah 2.4: Pembuatan Pembayaran SPP & Server-Side PDF Service
*   **Tujuan**: Validasi SPP multi-bulan, upload bukti transfer, pencatatan audit log transaksi, dan pembuatan file PDF kuitansi resmi.
*   **File Sumber Lama**: `backend/server.py` (Logika keuangan & transaksi SPP).
*   **File Baru**:
    *   `src/services/pembayaran.service.ts` (CRUD Pembayaran, pencatatan `detail_pembayaran` per bulan/tahun, dan insert ke `audit_logs`).
    *   `src/services/pdf.service.ts` (Generator PDF Server-Side untuk kuitansi resmi).
    *   `src/app/api/pembayaran/route.ts` & `/api/pembayaran/[id]/kuitansi/route.ts` (Mengembalikan output PDF stream).
*   **Verifikasi**: Jalankan request GET `/api/pembayaran/[id]/kuitansi` di browser dan pastikan dokumen PDF kuitansi tampil secara bersih dan profesional.

---

## 🖥️ Fase 3: Migrasi Frontend Features (Modular & State Isolation)
Fase ini berfokus pada konversi file `.jsx` lama ke komponen TypeScript `.tsx` yang tertata di dalam folder fiturnya masing-masing.

### Langkah 3.1: Setup Custom Hooks Data Fetching (React Query)
*   **Tujuan**: Memisahkan logika request backend dari presentasi visual UI.
*   **File-File Baru**:
    *   `src/features/siswa/hooks/useSiswa.ts` (Membungkus query list siswa, mutation tambah/edit).
    *   `src/features/pembayaran/hooks/usePembayaran.ts` (Query data tagihan & riwayat transaksi).
*   **Aturan**: Jangan gunakan `useEffect` murni untuk fetch data di dalam komponen UI.

### Langkah 3.2: Migrasi Halaman Manajemen Akademik (Siswa, Kelas & Kelompok)
*   **Tujuan**: Migrasi UI admin untuk mengelola akademik.
*   **File Sumber Lama**: `frontend/src/pages/Siswa.jsx`, `Kelompok.jsx`, `Kelas.jsx`.
*   **File Baru**:
    *   `src/features/siswa/components/SiswaTable.tsx`
    *   `src/features/kelompok/components/KelompokList.tsx`
*   **Verifikasi**: Pastikan fitur filter pencarian instan, pagination, dan modal input data berjalan lancar tanpa re-render berlebihan.

### Langkah 3.3: Migrasi Halaman Pembayaran & Verifikasi SPP (Keuangan)
*   **Tujuan**: Antarmuka untuk bendahara guna melakukan filter, validasi upload bukti transfer, dan cetak kuitansi.
*   **File Sumber Lama**: `frontend/src/components/keuangan/StatusSpp.jsx` & `frontend/src/pages/Keuangan.jsx`.
*   **File Baru**:
    *   `src/features/pembayaran/components/VerifikasiSppModal.tsx`
    *   `src/features/pembayaran/components/SppTunggakanTable.tsx`
*   **Verifikasi**: Klik tombol verifikasi transaksi, periksa transisi delay 3D tombol, dan pastikan status ter-update secara real-time di UI melalui invalidasi cache React Query.

### Langkah 3.4: Migrasi Halaman Portal Wali Murid
*   **Tujuan**: Antarmuka bagi wali murid untuk memeriksa tunggakan SPP anak & mengunggah bukti bayar secara mandiri tanpa login akun.
*   **File Sumber Lama**: `frontend/src/pages/Portal.jsx`, `SiswaPortal.jsx`, `BayarSPP.jsx`.
*   **File Baru**:
    *   `src/features/portal/components/CariSiswaCard.tsx`
    *   `src/features/portal/components/UploadBuktiForm.tsx`
*   **Verifikasi**: Akses portal, lakukan pencarian NIS siswa, dan unggah berkas bukti pembayaran. Pastikan data masuk ke tabel `Pembayaran` dengan status `Menunggu`.

---

## 🔗 Fase 4: Integrasi Akhir, Routing, & Uji Kelayakan Produksi
Fase penutup untuk merakit halaman-halaman Next.js dan menjamin performa rilis.

### Langkah 4.1: Pemetaan Rute App Router
*   **Tujuan**: Menghubungkan URL Next.js ke folder fitur terkait.
*   **File Baru**:
    *   `src/app/dashboard/siswa/page.tsx` (Mengimpor dan merender `<SiswaDashboard />` dari `src/features/siswa`).
    *   `src/app/portal/page.tsx` (Mengimpor `<PortalWali />` dari `src/features/portal`).
*   **Verifikasi**: Buka setiap rute di browser, pastikan layout sidebar admin dan responsivitas halaman di mobile/desktop berfungsi dengan baik.

### Langkah 4.2: Konfigurasi Middleware & Proteksi Rute
*   **Tujuan**: Mengunci rute `/dashboard/*` agar hanya bisa diakses oleh admin/bendahara yang telah login.
*   **File Baru**: `src/middleware.ts`
*   **Detail Kode**: Menggunakan middleware NextAuth untuk mendeteksi token JWT sesi. Jika tidak ada, redirect user ke halaman login `/` secara otomatis.
*   **Verifikasi**: Coba buka `/dashboard` di tab samaran (*incognito*), pastikan ditolak dan langsung diarahkan kembali ke beranda.

### Langkah 4.3: Build Test & Linting Check
*   **Tujuan**: Memastikan seluruh tipe data TypeScript sinkron dan siap di-deploy ke VPS.
*   **Perintah**: `npm run build`
*   **Verifikasi**: Pastikan tidak ada error kompilasi, peringatan linting (ESLint), atau file *broken import* yang tersisa. Output build folder `.next` berhasil terbentuk dengan sukses.
