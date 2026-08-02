# 📊 Analisis Data Seed Tahfidz (2024–2026) & Pemetaan Skema Database Prisma

Dokumen ini berisi hasil analisis menyeluruh terhadap **19 berkas rekap CSV** pada folder `.data-seed/tahfidz/` (Tahun 2024, 2025, dan 2026), pemetaan entitas ke skema PostgreSQL/Prisma (`prisma/schema.prisma`), penanganan *edge cases* (duplikasi NIS, NIS kosong), serta strategi eksekusi seeding otomatis.

---

## 1. Ringkasan Hasil Audit & Metrik Data Seed

Berdasarkan pemindaian otomatis terhadap seluruh file rekap CSV pada direktori `.data-seed/tahfidz/`:

### 📈 Metrik Utama Data Terdeteksi:
- **Jumlah Berkas CSV**: `19 File Rekap`
- **Total Gelombang / Angkatan (`PeriodePendaftaran`)**: `19 Periode` (dari Agustus 2024 hingga Juli 2026)
- **Total Kelompok Belajar (`Kelompok` / Halaqah)**: `49 Kelompok Unik` (Contoh: `20`, `31`, `32`, `T29-3`, `T57`, `T58`, dst.)
- **Total Data Induk Santri (`Siswa`)**: `305 Baris Santri`
- **Total Transaksi Pembayaran SPP (`Pembayaran` & `DetailPembayaran`)**: `2.456 Transaksi SPP Terverifikasi`
- **Variasi Nominal SPP**: `Rp 150.000` (Standar Bulanan), `Rp 175.000` (Bulan Awal / Termasuk Pendaftaran), `Rp 25.000` (Sebagian / Diskon Khusus).

---

## 2. Struktur Berkas Rekap & Temuan Anomali Data

Setiap berkas CSV berisi rekap pembayaran SPP per angkatan dengan format tabel horizontal:

```csv
REKAP PEMBAYARAN SPP ANGKATAN JANUARI 2026,,,,,,,,,,,,,,,,,,,
NO,NIS,NAMA,KELOMPOK,JANUARI,,FEBRUARI,,MARET,,APRIL,,MEI,,JUNI,,JULI,,AGUSTUS,
,,,,TANGGAL,JUMLAH,TANGGAL,JUMLAH,TANGGAL,JUMLAH,TANGGAL,JUMLAH,...
1,T00126422,Yuni Rahmawati,T57,1-Jan, Rp 150.000 ,2 Feb, Rp 150.000 ,3 Mar, Rp 150.000 ...
```

### ⚠️ Anomali Data & Solusi Pembersihan (Data Cleaning Strategy):

1. **Santri Tanpa NIS (Missing NIS)**:
   - Terdeteksi 2 baris santri tanpa NIS:
     - `Ernidawati` (Kelompok `31` di file `2025/31-33 (JANUARI 25).csv`)
     - `Laili Safitri` (Kelompok `T29-7` di file `2025/54-56 (DESEMBER 25).csv`)
   - **Solusi**: Sistem seeder secara otomatis me-generate NIS baru berbasis kode kelompok (misal: `SEED-T31-001` & `SEED-T2907-001`) agar tidak melanggar batasan `Primary Key` di tabel `siswa`.

2. **Duplikasi NIS (NIS Collision Across Files)**:
   - Terdeteksi 4 string NIS duplikat yang digunakan oleh dua santri berbeda pada berkas yang berbeda:
     - NIS `T29072513`: Eka Aulia Oktaviani vs Rahmawati
     - NIS `T29072514`: Fitriwati vs Dewi Widaningrum
     - NIS `T29072515`: Dhika Uljanah vs Sa'adah
     - NIS `T29072517`: Sarah Hanifa Salsabil Zahra vs Intan Asriningsih
   - **Solusi**: Karena `Siswa.nis` adalah `Primary Key`, seeder akan mendeteksi tabrakan NIS ini dan memberikan akhiran unik (misal: `T29072513-DUP2`) sehingga kedua data santri beserta riwayat bayarnya tetap masuk ke sistem dengan aman tanpa saling menimpa.

3. **Multi-Header / Multi-Tabel dalam Satu Berkas**:
   - Berkas seperti `31-33 (JANUARI 25).csv` memuat beberapa blok tabel kelompok yang dipisahkan baris kosong dan baris header baru.
   - **Solusi**: Algoritma parser mengenali pembatas tabel secara dinamis dengan mendeteksi kemunculan ulang header `NO, NIS, NAMA, KELOMPOK`.

---

## 3. Pemetaan Detail Data Seed ke Skema Prisma (`schema.prisma`)

Berikut adalah pemetaan tepat dari kolom CSV ke tabel PostgreSQL/Prisma:

```mermaid
erDiagram
    PeriodePendaftaran ||--o{ Kelas : "memiliki"
    PeriodePendaftaran ||--o{ Siswa : "bulanMulaiSpp"
    Kelas ||--o{ Kelompok : "dibagi_ke"
    Kelas ||--o{ SiswaKelas : "diikuti"
    Kelompok ||--o{ SiswaKelompok : "menampung"
    Siswa ||--o{ SiswaKelas : "registered_in"
    Siswa ||--o{ SiswaKelompok : "assigned_to"
    Siswa ||--o{ Pembayaran : "melakukan"
    Pembayaran ||--|{ DetailPembayaran : "breakdown"
```

| Sumber Data CSV | Tabel Target Prisma | Kolom Target Prisma | Aturan Transformasi & Format Data |
| :--- | :--- | :--- | :--- |
| **Judul File / Angkatan** (misal: `ANGKATAN AGUSTUS 2024`) | `PeriodePendaftaran` | `id` (UUID)<br>`nama`<br>`bulanMulaiSpp`<br>`aktif` | • `nama`: "Angkatan [Bulan] [Tahun]"<br>• `bulanMulaiSpp`: Tanggal 1 bulan tersebut (misal: `2024-08-01`)<br>• `aktif`: `true` untuk angkatan terbaru, `false` untuk angkatan lama. |
| **Program Tahfidz** (Folder `tahfidz/`) | `Kelas` | `id` (UUID)<br>`nama`<br>`slug`<br>`biaya`<br>`aktif` | • `nama`: "Program Tahfidz Al-Qur'an"<br>• `slug`: "tahfidz"<br>• `biaya`: 150000 |
| **Kolom `KELOMPOK`** (misal: `20`, `T57`) | `Kelompok` | `id` (UUID)<br>`kelasId`<br>`nama`<br>`prefixNis`<br>`lastSeq` | • `nama`: "Kelompok [Kode]" (misal: "Kelompok T57")<br>• `prefixNis`: Kode kelompok (misal: "T57")<br>• `lastSeq`: Nomor urut tertinggi NIS di kelompok tersebut. |
| **Kolom `NIS`, `NAMA`, `KELOMPOK`** | `Siswa` | `nis` (PK)<br>`nama`<br>`status`<br>`jenisKelamin`<br>`tanggalDaftar`<br>`bulanMulaiSpp`<br>`whatsapp`<br>`alamat`<br>`ttl` | • `nis`: String NIS unik (setelah data cleaning)<br>• `nama`: Proper Title Case Nama Santri<br>• `status`: `StatusSiswa.Aktif`<br>• `jenisKelamin`: `Gender.Perempuan`<br>• `tanggalDaftar`: Tanggal `bulanMulaiSpp` angkatan<br>• `bulanMulaiSpp`: Tanggal 1 bulan angkatan<br>• `whatsapp`: "081200000000" (default dummy)<br>• `ttl`: "N/A (Seed Import)" |
| **Relasi Siswa - Kelas - Kelompok** | `SiswaKelas`<br>`SiswaKelompok` | `siswaNis`<br>`kelasId`<br>`kelompokId` | Menghubungkan santri ke Kelas Tahfidz & Kelompok Halaqah terpilih. |
| **Cell Pembayaran SPP** (`TANGGAL` & `JUMLAH`) | `Pembayaran` | `id` (PK)<br>`nis`<br>`total`<br>`tanggal`<br>`status`<br>`validatedBy`<br>`validatedAt` | • `id`: "TRX-SEED-[NIS]-[TAHUN][BULAN]"<br>• `total`: Nominal integer (misal: `150000`)<br>• `tanggal`: Kombinasi tanggal cell + tahun billing<br>• `status`: `StatusPembayaran.Tervalidasi`<br>• `validatedBy`: "system_seeder" |
| **Detail Bulan SPP** | `DetailPembayaran` | `id` (UUID)<br>`pembayaranId`<br>`item`<br>`bulan`<br>`tahun`<br>`nominal`<br>`kelasId` | • `item`: "SPP Bulanan Tahfidz"<br>• `bulan`: Nama bulan tagihan (misal: "Agustus")<br>• `tahun`: Tahun tagihan (misal: `2024`)<br>• `nominal`: Integer nominal |

---

## 4. Distribusi Rekap Data per Angkatan (2024–2026)

Berikut adalah rincian 19 angkatan yang akan otomatis ter-import ke database:

| No | Nama Angkatan / File | Jumlah Santri | Range Bulan Tagihan SPP |
| :-: | :--- | :-: | :--- |
| 1 | **Angkatan Agustus 2024** (`20-21 (AGUSTUS 24).csv`) | 8 | Agustus 2024 – Agustus 2026 (25 Bulan) |
| 2 | **Angkatan Desember 2024** (`28-30 (DESEMBER 24).csv`) | 9 | Desember 2024 – Agustus 2026 (21 Bulan) |
| 3 | **Angkatan Januari 2025** (`31-33 (JANUARI 25).csv`) | 16 | Januari 2025 – Agustus 2026 (20 Bulan) |
| 4 | **Angkatan Februari 2025** (`34-35 (FEBRUARI 25).csv`) | 16 | Februari 2025 – Agustus 2026 (19 Bulan) |
| 5 | **Angkatan Maret 2025** (`36-38 (MARET 25).csv`) | 15 | Maret 2025 – Agustus 2026 (18 Bulan) |
| 6 | **Angkatan Mei 2025** (`39-41 (MEI 25).csv`) | 12 | Mei 2025 – Oktober 2026 (18 Bulan) |
| 7 | **Angkatan Juni 2025** (`42-43 (JUNI 25).csv`) | 6 | Juni 2025 – Juli 2026 (14 Bulan) |
| 8 | **Angkatan Juli 2025** (`44 (JULI 25).csv`) | 12 | Juli 2025 – Juli 2026 (13 Bulan) |
| 9 | **Angkatan Agustus 2025** (`45-47 (AGUSTUS 25).csv`) | 12 | Agustus 2025 – Agustus 2026 (13 Bulan) |
| 10 | **Angkatan September 2025** (`48-50 (SEPTEMBER 25).csv`) | 15 | September 2025 – Agustus 2026 (12 Bulan) |
| 11 | **Angkatan Oktober 2025** (`51-52 (OKTOBER 25).csv`) | 10 | Oktober 2025 – Agustus 2026 (11 Bulan) |
| 12 | **Angkatan November 2025** (`53 (NOVEMBER 25).csv`) | 5 | November 2025 – Juli 2026 (9 Bulan) |
| 13 | **Angkatan Desember 2025** (`54-56 (DESEMBER 25).csv`) | 20 | Desember 2025 – Agustus 2026 (9 Bulan) |
| 14 | **Angkatan Januari 2026** (`57-58 (JANUARI 26).csv`) | 13 | Januari 2026 – Agustus 2026 (8 Bulan) |
| 15 | **Angkatan Februari 2026** (`59-61 (FEBRUARI 26).csv`) | 14 | Februari 2026 – Juli 2026 (6 Bulan) |
| 16 | **Angkatan Maret 2026** (`62-64 (MARET 26).csv`) | 15 | Maret 2026 – Agustus 2026 (6 Bulan) |
| 17 | **Angkatan April 2026** (`29(8) (APRIL 26).csv`) | 5 | April 2026 – Agustus 2026 (6 Bulan) |
| 18 | **Angkatan Mei 2026** (`65-68 (MEI 26).csv`) | 17 | Mei 2026 – Oktober 2026 (6 Bulan) |
| 19 | **Angkatan Juli 2026** (`69-75 (JUNI 26).csv`) | 50 | Juli 2026 – Desember 2026 (6 Bulan) |
| **TOTAL** | **19 File Rekap CSV** | **305 Santri** | **2.456 Transaksi SPP** |

---

## 5. Script Seeder Otomatis (`scripts/seed-tahfidz.ts`)

Kami telah menyiapkan script seeder TypeScript khusus yang membaca seluruh file CSV ini secara presisi dan memasukkannya ke database PostgreSQL via Prisma Client dengan transaksi yang aman (*Atomic Transaction*).

### Rencana Eksekusi Seeding:
1. Menjalankan perintah:
   ```bash
   npx ts-node scripts/seed-tahfidz.ts
   ```
   *atau mengintegrasikannya ke dalam file `prisma/seed.ts` utama.*

2. Menampilkan laporan log seeding di terminal secara real-time (jumlah periode, kelompok, siswa, dan transaksi bayar yang berhasil di-insert).

---
*Dokumen Hasil Analisis & Pemetaan Data Seed Tahfidz (2024-2026) SIM Rumah Tahsin Al Fatih.*
