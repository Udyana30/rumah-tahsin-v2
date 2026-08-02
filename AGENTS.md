# 🤖 AGENT PLAYBOOK: Panduan & Rencana Kerja Migrasi Sistem Rumah Tahsin Al Fatih

Dokumen ini adalah cetak biru (*blueprint*) dan instruksi instruksional untuk agen AI/developer guna melanjutkan migrasi sistem dari backend Python lama + frontend React lama ke dalam proyek Next.js baru (`sim-rumah-tahsin`).

---

## 📌 1. Konteks & Status Terkini Proyek
*   **Database**: PostgreSQL 16 berjalan di kontainer Docker lokal (Port `5432`).
*   **ORM**: Prisma 7.x terkonfigurasi menggunakan `prisma.config.ts`. Properti `url` di dalam `schema.prisma` didelegasikan ke file konfigurasi untuk kompatibilitas.
*   **Prisma Client**: Telah di-generate menggunakan adapter `@prisma/adapter-pg` dan `pg`.
*   **Seeding Database**: Telah diselesaikan dengan sukses (`npx prisma db seed`).
    *   **Super Admin**: `admin@tahsin.com` (password: `admin123`)
    *   **Bendahara**: `bendahara@tahsin.com` (password: `bendahara123`)
    *   **WhatsApp Settings**: Pengaturan awal untuk template otomatis telah di-insert ke tabel `whatsapp_config`.

---

## 🏗️ 2. Aturan Ketat Arsitektur & Desain Kode

Setiap penulisan kode baru harus mematuhi aturan ketat berikut tanpa toleransi:

### A. Struktur Folder Berbasis Fitur (*Feature-Based Directory Structure*)
Halaman-halaman rute (`app/`) hanya berfungsi sebagai *routing entry points* tipis. Seluruh komponen, state logic, hooks, dan assets dipusatkan di bawah direktori `src/features/[nama-fitur]/`. Berikut adalah bagan visual struktur direktori `src/` yang wajib diikuti:

```
src/
├── app/                        # Next.js App Router (Entrypoint Rute & API)
│   ├── api/                    # API Controllers (Menggunakan SRP)
│   │   ├── auth/route.ts
│   │   ├── siswa/route.ts
│   │   └── ...
│   ├── dashboard/page.tsx      # Rute Dashboard (Hanya mengimpor DashboardFeature)
│   └── ...
├── components/                 # Global UI & Layout Components (SSOT design)
│   ├── ui/                     # Komponen Atom (Button, Input, Dialog, dst.)
│   ├── sidebar.tsx             # Navigasi Admin & Bendahara
│   └── layout.tsx              # Wrapper layout umum
├── features/                   # Modul Fitur Aplikasi
│   ├── auth/                   # Modul Authentication & Session
│   ├── dashboard/              # Halaman Utama Admin & Widget Finansial
│   ├── siswa/                  # Manajemen Profil Siswa & Kelas
│   ├── kelompok/               # Manajemen Kelompok Belajar
│   ├── pendaftaran/            # Formulir Dinamis & Gelombang Pendaftaran
│   ├── pembayaran/             # Validasi SPP & Catatan Kuitansi
│   ├── settings/               # Konfigurasi Rekening & Notifikasi WA
│   └── portal/                 # Portal Wali Murid (Cari Siswa & Upload Bukti SPP)
├── lib/                        # Pustaka & Konfigurasi Global
│   ├── prisma.ts               # Global Prisma Client Instance (SSOT)
│   ├── cloudinary.ts           # Koneksi API Cloudinary
│   └── utils.ts                # Penggabung class CSS
└── services/                   # Business Logic Services (SRP Backend)
    ├── siswa.service.ts
    ├── pembayaran.service.ts
    ├── pendaftaran.service.ts
    └── ...
```

*   **Routes (`src/app/`)**: Hanya menampung file routing Next.js (`page.tsx`, `layout.tsx`, `route.ts`). Tidak boleh berisi komponen UI besar atau logika bisnis. Tugasnya hanya mengimpor komponen kontainer dari folder fitur.
*   **Features (`src/features/[nama-fitur]/`)**: Tempat tinggal seluruh komponen, custom hooks, file API client, types, dan utils spesifik untuk fitur tersebut.
    *   *Komponen spesifik* (misal: `SiswaTable.tsx`) ditaruh di dalam `src/features/siswa/components/`.
    *   *Komponen global/reusable* (misal: tombol Neumorphic umum, dialog, toast, sidebar utama) ditaruh di `src/components/ui/` atau `src/components/`.
*   **Barrel Exports**: Setiap modul fitur wajib mengekspos API eksternalnya secara terbatas melalui berkas `index.ts` di root folder fitur tersebut (Prinsip SSOT).

### B. Pemisahan Logika Backend (Clean Backend & SRP)
*   **Controllers (`src/app/api/...`)**: Berfungsi sebagai pelindung rute. Melakukan pemeriksaan otentikasi session, validasi input menggunakan skema `Zod`, lalu meneruskan data ke Service.
*   **Services (`src/services/...`)**: Berisi aturan bisnis inti sistem. Satu berkas service (misal: `siswa.service.ts`) hanya mengelola urusan domainnya (SRP). Seluruh transaksi Prisma dan interaksi penyimpanan media dilakukan di sini.

### C. Strategi State Management
*   **Server State (Data API)**: Menggunakan library `@tanstack/react-query` atau `SWR`. Semua query/mutation wajib dibungkus di dalam berkas `hooks/` per fitur (misal: `src/features/siswa/hooks/useSiswa.ts`). **Dilarang keras** menggunakan raw `useEffect` + `fetch` langsung di komponen UI untuk mengambil data dari backend.
*   **Client State**: Menggunakan hook standar React (`useState`, `useContext`) tanpa pustaka eksternal tambahan.

### D. Tema Desain Utama: Modern Skeuomorphism & 3D Tactile (Aturan Ketat)

Tema utama wajib didasarkan pada **Skeuomorphism Modern (3D Tactile/Neumorphism)**. Ini memberikan kesan fisik, bervolume, dan nyata pada elemen UI. Di samping itu, tema didesain dengan kontras yang matang untuk mode terang dan gelap:

1.  **Skeuomorphic Shadows & Bevels**:
    *   **Outset (Timbul)**: Untuk kartu, panel, dan tombol dalam keadaan normal.
        *   Light Mode: `shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff]`
        *   Dark Mode: `shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433]`
    *   **Inset (Cekung)**: Untuk input text, textarea, status well, atau tombol saat diklik (active state).
        *   Light Mode: `shadow-[inset_4px_4px_8px_#cfd4df,inset_-4px_-4px_8px_#ffffff]`
        *   Dark Mode: `shadow-[inset_4px_4px_8px_#0a0d13,inset_-4px_-4px_8px_#1e2433]`

2.  **Skeuomorphic Button Interaction (Tombol Fisik Nyata)**:
    *   Tombol harus memiliki perpindahan visual secara fisik. Ketika diklik/aktif, tombol turun secara translasi Y (`translate-y-[1px]`), mengecil sedikit (`scale-[0.98]`), dan bayangannya bertransisi dari *outset shadow* ke *inset shadow* secara halus (`transition-all`).

3.  **Warna & Skema Mode Terang (Light Mode)**:
    *   Layout dan warna latar belakang tetap dipertahankan bersih dan terang seperti sistem lama.
    *   **Warna Primary (Utama)**: Menggunakan warna **Pink dengan saturasi yang ditingkatkan (lebih vibrant / hidup)** untuk menarik perhatian di area aksi penting, tombol utama, dan header yang relevan.

4.  **Warna & Skema Mode Gelap (Dark Mode) + Aksen Glassmorphism**:
    *   Latar belakang menggunakan warna gelap bernuansa hitam/biru tua slate pekat (`#121620`).
    *   **Warna Primary (Utama)**: Menggunakan warna **Pink yang dibuat sedikit lebih terang (bright pink / pastel pink bervolume)** agar tetap kontras dan terbaca jelas pada layar gelap.
    *   **Aksen Glassmorphism**: Panel sekunder atau widget overlay di mode gelap dikombinasikan dengan efek kaca buram (*frosted glass*). Menggunakan utility Tailwind `backdrop-blur-md bg-white/5 border border-white/10` namun **tetap dibingkai dengan bayangan skeuomorphic timbul/cekung** agar estetika 3D skeuomorphism tetap terjaga sebagai fondasi utama.

### E. Integrasi Pihak Ketiga & Dokumen
1.  **WhatsApp**: Tidak menggunakan API Gateway server-side berbayar. Seluruh pengiriman pesan dilakukan menggunakan URL redirection client-side: `https://wa.me/{nomor}?text={pesan}`.
2.  **Media Storage**: Menggunakan API Cloudinary untuk mengunggah gambar bukti transfer SPP atau banner kelas.
3.  **PDF Receipt**: Pembuatan kuitansi pembayaran SPP dikelola di sisi server (Server-Side PDF) agar proses aman dan performa maksimal.

---

## 📁 3. Pemetaan Fitur & Rute Migrasi

| Fitur / Halaman | File Sumber Lama | Lokasi Folder Fitur Baru | Rute Halaman Next.js Baru |
| :--- | :--- | :--- | :--- |
| **Login Admin/Bendahara** | `Login.jsx` | `src/features/auth/` | `/` (Rute Utama) |
| **Dashboard Stats** | `Dashboard.jsx`, `Keuangan.jsx` | `src/features/dashboard/` | `/dashboard` |
| **Manajemen Siswa** | `Siswa.jsx`, `SiswaKeuanganDetail.jsx` | `src/features/siswa/` | `/dashboard/siswa` |
| **Manajemen Kelompok** | `Kelompok.jsx`, `KelompokDetail.jsx` | `src/features/kelompok/` | `/dashboard/kelompok` |
| **Manajemen Kelas** | `Kelas.jsx`, `KelasDetail.jsx` | `src/features/kelas/` | `/dashboard/kelas` |
| **Verifikasi Pendaftar** | `Pendaftar.jsx`, `PendaftarDetail.jsx` | `src/features/pendaftaran/` | `/dashboard/pendaftar` |
| **Formulir Pendaftaran** | `Daftar.jsx`, `DaftarKelas.jsx`, `Pendaftaran.jsx` | `src/features/pendaftaran/` | `/daftar` & `/daftar/[slug]` |
| **Verifikasi SPP** | `Keuangan.jsx` | `src/features/pembayaran/` | `/dashboard/pembayaran` |
| **Portal Wali Murid** | `Portal.jsx`, `SiswaPortal.jsx`, `BayarSPP.jsx` | `src/features/portal/` | `/portal` & `/portal/siswa/[nis]` |
| **Laporan Finansial** | `Laporan.jsx` | `src/features/laporan/` | `/dashboard/laporan` |
| **Pengaturan Sistem** | `Pengaturan.jsx`, `pengaturan/*` | `src/features/settings/` | `/dashboard/settings` |

---

## 📁 4. Anatomi Detail Struktur Folder Fitur (Contoh Kasus: Fitur Siswa)

Setiap folder di dalam `src/features/[feature-name]` akan diatur dengan subfolder mandiri untuk memisahkan kepentingan (SRP). Berikut adalah contoh struktur lengkap di bawah `src/features/siswa/`:

```
src/features/siswa/
├── components/                 # Sub-komponen yang hanya digunakan di fitur ini
│   ├── SiswaTable.tsx          # Tabel daftar siswa dengan pagination & filter skeuomorphic
│   ├── SiswaFormModal.tsx      # Modal form tambah/edit siswa
│   └── SiswaCardDetail.tsx     # Tampilan ringkasan profil siswa
├── hooks/                      # Custom hooks khusus untuk data fetching/state lokal fitur ini
│   ├── useSiswa.ts             # Hook custom untuk data query & mutation (membungkus react-query)
│   └── useSiswaFormState.ts    # Hook custom untuk mengelola state form & validasi klien
├── services/                   # Client-side API fetchers (berhubungan dengan /api/siswa)
│   └── siswa.api.ts            # Fungsi axios/fetch (e.g. getSiswa, createSiswa, updateSiswa)
├── types/                      # Interface/type TypeScript lokal untuk fitur ini
│   └── index.ts                # Definisikan interface Siswa, SiswaFilters, dll.
├── utils/                      # Helper/fungsi utilitas spesifik untuk data siswa
│   └── formatNis.ts            # Fungsi pemformatan string NIS
└── index.ts                    # Entrypoint publik (Barrel Export)
```

> [!NOTE]
> **Prinsip SSOT (Single Source of Truth) pada File `index.ts`**:
> File `index.ts` pada root fitur bertindak sebagai gerbang keluar. Hanya ekspor yang benar-benar dibutuhkan oleh halaman luar (seperti komponen utama, tipe data dasar) yang diekspos. Rute Next.js di `src/app/siswa/page.tsx` hanya akan mengimpor komponen kontainer utama dari file entrypoint ini:
> `import { SiswaDashboard } from "@/features/siswa"`

---

## 🪝 5. Strategi Manajemen State & Custom Hooks

Manajemen state akan dibagi menjadi dua jenis utama dengan pendekatan arsitektur bersih:

### A. Server State (Data Fetching & Caching)
Untuk sinkronisasi data dari backend/database PostgreSQL ke frontend, kita menggunakan library **React Query (`@tanstack/react-query`)** untuk mengelola cache, revalidasi otomatis, status loading/error, dan update optimis.
*   **Best Practice**: Semua hook React Query dibungkus ke dalam custom hook di folder `hooks/` masing-masing fitur.
*   **Contoh Implementasi (`src/features/siswa/hooks/useSiswa.ts`)**:
    ```typescript
    import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
    import { fetchSiswaList, updateSiswa } from '../services/siswa.api'

    export function useSiswaList(filters: any) {
      return useQuery({
        queryKey: ['siswa', filters],
        queryFn: () => fetchSiswaList(filters),
      })
    }

    export function useUpdateSiswa() {
      const queryClient = useQueryClient()
      return useMutation({
        mutationFn: updateSiswa,
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['siswa'] })
        },
      })
    }
    ```

### B. Client State (UI & Local State)
Untuk mengelola status antarmuka lokal (seperti langkah-langkah wizard pendaftaran, status toggle sidebar, atau state efek skeuomorfik hover/click 3D), kita menggunakan **Custom React Hooks murni** (tanpa pustaka pihak ketiga jika tidak diperlukan) untuk menjaga keringnya ukuran bundle aplikasi.
*   **Contoh Custom Hook UI**: Hook `useSkeuomorphicPress` untuk mendeteksi penekanan tombol dan menghasilkan delay visual translasi 3D.

---

## 📜 6. Skema Database Relasional (Prisma)

Aplikasi terhubung ke database PostgreSQL dengan 15 model tabel utama berikut yang ter-normalisasi:

### 1. `User` (Nama Tabel: `users`)
Menampung kredensial akun login sistem NextAuth untuk Admin dan Bendahara.
*   `id`: `String` (UUID, Primary Key)
*   `email`: `String` (Unique)
*   `passwordHash`: `String` (Hashed password)
*   `name`: `String` (Nama Lengkap)
*   `role`: `Enum Role` (`admin` / `bendahara`)
*   `username`: `String` (Unique, Optional - untuk cadangan sinkronisasi NIS)
*   `mustChangePassword`: `Boolean` (Default: `false` - flag force change password)
*   `createdAt` & `updatedAt`: `DateTime` (Timestamptz)

### 2. `PeriodePendaftaran` (Nama Tabel: `periode_pendaftaran`)
Menampung data gelombang pendaftaran atau tahun ajaran aktif.
*   `id`: `String` (UUID, Primary Key)
*   `nama`: `String` (e.g. "Gelombang I - 2026")
*   `aktif`: `Boolean` (Default: `false` - menandakan periode yang sedang berjalan)
*   `createdAt` & `updatedAt`: `DateTime` (Timestamptz)

### 3. `Kelas` (Nama Tabel: `kelas`)
Menampung kategori kelas tahsin (contoh: Kelas Anak, Kelas Dewasa) beserta struktur formulir kustomnya.
*   `id`: `String` (UUID, Primary Key)
*   `nama`: `String` (Nama Kelas)
*   `slug`: `String` (Unique - untuk URL pendaftaran)
*   `deskripsi`: `String` (Optional)
*   `biaya`: `Int` (Default: `150000` - SPP bulanan/daftar)
*   `kapasitas`: `Int` (Default: `30`)
*   `jadwal`: `Json` (Default: `[]` - daftar hari & jam kelas)
*   `bannerUrl`: `String` (Optional - Cloudinary URL)
*   `instruksi`: `String` (Optional - instruksi transfer)
*   `rekeningInfo`: `String` (Optional)
*   `formSchema`: `Json` (Default: `[]` - dynamic field builder schema)
*   `gambarUrls`: `Json` (Default: `[]` - galeri gambar kelas)
*   `aktif`: `Boolean` (Default: `true`)
*   `periodeId`: `String` (UUID, Relation to `PeriodePendaftaran`)
*   `createdAt` & `updatedAt`: `DateTime` (Timestamptz)

### 4. `Kelompok` (Nama Tabel: `kelompok`)
Kelompok belajar (halaqah) pecahan dari kelas utama dengan jadwal & kuota sendiri.
*   `id`: `String` (UUID, Primary Key)
*   `kelasId`: `String` (UUID, Relation to `Kelas`)
*   `nama`: `String` (e.g. "Kelompok A1")
*   `deskripsi`: `String` (Optional)
*   `jadwal`: `Json` (Default: `[]` - detail slot waktu belajar)
*   `kapasitas`: `Int` (Default: `30`)
*   `prefixNis`: `String` (Optional - e.g. "RT-A1")
*   `lastSeq`: `Int` (Default: `1` - counter untuk generate nomor urut NIS berikutnya)
*   `createdAt` & `updatedAt`: `DateTime` (Timestamptz)

### 5. `Siswa` (Nama Tabel: `siswa`)
Data profil induk siswa Rumah Tahsin (tidak memiliki credential login).
*   `nis`: `String` (Primary Key - Format kustom/unik)
*   `nama`: `String` (Nama Lengkap Siswa)
*   `status`: `Enum StatusSiswa` (`Aktif` / `Cuti` / `Keluar`)
*   `tanggalDaftar`: `DateTime` (Format Date)
*   `whatsapp`: `String` (Nomor kontak wali murid)
*   `jenisKelamin`: `Enum Gender` (`Laki_laki` / `Perempuan`)
*   `ttl`: `String` (Tempat Tanggal Lahir)
*   `alamat`: `String`
*   `namaAyah` & `hpAyah`: `String` (Optional)
*   `namaIbu` & `hpIbu`: `String` (Optional)
*   `formData`: `Json` (Default: `{}` - data kustom hasil input pendaftaran dinamis)
*   `periodeId`: `String` (UUID, Relation to `PeriodePendaftaran`)
*   `createdAt` & `updatedAt`: `DateTime` (Timestamptz)

### 6. `SiswaKelas` (Nama Tabel: `siswa_kelas`)
Junction Table (Many-to-Many) antara Siswa dan Kelas yang diikuti.
*   `siswaNis`: `String` (Relation to `Siswa`)
*   `kelasId`: `String` (UUID, Relation to `Kelas`)
*   `assignedAt`: `DateTime` (Default: `now`)
*   *Composite Primary Key*: `[siswaNis, kelasId]`

### 7. `SiswaKelompok` (Nama Tabel: `siswa_kelompok`)
Junction Table (Many-to-Many) antara Siswa dan Kelompok Belajarnya.
*   `siswaNis`: `String` (Relation to `Siswa`)
*   `kelompokId`: `String` (UUID, Relation to `Kelompok`)
*   `assignedAt`: `DateTime` (Default: `now`)
*   *Composite Primary Key*: `[siswaNis, kelompokId]`

### 8. `PendaftarDinamis` (Nama Tabel: `pendaftar_dinamis`)
Menampung data formulir pendaftar calon siswa baru dari form dinamis publik beserta status verifikasinya.
*   `id`: `String` (Primary Key - String acak)
*   `kelasId`: `String` (UUID, Relation to `Kelas`)
*   `biaya`: `Int` (Biaya pendaftaran yang disepakati)
*   `formData`: `Json` (Default: `{}` - isi input formulir dinamis)
*   `buktiPath`: `String` (Optional - Cloudinary URL bukti pembayaran)
*   `status`: `Enum StatusPendaftar` (`Menunggu_Pembayaran` / `Menunggu_Verifikasi` / `Disetujui` / `Ditolak` / `Revisi_Diperlukan` / `Siswa_Aktif`)
*   `deleteMode`: `Enum DeleteMode` (`otomatis` / `manual`)
*   `autoDeleteAt`: `DateTime` (Optional - waktu penghapusan otomatis jika tidak membayar)
*   `periodeId`: `String` (UUID, Relation to `PeriodePendaftaran`)
*   `akunGenerated`: `Boolean` (Default: `false` - flag status migrasi ke data siswa aktif)
*   `siswaNis`: `String` (Optional - jika pendaftar telah disetujui, terhubung ke NIS Siswa)
*   `createdAt`, `submittedAt`, `approvedAt`, `rejectedAt`, `revisiAt`, `akunAt`: `DateTime` (Timestamptz)
*   `approvedBy` & `rejectedBy`: `String` (Email admin yang memproses)
*   `alasanTolak` & `revisiCatatan`: `String` (Optional - catatan interaksi admin)
*   `updatedAt`: `DateTime` (Timestamptz)

### 9. `Pembayaran` (Nama Tabel: `pembayaran`)
Log utama transaksi pembayaran SPP/Pendaftaran yang diunggah oleh wali murid atau dimasukkan manual oleh bendahara.
*   `id`: `String` (Primary Key - Kustom ID unik)
*   `nis`: `String` (Relation to `Siswa`)
*   `total`: `Int` (Total nominal transfer)
*   `keterangan`: `String` (Optional)
*   `tanggal`: `DateTime` (Waktu transfer dilakukan)
*   `buktiPath`: `String` (Optional - Cloudinary URL bukti transfer)
*   `pengirim`: `String` (Optional - nama rekening pengirim)
*   `catatan`: `String` (Optional)
*   `status`: `Enum StatusPembayaran` (`Menunggu` / `Tervalidasi` / `Ditolak`)
*   `validatedBy` & `validatedAt`: `String` & `DateTime` (Pencatat verifikasi bendahara)
*   `rejectedBy` & `rejectedAt`: `String` & `DateTime` (Pencatat penolakan bendahara)
*   `createdAt` & `updatedAt`: `DateTime` (Timestamptz)

### 10. `DetailPembayaran` (Nama Tabel: `detail_pembayaran`)
Rincian item di dalam satu transaksi pembayaran (mendukung multi-bulan SPP dalam sekali bayar/transfer).
*   `id`: `String` (UUID, Primary Key)
*   `pembayaranId`: `String` (Relation to `Pembayaran` Cascade)
*   `item`: `String` (e.g. "SPP Bulanan")
*   `bulan`: `String` (Nama bulan, e.g. "Januari")
*   `tahun`: `Int` (Tahun SPP, e.g. 2026)
*   `nominal`: `Int` (Besaran nominal per bulan)
*   *Constraint*: Unique untuk kombinasi `[pembayaranId, bulan, tahun]` (mencegah double input bulan yang sama)

### 11. `AuditLog` (Nama Tabel: `audit_logs`)
Jurnal audit finansial dan aktivitas data transaksi SPP untuk meminimalisir manipulasi keuangan.
*   `id`: `String` (UUID, Primary Key)
*   `action`: `String` (Jenis tindakan, e.g. "UPDATE_STATUS_VAL")
*   `pembayaranId`: `String` (Optional, Relation to `Pembayaran` SetNull)
*   `nis`: `String` (Optional, Relation to `Siswa` SetNull)
*   `performedByName` & `performedByEmail`: `String` (Pelaku aksi - Admin/Bendahara)
*   `catatan`: `String` (Optional)
*   `corrected`: `Boolean` (Default: `false` - menandakan log telah dikoreksi manual)
*   `correctedBy`, `correctionReason`, `correctedAt`: `String`, `String`, `DateTime` (Data koreksi)
*   `createdAt`: `DateTime` (Timestamptz)

### 12. `MediaFile` (Nama Tabel: `media_files`)
Manajer berkas media / file storage untuk integrasi Cloudinary.
*   `id`: `String` (UUID, Primary Key)
*   `storagePath`: `String` (Unique - Path penyimpanan Cloudinary)
*   `originalFilename`: `String`
*   `contentType`: `String`
*   `size`: `Int` (Ukuran file dalam bytes)
*   `uploaderEmail`: `String` (Optional)
*   `isDeleted`: `Boolean` (Default: `false`)
*   `viaPortal`: `Boolean` (Default: `false` - true jika diunggah wali murid)
*   `createdAt` & `updatedAt`: `DateTime` (Timestamptz)

### 13. `SettingsRekening` (Nama Tabel: `settings_rekening`)
Daftar nomor rekening bank resmi lembaga untuk pembayaran SPP/Pendaftaran.
*   `id`: `String` (UUID, Primary Key)
*   `bank`: `String` (Nama Bank, e.g. "Bank Syariah Indonesia")
*   `noRekening`: `String` (Nomor rekening)
*   `atasNama`: `String` (Nama pemilik rekening)
*   `isActive`: `Boolean` (Default: `true`)
*   `createdAt` & `updatedAt`: `DateTime` (Timestamptz)

### 14. `SettingsWhatsApp` (Nama Tabel: `settings_whatsapp`)
Konfigurasi template notifikasi otomatis WhatsApp beserta nomor kontak admin.
*   `id`: `String` (Primary Key, Default: `"whatsapp_config"`)
*   `adminPhone`: `String` (Nomor tujuan notifikasi konfirmasi)
*   `templateSiswaKontak`: `String` (Template notifikasi awal siswa)
*   `templateRejection`: `String` (Template penolakan bukti transfer)
*   `templateInvoice`: `String` (Template tagihan pendaftaran baru)
*   `templateConfirm`: `String` (Template konfirmasi panitia)
*   `templateReminderSimple`: `String` (Template reminder tagihan SPP bulanan sederhana)
*   `templateReminderTable`: `String` (Template rincian tabel tunggakan SPP)
*   `updatedAt`: `DateTime` (Timestamptz)

### 15. `PendaftaranLegacy` (Nama Tabel: `pendaftaran_legacy`)
Tabel arsip data pendaftaran lama (sebelum skema formulir kustom dinamis diaktifkan).
*   `id`: `String` (Primary Key)
*   `nama`: `String`
*   `umur`: `Int` (Optional)
*   `kelas`: `String`
*   `whatsapp`: `String`
*   `namaOrtu` & `alamat`: `String` (Optional)
*   `catatan` & `tanggal`: `String` (Optional)
*   `status`: `String`
*   `createdAt`, `approvedAt`, `rejectedAt`: `DateTime` (Timestamptz, Optional)

---

## 🔑 6.5. Konfigurasi Environment Variables (.env)

Berikut adalah daftar variabel lingkungan yang wajib didefinisikan di dalam file `sim-rumah-tahsin/.env` beserta kegunaannya masing-masing untuk lingkungan pengembangan (*development*) maupun produksi (*production*):

### 1. `DATABASE_URL`
*   **Fungsi**: URL koneksi ke database PostgreSQL utama.
*   **Format**: `postgresql://[username]:[password]@[host]:[port]/[database_name]?schema=public`
*   **Contoh Lokal**: `postgresql://admin_tahsin:rahasia_posgree@localhost:5432/rumah_tahsin?schema=public`
*   **Catatan Produksi**: Ganti host, port, username, password, dan nama database sesuai dengan kredensial database PostgreSQL produksi Anda.

### 2. `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, & `CLOUDINARY_API_SECRET`
*   **Fungsi**: Kredensial integrasi Cloudinary untuk penyimpanan berkas media (seperti bukti transfer SPP santri atau banner pendaftaran).
*   **Catatan Produksi**: Dapatkan kredensial ini dari dashboard akun Cloudinary resmi milik yayasan Anda.

### 3. `NEXTAUTH_SECRET`
*   **Fungsi**: Kunci kriptografi rahasia untuk menyandikan dan mengenkripsi data token sesi (JWT) dan kuki (*cookie*) autentikasi browser.
*   **Contoh Lokal**: `rahasia_tahsin_sistem_123`
*   **Catatan Produksi**: **Wajib** diubah dengan string acak panjang dan unik demi keamanan tingkat tinggi. Dapat dibuat di terminal dengan perintah `npx auth secret` atau `openssl rand -base64 32`.

### 4. `NEXTAUTH_URL`
*   **Fungsi**: Alamat domain kanonikal lengkap dari aplikasi Anda. Digunakan oleh NextAuth untuk menyusun tautan pengalihan (*callback URL*) yang valid saat masuk atau keluar sistem.
*   **Contoh Lokal**: `http://localhost:3000`
*   **Catatan Produksi**: **Wajib** diubah menjadi domain publik tempat aplikasi di-deploy (misalnya `https://rumahtahsin.com` atau `https://sim.rumahtahsin.com`).

---

## 🗺️ 6.7. Arsitektur Rute Lengkap & Pemetaan Halaman

Bagian ini mendefinisikan struktur rute (*routing*) Next.js App Router yang menjadi acuan tunggal (*Single Source of Truth*) dalam pengembangan seluruh halaman sistem. Semua keputusan rute harus merujuk pada dokumen ini sebelum implementasi kode dimulai.

### Prinsip Keputusan Routing:
*   **Grup Rute (`(folder)`)** memisahkan layout tanpa memengaruhi URL yang dilihat pengguna.
*   **`(public)`** → Halaman yang dapat diakses siapa saja tanpa sesi login.
*   **`(auth)`** → Halaman alur autentikasi (login, dll.) dengan layout bersih tanpa sidebar.
*   **`(dashboard)`** → Seluruh fitur manajemen internal. Dilindungi oleh `middleware.ts` server-side.
*   **`src/middleware.ts`** menjadi gerbang utama server-side yang menolak akses rute dashboard tanpa sesi valid.
*   **RBAC (Role-Based Access Control)** diterapkan di level halaman (`page.tsx`) dan API route (`route.ts`) menggunakan `getServerSession`, bukan pemisahan folder.

---

### Full Folder Structure (`src/app/`)

> [!IMPORTANT]
> **API Route Nesting Rule (RESTful Best Practice):**
> Dynamic segment folders `[id]` must always be nested **inside** the parent resource folder — not placed as siblings at the same directory level. This enforces a clean parent–child RESTful hierarchy:
> - ✅ `students/route.ts` + `students/[id]/route.ts` (correct — `[id]` is a child of `students`)
> - ❌ `students/route.ts` alongside `students-detail/[id]/route.ts` (incorrect — breaks REST hierarchy)

```text
src/app/
│
├── (auth)/                          # Group: Authentication Flow
│   └── login/
│       └── page.tsx                 # Staff login page (admin & treasurer)
│
├── (public)/                        # Group: Public Pages (No Login Required)
│   ├── layout.tsx                   # Minimal public layout (no sidebar)
│   ├── portal/
│   │   └── page.tsx                 # Guardian portal: search student & payment history
│   ├── payment/
│   │   └── page.tsx                 # Public SPP payment form (upload bank transfer proof)
│   └── registration/
│       └── page.tsx                 # Online new student registration form
│
├── (dashboard)/                     # Group: Protected Management Panel
│   ├── layout.tsx                   # Sidebar + Topbar + Session Guard + ThemeSwitcher
│   ├── page.tsx                     # Main Dashboard (KPI: students, SPP, registrants)
│   │
│   ├── registrants/                 # Module: New Applicant Approval
│   │   ├── page.tsx                 # Table of incoming registrants (pending/approved/rejected)
│   │   └── [id]/
│   │       └── page.tsx             # Registrant detail + Approve/Reject action + WA notification
│   │
│   ├── students/                    # Module: Active Student Management
│   │   ├── page.tsx                 # Student table with status & class filters
│   │   └── [id]/
│   │       └── page.tsx             # Student profile + SPP history + financial log
│   │
│   ├── classes/                     # Module: Academic Class Management
│   │   ├── page.tsx                 # Class list with student count & group info
│   │   └── [id]/
│   │       └── page.tsx             # Class detail: member list & class transfer actions
│   │
│   ├── groups/                      # Module: Study Group (Halaqah) & Teacher Management
│   │   ├── page.tsx                 # Study group list per class
│   │   └── [id]/
│   │       └── page.tsx             # Group detail: members + assigned teacher (ustadz)
│   │
│   ├── reports/                     # Module: Financial Reports
│   │   └── page.tsx                 # Monthly SPP recap, cash flow & PDF/Excel export
│   │
│   └── settings/                    # Module: System Settings
│       └── page.tsx                 # Tabbed settings: WhatsApp, Bank Account, User Account
│
├── api/                             # Next.js Internal API Routes (Backend Layer)
│   ├── auth/
│   │   └── [...nextauth]/
│   │       └── route.ts             # NextAuth handler (Credentials Provider)
│   │
│   ├── students/                    # Resource: Students
│   │   ├── route.ts                 # GET (list all), POST (create new student)
│   │   └── [id]/
│   │       └── route.ts             # GET (detail), PUT (update), DELETE (remove)
│   │
│   ├── classes/                     # Resource: Academic Classes
│   │   ├── route.ts                 # GET (list), POST (create)
│   │   └── [id]/
│   │       └── route.ts             # GET (detail), PUT (update), DELETE (remove)
│   │
│   ├── groups/                      # Resource: Study Groups
│   │   ├── route.ts                 # GET (list), POST (create)
│   │   └── [id]/
│   │       └── route.ts             # GET (detail), PUT (update), DELETE (remove)
│   │
│   ├── payments/                    # Resource: SPP Payment Transactions
│   │   ├── route.ts                 # GET (list all), POST (create new transaction)
│   │   └── [id]/
│   │       └── route.ts             # GET (detail), PUT (validate/reject proof)
│   │
│   ├── registrants/                 # Resource: Incoming Applicants (Admin)
│   │   ├── route.ts                 # GET (list all)
│   │   └── [id]/
│   │       └── route.ts             # GET (detail), PUT (approve/reject + WA notification)
│   │
│   ├── registrations/               # Resource: Public Registration Submission
│   │   └── route.ts                 # POST (submit new student application, public)
│   │
│   ├── public/                      # Public API (No Auth Required)
│   │   ├── portal/
│   │   │   └── route.ts             # GET: search student data & SPP history by name/NIS
│   │   ├── payment/
│   │   │   └── route.ts             # POST: submit payment proof from guardian (public)
│   │   └── bank-accounts/
│   │       └── route.ts             # GET: active bank account list for transfer info
│   │
│   ├── settings/                    # Resource: System Settings (Admin Only)
│   │   ├── whatsapp/
│   │   │   └── route.ts             # GET (read config), POST (update WA templates)
│   │   └── bank-accounts/
│   │       └── route.ts             # GET (list), PUT (update active bank accounts)
│   │
│   ├── audits/                      # Resource: Financial Audit Logs (Admin Only)
│   │   └── route.ts                 # GET (list audit entries)
│   │
│   ├── upload/                      # Resource: Media File Upload
│   │   └── route.ts                 # POST (upload to Cloudinary, returns public URL)
│   │
│   └── files/                       # Resource: Stored Media Files
│       └── [id]/
│           └── route.ts             # GET (access file), DELETE (remove from Cloudinary)
│
├── globals.css                      # Color tokens, skeuomorphic shadows, typography
├── layout.tsx                       # Root HTML wrapper (SessionProvider + ThemeProvider)
└── favicon.ico
```

---

### Page Route Mapping Table

| Page | URL Path | Access | Role | Legacy Reference | Description |
|---|---|---|---|---|---|
| **Login** | `/login` | 🌐 Public | — | `Login.jsx` | Split-screen + sliding doors animation via NextAuth |
| **Main Dashboard** | `/` | 🔒 Protected | Admin, Bendahara | `Dashboard.jsx` | KPI: active students, SPP arrears, new registrants |
| **Registrant List** | `/registrants` | 🔒 Protected | Admin | `Pendaftar.jsx` | Incoming applicant table with status & period filters |
| **Registrant Detail** | `/registrants/[id]` | 🔒 Protected | Admin | `PendaftarDetail.jsx` | Full applicant form + Approve/Reject + WA notification |
| **Student List** | `/students` | 🔒 Protected | Admin | `Siswa.jsx` | Student table with status & class filters |
| **Student Detail** | `/students/[nis]` | 🔒 Protected | Admin | `SiswaKeuanganDetail.jsx` | Student profile + SPP history + financial log |
| **Class List** | `/classes` | 🔒 Protected | Admin | `Kelas.jsx` + `DaftarKelas.jsx` | Academic class management with student count |
| **Class Detail** | `/classes/[id]` | 🔒 Protected | Admin | `KelasDetail.jsx` | Class members list & student transfer actions |
| **Group List** | `/groups` | 🔒 Protected | Admin | `Kelompok.jsx` | Study group (halaqah) list per class |
| **Group Detail** | `/groups/[id]` | 🔒 Protected | Admin | `KelompokDetail.jsx` | Group members + assigned teacher (ustadz) |
| **SPP Payment** | `/payments` | 🔒 Protected | **Bendahara only** | `Keuangan.jsx` | Pending SPP payment validation queue |
| **Financial Reports** | `/reports` | 🔒 Protected | **Bendahara only** | `Laporan.jsx` | Monthly SPP recap, cash flow & PDF/Excel export |
| **System Settings** | `/settings` | 🔒 Protected | Admin | `Pengaturan.jsx` + subfolder | Tabbed settings: WhatsApp, Bank Account, User Account |
| **Guardian Portal** | `/portal` | 🌐 Public | — | `Portal.jsx` | Search student by name/NIS, view SPP history |
| **Public SPP Payment** | `/payment` | 🌐 Public | — | `BayarSPP.jsx` | Class → Group → Student → Upload bank transfer proof |
| **Online Registration** | `/registration` | 🌐 Public | — | `Daftar.jsx` + `Pendaftaran.jsx` | Multi-step new student registration form |

---

### API Route Mapping Table (Aligned to Actual Services)

> [!NOTE]
> **Sub-action Route Pattern**: Discrete operations on a specific resource (that are NOT simple CRUD) must be expressed as **named sub-routes** nested inside the resource's `[id]` folder. This is the correct RESTful convention for Next.js and avoids polluting a single route handler with complex conditional logic.
>
> **Rule**: `PUT /api/students/[nis]` → for editing profile data only.  
> **Sub-action**: `POST /api/students/[nis]/transfer-class` → for class transfer (calls `StudentService.transferKelas`).  
> **Sub-action**: `PATCH /api/students/[nis]/status` → for status update (calls `StudentService.updateSiswaStatus`).

#### Students Resource (`StudentService`)
| API Endpoint | Method | Access | Service Method | Description |
|---|---|---|---|---|
| `/api/students` | GET | 🔒 Admin | `StudentService.listSiswa()` | List all students with `q`, `kelas`, `status` filters |
| `/api/students` | POST | 🔒 Admin | `StudentService.createSiswa()` | Create new student with class & group assignments |
| `/api/students/[nis]` | GET | 🔒 Admin | `StudentService.getSiswaByNis()` | Get full student detail with class & group info |
| `/api/students/[nis]` | PUT | 🔒 Admin | `StudentService.updateSiswa()` | Update student profile data |
| `/api/students/[nis]` | DELETE | 🔒 Admin | `StudentService.deleteSiswa()` | Remove student record |
| `/api/students/[nis]/transfer-class` | POST | 🔒 Admin | `StudentService.transferKelas()` | Transfer student to new class & group (atomic transaction) |
| `/api/students/[nis]/status` | PATCH | 🔒 Admin | `StudentService.updateSiswaStatus()` | Update student status (Aktif/Cuti/Keluar) |

#### Registrants Resource (`RegistrationService`)
| API Endpoint | Method | Access | Service Method | Description |
|---|---|---|---|---|
| `/api/registrants` | GET | 🔒 Admin | `RegistrationService.listPendaftar()` | List all applicants with status, class, period filters |
| `/api/registrants/[id]` | GET | 🔒 Admin | `RegistrationService.getPendaftarDetail()` | Get full applicant detail |
| `/api/registrants/[id]` | DELETE | 🔒 Admin | `RegistrationService.deletePendaftar()` | Remove applicant record |
| `/api/registrants/[id]/approve` | POST | 🔒 Admin | `RegistrationService.updatePendaftarStatus()` | Approve applicant & promote to active student |
| `/api/registrants/[id]/reject` | POST | 🔒 Admin | `RegistrationService.updatePendaftarStatus()` | Reject applicant with reason |
| `/api/registrants/[id]/request-revision` | POST | 🔒 Admin | `RegistrationService.updatePendaftarStatus()` | Request revision from applicant |
| `/api/registrants/[id]/proof` | PUT | 🔒 Admin | `RegistrationService.attachBuktiPendaftar()` | Attach payment proof to applicant |
| `/api/registrants/[id]/assign-group` | POST | 🔒 Admin | `RegistrationService.finalisasiKelompok()` | Assign applicant to a study group |
| `/api/registrants/assign-group-bulk` | POST | 🔒 Admin | `RegistrationService.finalisasiKelompokBulk()` | Bulk assign multiple applicants to a group |
| `/api/registrants/[id]/delete-settings` | PUT | 🔒 Admin | `RegistrationService.updateDeleteSettings()` | Configure auto-delete policy for applicant |
| `/api/registrations` | POST | 🌐 Public | `RegistrationService.*` | Submit new online registration form |

#### Payments Resource (`PaymentService`)
| API Endpoint | Method | Access | Service Method | Description |
|---|---|---|---|---|
| `/api/payments` | GET | 🔒 Bendahara | `PaymentService.listPayments()` | List all SPP transactions with status/NIS filters |
| `/api/payments/per-class` | GET | 🔒 Bendahara | `PaymentService.pembayaranPerKelas()` | SPP payment matrix per class (monthly grid) |
| `/api/payments/[id]/validate` | POST | 🔒 Bendahara | `PaymentService.validatePayment()` | Validate pending payment & write audit log |
| `/api/payments/[id]/reject` | POST | 🔒 Bendahara | `PaymentService.rejectPayment()` | Reject payment with reason & write audit log |
| `/api/payments/[id]/receipt` | GET | 🔒 Bendahara | `ReportService.generateReceipt()` | Generate & download PDF receipt (A5 format) |
| `/api/public/payment` | POST | 🌐 Public | `PaymentService.createPortalPayment()` | Submit SPP payment proof from guardian portal |

#### Other Resources
| API Endpoint | Method | Access | Service Method | Description |
|---|---|---|---|---|
| `/api/classes` | GET, POST | 🔒 Admin | `ClassService.*` | List & create academic classes |
| `/api/classes/[id]` | GET, PUT, DELETE | 🔒 Admin | `ClassService.*` | Detail, update, remove class |
| `/api/groups` | GET, POST | 🔒 Admin | `GroupService.*` | List & create study groups |
| `/api/groups/[id]` | GET, PUT, DELETE | 🔒 Admin | `GroupService.*` | Detail, update, remove group |
| `/api/groups/[id]/move-student` | POST | 🔒 Admin | `GroupService.*` | Move a student to a different group |
| `/api/groups/[id]/remove-student` | POST | 🔒 Admin | `GroupService.*` | Remove a student from a group |
| `/api/audits` | GET | 🔒 Admin | `AuditService.*` | List financial audit log entries |
| `/api/upload` | POST | 🔒 Admin, Bendahara | `UploadService.*` | Upload media file to Cloudinary |
| `/api/files/[id]` | GET, DELETE | 🔒 Admin | `UploadService.*` | Access or remove stored media file |
| `/api/settings/whatsapp` | GET, POST | 🔒 Admin | `WhatsappSettingsService.*` | Read & update WhatsApp notification templates |
| `/api/settings/bank-accounts` | GET, PUT | 🔒 Admin | `RekeningSettingsService.*` | Read & manage active bank accounts |
| `/api/public/portal` | GET | 🌐 Public | `StudentService.*` | Search student data & SPP history by name/NIS |
| `/api/public/bank-accounts` | GET | 🌐 Public | `RekeningSettingsService.*` | Get active bank accounts for transfer info |
| `/api/auth/[...nextauth]` | GET, POST | 🌐 Public | NextAuth | Session handler (login/logout/session) |

---

### RBAC Action Matrix per Role

| Action / Feature | Admin | Bendahara |
|---|:---:|:---:|
| View Main Dashboard KPI | ✅ | ✅ |
| View Student List | ✅ | ❌ |
| View Student Detail & SPP History | ✅ | ❌ |
| Add / Edit / Delete Student | ✅ | ❌ |
| Transfer Student Class | ✅ | ❌ |
| Update Student Status (Aktif/Cuti/Keluar) | ✅ | ❌ |
| Manage Academic Classes | ✅ | ❌ |
| Manage Study Groups & Teachers | ✅ | ❌ |
| Approve / Reject / Revise Registrants | ✅ | ❌ |
| Assign Registrant to Study Group | ✅ | ❌ |
| View SPP Payment Queue | ❌ | ✅ |
| Validate / Reject Payment Proof | ❌ | ✅ |
| View SPP Per-Class Payment Matrix | ❌ | ✅ |
| Download Payment Receipt (PDF) | ❌ | ✅ |
| View Financial Reports | ❌ | ✅ |
| Export Reports (PDF/Excel) | ❌ | ✅ |
| Manage System Settings (WA, Bank Accounts) | ✅ | ❌ |
| View Financial Audit Log | ✅ | ❌ |
| Upload Media Files | ✅ | ✅ |

---

## 💬 7. PROMPT UNTUK AGEN BARU (Salin ini untuk memulai chat baru)

```
Halo! Anda adalah agen AI yang ditugaskan untuk mengimplementasikan kode program migrasi proyek Next.js 'sim-rumah-tahsin'.

Tugas Anda saat ini adalah memulai implementasi Fase 1 dan Fase 2 secara bertahap. Silakan baca berkas 'sim-rumah-tahsin/AGENTS.md' di workspace Anda untuk memahami standar arsitektur fitur (Feature-based), Clean Backend Services (SRP), desin Skeuomorphism 3D, dan pemetaan rutenya.

Langkah pertama yang harus Anda lakukan sekarang:
1. Analisis file 'sim-rumah-tahsin/src/app/globals.css' dan perbarui variabel warnanya untuk mendukung Skeuomorphism (Light & Dark Mode) sesuai aturan 'AGENTS.md'.
2. Buat file inisialisasi Prisma Client di 'src/lib/prisma.ts' untuk mencegah kebocoran koneksi pool saat hot-reload.
3. Buatlah folder fitur 'src/features/auth' dan 'src/services/auth.service.ts' serta rute API loginnya untuk mempersiapkan otentikasi admin & bendahara.

Laporkan kesiapan Anda dan tunjukkan langkah implementasi file pertama Anda!
```
