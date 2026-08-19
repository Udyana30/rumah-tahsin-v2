# 📘 Cetak Biru Arsitektur, Alur Data & Plan Tampilan SIM Rumah Tahsin Al Fatih

Dokumen ini menyajikan analisis komprehensif mengenai arsitektur sistem, alur bisnis (*business flow*), relasi entitas basis data (`schema.prisma`), serta **Rencana Tampilan Tabel & Antarmuka (UI/UX Plan)** untuk pengembangan SIM Rumah Tahsin Al Fatih.

---

## 1. Ringkasan Eksekutif & Visi Arsitektur

**SIM Rumah Tahsin Al Fatih** adalah sistem informasi manajemen terintegrasi untuk pengelolaan lembaga tahsin Al-Qur'an. Sistem ini menggabungkan manajemen administrasi akademik santri, pendaftaran dinamis berbasis wizard, portal mandiri wali murid, dan **sistem pengelolaan keuangan SPP berstandar audit tinggi**.

### Komponen Utama Teknologi (Tech Stack)
- **Framework & Core**: Next.js 16 (App Router, Server Components & API Controllers)
- **Database & ORM**: PostgreSQL 16 dengan **Prisma ORM 7.x** (`@prisma/adapter-pg`)
- **State & Caching**: `@tanstack/react-query` untuk Server State & Custom React Hooks murni untuk Client State
- **Desain UI**: Modern 3D Tactile / Neumorphism dengan aksen Glassmorphism (Skeuomorphic Inset/Outset Shadows)
- **Integrasi**: Cloudinary API (Media Storage), WhatsApp Redirection Engine, Server-Side PDF Receipt, Web Push Notification VAPID.

---

## 2. Analisis Struktur Database & Relasi Tabel (`schema.prisma`)

Seluruh sistem dibangun di atas **17 Model Entitas** yang saling berhubungan erat. Berikut adalah pemetaan menyeluruh dari skema basis data:

### 📊 Diagram Relasi Entitas (ERD Overview)

```mermaid
erDiagram
    User ||--o{ PushSubscription : "subscribes"
    PeriodePendaftaran ||--o{ Kelas : "memiliki"
    PeriodePendaftaran ||--o{ PendaftarDinamis : "memuat"
    PeriodePendaftaran ||--o{ Siswa : "terdaftar_di"
    
    Kelas ||--o{ Kelompok : "dibagi_menjadi"
    Kelas ||--o{ SiswaKelas : "diikuti"
    Kelas ||--o{ PendaftarDinamis : "dipilih"
    Kelas ||--o{ RiwayatSiswaKelas : "riwayat"
    Kelas ||--o{ KelasPrerequisite : "parent/child"

    Kelompok ||--o{ SiswaKelompok : "menampung"
    Kelompok ||--o{ RiwayatSiswaKelas : "penempatan"

    Siswa ||--o{ SiswaKelas : "memiliki_kelas"
    Siswa ||--o{ SiswaKelompok : "memiliki_kelompok"
    Siswa ||--o{ Pembayaran : "melakukan"
    Siswa ||--o{ PendaftarDinamis : "asal_registrasi"
    Siswa ||--o{ AuditLog : "dicatat"
    Siswa ||--o{ RiwayatSiswaKelas : "rekam_akademik"

    Pembayaran ||--|{ DetailPembayaran : "rincian_item"
    Pembayaran ||--o{ AuditLog : "audit_transaksi"

    User }|--|| Role : "enum"
    Siswa }|--|| StatusSiswa : "enum"
    Pembayaran }|--|| StatusPembayaran : "enum"
    PendaftarDinamis }|--|| StatusPendaftar : "enum"
```

---

### 🔑 Rincian Matriks Entitas & Relasi Data

| Nama Tabel (`@@map`) | Primary Key (PK) | Foreign Keys (FK) & Relasi Utama | Peran Business Domain |
| :--- | :--- | :--- | :--- |
| **`users`** | `id` (UUID) | - | Kredensial Administrator (`admin` / `bendahara`). |
| **`periode_pendaftaran`** | `id` (UUID) | 1:N ke `kelas`, `pendaftar_dinamis`, `siswa` | Mengatur gelombang pendaftaran, tahun ajaran aktif, dan patokan bulan awal SPP (`bulanMulaiSpp`). |
| **`kelas`** | `id` (UUID) | FK: `periode_id` | Master data kelas (Dewasa/Anak), memuat skema formulir kustom (`formSchema`), SPP bulanan (`biaya`), dan prasyarat tingkat. |
| **`kelas_prerequisites`** | `[parent_kelas_id, child_kelas_id]` | FK: `parentKelasId`, `childKelasId` (Cascade) | Menyimpan hirarki kelas berjenjang (misal: Tahsin 1 adalah prasyarat untuk Tahsin 2). |
| **`kelompok`** | `id` (UUID) | FK: `kelas_id` (Cascade) | Halaqah/kelompok belajar. Mengontrol auto-increment generator NIS via `prefixNis` & `lastSeq`. |
| **`siswa`** | `nis` (String Unique) | FK: `periode_id` | Data induk santri aktif. Menyimpan `bulanMulaiSpp` (patokan awal tunggakan) dan `formData` JSON. |
| **`siswa_kelas`** | `[siswa_nis, kelas_id]` | FK: `siswaNis`, `kelasId` (Cascade) | Junction Table N:M antara Siswa dan Kelas yang diikuti. |
| **`siswa_kelompok`** | `[siswa_nis, kelompok_id]` | FK: `siswaNis`, `kelompokId` (Cascade) | Junction Table N:M antara Siswa dan Kelompok Halaqah. |
| **`riwayat_siswa_kelas`** | `id` (UUID) | FK: `siswaNis`, `kelasId`, `kelompokId` | Rekam jejak kenaikan kelas, kelulusan, dan perpindahan kelompok santri dari waktu ke waktu. |
| **`pendaftar_dinamis`** | `id` (String) | FK: `kelas_id`, `periode_id`, `siswa_nis` | Data formulir pendaftaran calon santri dari web publik beserta bukti bayar pendaftaran. |
| **`pembayaran`** | `id` (String Kustom) | FK: `nis` | Log header transaksi SPP / Pendaftaran yang diunggah wali murid atau diinput manual. |
| **`detail_pembayaran`** | `id` (UUID) | FK: `pembayaran_id` (Cascade) | Break-down item bayar (bulan & tahun SPP). `UniqueConstraint([pembayaranId, bulan, tahun])` mencegah klaim ganda. |
| **`audit_logs`** | `id` (UUID) | FK: `pembayaran_id` (SetNull), `nis` (SetNull) | Jurnal Jejak Audit Finansial untuk mencatat verifikasi, penolakan, dan koreksi data keuangan. |
| **`media_files`** | `id` (UUID) | - | Manajer file bukti transfer dan gambar di Cloudinary (`storagePath`). |
| **`settings_rekening`** | `id` (UUID) | - | Daftar rekening resmi lembaga & QRIS untuk pembayaran. |
| **`settings_whatsapp`** | `id` (`whatsapp_config`) | - | Template pesan otomatis WhatsApp untuk kwitansi, invoice, & reminder SPP. |
| **`push_subscriptions`** | `id` (UUID) | FK: `user_id` (Cascade) | Registrasi VAPID Push Notification per perangkat user. |

---

## 3. Analisis End-to-End Business Flow & Data Life Cycle

```
[ WALI MURID / PUBLIC ]                        [ ADMIN / PANITIA ]                        [ BENDAHARA ]
        |                                              |                                       |
        |--- 1. Isi Form Pendaftaran Dinamis --------->|                                       |
        |    (Upload Bukti Bayar Pendaftaran)          |                                       |
        |                                              |--- 2. Verifikasi Form & Bukti -------->|
        |                                              |    (Approve Pendaftaran)              |
        |                                              |              |                        |
        |<-- 3. Terbit NIS & Akun Siswa Aktif ---------|              v                        |
        |                                                 Generasi Data Siswa                  |
        |                                                 (Penempatan Kelas & Kelompok)        |
        |                                                             |                        |
        |--- 4. Bayar SPP Bulanan (Portal Wali) ---------------------------------------------->|
        |    (Pilih Bulan & Upload Bukti SPP)                                                  |--- 5. Verifikasi SPP
        |                                                                                      |    (Update Status & Audit Log)
        |<-- 6. Terbit Kuitansi PDF & WA Confirm ----------------------------------------------|
```

### 🔁 Detil 5 Alur Bisnis Utama Sistem:

1. **Alur Pendaftaran & Registrasi Dinamis**:
   - Calon santri memilih Kelas di rute `/daftar/[slug]`. Form memuat field dinamis yang dikonstruksi dari JSON `Kelas.formSchema`.
   - Data tersimpan di `PendaftarDinamis` dengan status `Menunggu_Pembayaran` / `Menunggu_Verifikasi`.
   - Admin melakukan persetujuan (*Approve*): Sistem secara otomatis men-generate data `Siswa` baru, menghasilkan NIS unik berbasis `Kelompok.prefixNis` + `lastSeq`, menghubungkan ke `SiswaKelas` & `SiswaKelompok`, serta mengatur `akunGenerated = true`.

2. **Alur Manajemen Akademik & Hirarki Kelas**:
   - Setiap siswa dapat dipindahkan atau ditambahkan ke kelompok halaqah.
   - Pendaftaran kelas tingkat lanjut mengecek `KelasPrerequisite` untuk memastikan santri telah lulus dari kelas prasyarat.
   - Semua mutasi kelas dicatat secara otomatis ke dalam `RiwayatSiswaKelas`.

3. **Alur Pengelolaan Keuangan & SPP Bulanan**:
   - `Siswa.bulanMulaiSpp` dan `PeriodePendaftaran.bulanMulaiSpp` menjadi acuan perhitungan kewajiban SPP.
   - Tagihan dihitung secara dinamis: Bulan Berjalan dikurangi Bulan Pembayaran Terverifikasi pada `DetailPembayaran` (`status = Tervalidasi`).
   - Bendahara menerima setoran SPP -> Memvalidasi `Pembayaran` -> Sistem mencatat `DetailPembayaran` untuk setiap bulan yang dilunasi -> Otomatis mencatat ke `AuditLog`.

4. **Alur Portal Wali Murid (Self-Service Portal)**:
   - Wali murid mengakses `/portal` dengan memasukkan NIS / Nomor WhatsApp.
   - Menampilkan status SPP (Lunas / Tunggakan), riwayat pembayaran, serta form upload bukti SPP baru.
   - Mengunduh Kuitansi Pembayaran resmi format Server-Side PDF.

5. **Alur Notifikasi & Audit System**:
   - Setiap perubahan status keuangan memicu pembuatan draft URL WhatsApp Web via `SettingsWhatsApp` template.
   - Push Notification dikirimkan ke perangkat Admin/Bendahara yang terdaftar di `PushSubscription` ketika ada pendaftaran atau bayar SPP baru.

---

## 4. Plan UI/UX Tampilan Tabel & Interface Flow untuk Setiap Modul

Sesuai panduan desain **3D Tactile / Modern Skeuomorphism**, seluruh tampilan tabel menggunakan bayangan timbul (*Outset Shadow*), header bertekstur, inset filterwell, dan tombol fisik nyata.

---

### 📱 1. Tabel Verifikasi Pendaftar Dinamis (`/dashboard/pendaftar`)

Tabel ini digunakan Panitia Pendaftaran untuk menyetujui, menolak, atau meminta revisi pendaftaran calon santri baru.

```
+---------------------------------------------------------------------------------------------------------+
| [INSET SEARCH: Cari Nama / No WA...]  [FILTER: Status v]  [FILTER: Kelas v]  [BTN: + Tambah Manual]   |
+---------------------------------------------------------------------------------------------------------+
| TANGGAL    | NAMA CALON SANTRI | KELAS PILIHAN  | BIAYA     | BUKTI BAYAR   | STATUS           | AKSI   |
+------------+-------------------+----------------+-----------+---------------+------------------+--------+
| 02/08/2026 | Ahmad Fauzi       | Tahsin Dewasa  | Rp150.000 | [📷 Lihat]    | 🟡 Menunggu Verif | [👁️][✅][❌]|
| 01/08/2026 | Siti Nurhaliza    | Tahsin Anak A  | Rp150.000 | [📷 Lihat]    | 🔴 Revisi        | [👁️][🔄]  |
+---------------------------------------------------------------------------------------------------------+
| Showing 1-2 of 48 pendaftar                                         [< Prev] [1] [2] [3] [Next >]      |
+---------------------------------------------------------------------------------------------------------+
```

#### 🛠️ Spesifikasi Detail Komponen & Flow:
- **Header Action Bar**:
  - `Search Input`: Inset Neumorphic Input (`shadow-[inset_4px_4px_8px_#cfd4df]`) mencari instant nama/WA.
  - `Filter Dropdown`: Filter berdasarkan `StatusPendaftar` (`Menunggu_Verifikasi`, `Disetujui`, `Ditolak`, `Revisi_Diperlukan`) & Filter `Kelas`.
- **Kolom Tabel**:
  1. `Tanggal & ID`: Tanggal submit (`submittedAt`).
  2. `Nama & Kontak`: Nama calon siswa dan tombol quick-link WA (`https://wa.me/...`).
  3. `Kelas & Biaya`: Nama Kelas terpilih & besaran biaya nominal (`Rp`).
  4. `Bukti Transfer`: Preview thumbnail skeuomorphic. Klik membuka **Lightbox Modal** untuk memperbesar bukti bayar.
  5. `Status Badge`: Badge 3D bervolume (Kuning: Menunggu, Hijau: Disetujui, Merah: Ditolak, Oranye: Revisi).
  6. `Aksi (Buttons)`:
     - `[👁️ Detail]`: Drawer/Modal untuk melihat jawaban `formData` JSON dinamis santri.
     - `[✅ Setujui (Approve)]`: Membuka modal konfirmasi penempatan **Kelompok Halaqah** & otomatis membuat **NIS**.
     - `[❌ Tolak / Revisi]`: Modal dengan field alasan penolakan/catatan revisi yang otomatis mengisi template WA.

---

### 🎓 2. Tabel Data Induk Siswa (`/dashboard/siswa`)

Tabel master data santri aktif untuk administrasi akademik dan pemantauan status kelulusan.

```
+---------------------------------------------------------------------------------------------------------+
| [INSET SEARCH: Cari NIS / Nama...]  [FILTER: Status Siswa v] [FILTER: Kelompok v] [BTN: 📥 Export Excel]|
+---------------------------------------------------------------------------------------------------------+
| NIS       | NAMA SANTRI      | JK  | KELAS & KELOMPOK     | TGL DAFTAR | STATUS   | KEUANGAN | AKSI     |
+-----------+------------------+-----+----------------------+------------+----------+----------+----------+
| RT-A1-001 | Abdullah Pratama | L   | Dewasa (Kelompok A1) | 12/01/2026 | 🟢 Aktif | 🟢 Lunas | [👁️][✏️][📜]|
| RT-B2-004 | Fatimah Az-Zahra | P   | Anak (Kelompok B2)   | 15/01/2026 | 🟢 Aktif | 🔴 2 Bln | [👁️][✏️][📜]|
+---------------------------------------------------------------------------------------------------------+
```

#### 🛠️ Spesifikasi Detail Komponen & Flow:
- **Fitur Khusus**:
  - `Indikator Tunggakan SPP`: Tampilan badge ringkas status keuangan santri (🟢 Lunas / 🔴 N Bulan Nunggak) yang dihitung secara real-time dari data `Pembayaran`.
- **Aksi Tabel**:
  - `[👁️ Detail Siswa]`: Membuka Halaman/Drawer Profil Siswa (Rincian Biodata, Data Ortu, Riwayat Kelas, & History Pembayaran SPP).
  - `[✏️ Edit Profile]`: Modal edit nama, WA, status siswa (`Aktif`, `Cuti`, `Keluar`, `Lulus`), dan penyesuaian `bulanMulaiSpp`.
  - `[📜 Riwayat Akademik]`: Modal timeline pergerakan `RiwayatSiswaKelas` (Tanggal masuk, tanggal lulus, dan kelompok).

---

### 💳 3. Tabel Verifikasi & Log Pembayaran SPP (`/dashboard/pembayaran`)

Tabel kerja utama Bendahara untuk mengecek transfer masuk, memvalidasi klaim SPP multi-bulan, dan menerbitkan kuitansi.

```
+---------------------------------------------------------------------------------------------------------+
| [INSET SEARCH: Cari NIS / Kuitansi] [FILTER: Status Bayar v] [FILTER: Bulan/Tahun v] [BTN: + Input Manual]|
+---------------------------------------------------------------------------------------------------------+
| ID TRANS  | NIS & NAMA SANTRI | TOTAL     | PERIODE SPP DIBAYAR | TANGGAL    | STATUS    | VERIFIKATOR| AKSI|
+-----------+-------------------+-----------+---------------------+------------+-----------+------------+-----+
| TRX-8821  | RT-A1-001         | Rp300.000 | Jul 2026, Aug 2026  | 02/08/2026 | 🟢 Valid  | Bendahara1 |[📄][👁️]|
| TRX-8825  | RT-B2-004         | Rp150.000 | Aug 2026            | 02/08/2026 | 🟡 Menunggu| -          |[✅][❌]|
+---------------------------------------------------------------------------------------------------------+
```

#### 🛠️ Spesifikasi Detail Komponen & Flow:
- **Logika Validasi Bendahara**:
  - Ketika Bendahara mengklik `[✅ Validasi]`:
    1. Status `Pembayaran` berubah menjadi `Tervalidasi`, mencatat `validatedBy` dan `validatedAt`.
    2. Menuliskan record ke `DetailPembayaran` sesuai rincian bulan yang dipilih.
    3. Otomatis membuat record **`AuditLog`** dengan tindakan `UPDATE_STATUS_VAL`.
    4. Menyediakan tombol cepat kirim Kuitansi PDF via WhatsApp ke wali murid.
  - Ketika Bendahara mengklik `[❌ Tolak]`:
    1. Membuka modal input alasan penolakan.
    2. Status berubah menjadi `Ditolak`, mencatat `rejectedBy` & `rejectedAt`.
    3. Mengirimkan notifikasi WA penolakan ke wali murid agar dapat melakukan re-upload bukti transfer yang benar.

---

### 🏫 4. Tabel Kelola Kelas & Prasyarat (`/dashboard/kelas`)

Mengatur struktur kelas, harga SPP, skema form dinamis, dan hirarki prasyarat (*Prerequisites*).

```
+---------------------------------------------------------------------------------------------------------+
| [TAB: Daftar Kelas]   [TAB: Form Builder Dynamic Schema]   [BTN: + Buat Kelas Baru]                    |
+---------------------------------------------------------------------------------------------------------+
| NAMA KELAS    | BIAYA SPP | KAPASITAS | PRASYARAT TINGKAT | JADWAL DEFAULT  | KELOMPOK | STATUS | AKSI    |
+---------------+-----------+-----------+-------------------+-----------------+----------+--------+---------+
| Tahsin Dewasa | Rp150.000 | 30 Orang  | - (Kelas Dasar)   | Sabtu & Minggu  | 3 Group  | 🟢 Aktif|[✏️][🧩][🗑️]|
| Tahsin Lanjut | Rp175.000 | 20 Orang  | Tahsin Dewasa     | Selasa & Kamis  | 2 Group  | 🟢 Aktif|[✏️][🧩][🗑️]|
+---------------------------------------------------------------------------------------------------------+
```

#### 🛠️ Spesifikasi Detail Komponen & Flow:
- **Aksi Kunci**:
  - `[🧩 Form Builder Schema]`: Editor visual drag-and-drop / JSON schema builder untuk menentukan pertanyaan tambahan pada pendaftaran kelas tersebut (misal: "Pernah belajar tajwid di mana?").
  - `[🔗 Kelola Prasyarat]`: Modal untuk memilih kelas mana yang wajib diluluskan sebelum santri dapat mengambil kelas ini (`parentPrerequisites`).

---

### 👥 5. Tabel Kelompok Belajar / Halaqah (`/dashboard/kelompok`)

Manajemen pecahan kelompok dari kelas utama, penentuan ustadz/ustadzah pengampu, dan pengaturan penomoran NIS.

```
+---------------------------------------------------------------------------------------------------------+
| [FILTER: Pilih Kelas Utama v]                                      [BTN: + Tambah Kelompok Halaqah]      |
+---------------------------------------------------------------------------------------------------------+
| NAMA KELOMPOK | KELAS INDUK   | PREFIX NIS | LAST SEQ | KAPASITAS | TERISI | JADWAL BELAJAR    | AKSI    |
+---------------+---------------+------------+----------+-----------+--------+-------------------+---------+
| Kelompok A1   | Tahsin Dewasa | RT-A1      | 15       | 15 Orang  | 14     | Sabtu (08:00 WIB) | [👁️][✏️][🗑️]|
| Kelompok A2   | Tahsin Dewasa | RT-A2      | 8        | 15 Orang  | 8      | Minggu (10:00 WIB)| [👁️][✏️][🗑️]|
+---------------------------------------------------------------------------------------------------------+
```

#### 🛠️ Spesifikasi Detail Komponen & Flow:
- **Generator NIS Automatic Sequence**:
  - Setiap kali siswa baru disetujui masuk ke Kelompok A1, NIS otomatis digenerate dengan kombinasi: `${prefixNis}-${String(lastSeq).padStart(3, '0')}`.
  - Nilai `lastSeq` di tabel `Kelompok` otomatis bertambah 1 (`increment`).

---

### 📈 6. Tabel Laporan Keuangan & Audit Log (`/dashboard/laporan`)

Modul transparansi finansial untuk memantau arus kas SPP, target bulanan, dan jejak audit aktivitas bendahara.

```
+---------------------------------------------------------------------------------------------------------+
| [CARD 3D: Total Pemasukan SPP]  [CARD 3D: Tunggakan SPP]  [CARD 3D: Target Keuangan Periode]           |
+---------------------------------------------------------------------------------------------------------+
| [TAB: Arus Kas & Rekap SPP]   [TAB: Financial Audit Trail (Audit Log)]                                  |
+---------------------------------------------------------------------------------------------------------+
| WAKTU AUDIT| PELAKU (USER)  | TINDAKAN            | ID TRANSAKSI | KET / CATATAN     | STATUS KOREKSI   |
+------------+----------------+---------------------+--------------+-------------------+------------------+
| 02/08 14:10| bendahara@t... | UPDATE_STATUS_VAL   | TRX-8821     | Validasi SPP Jul  | 🟢 Asli          |
| 02/08 15:30| admin@tahsin...| REJECT_PEMBAYARAN   | TRX-8819     | Bukti blur        | 🔴 Dikoreksi     |
+---------------------------------------------------------------------------------------------------------+
```

#### 🛠️ Spesifikasi Detail Komponen & Flow:
- **Jurnal Audit Anti-Manipulasi**:
  - Memuat seluruh log dari tabel `AuditLog`.
  - Jika terjadi kesalahan input verifikasi, administrator dapat melakukan *Koreksi Audit* yang akan mencatat `correctedBy`, `correctionReason`, dan `correctedAt` tanpa menghapus log asli (Immutable Audit Pattern).

---

### ⚙️ 7. Panel Pengaturan Rekening & WhatsApp Engine (`/dashboard/settings`)

Mengatur channel pembayaran resmi yayasan dan template notifikasi otomatis.

```
+---------------------------------------------------------------------------------------------------------+
| [TAB: Pengaturan Rekening Bank & QRIS]              [TAB: Template WhatsApp Notification]               |
+---------------------------------------------------------------------------------------------------------+
| NAMA BANK / E-WALLET  | NO REKENING / NO HP | ATAS NAMA        | BADGE BADGE | STATUS   | AKSI           |
+-----------------------+---------------------+------------------+-------------+----------+----------------+
| Bank Syariah Indonesia| 7123-4567-89        | Rumah Tahsin     | Primary Bank| 🟢 Aktif | [✏️ Edit] [🗑️]  |
| QRIS Rumah Tahsin     | qris_tahsin.png     | Rumah Tahsin Al Fatih | QRIS Code   | 🟢 Aktif | [✏️ Edit] [🗑️]  |
+---------------------------------------------------------------------------------------------------------+
```

---

## 5. Matriks Integrasi Data & Aturan Validasi Sistem

Untuk menjamin integritas data dan keamanan transaksi finansial, sistem menerapkan aturan berikut:

1. **Mencegah Double-Claim SPP**:
   - Skema database memiliki `@@unique([pembayaranId, bulan, tahun])` pada entitas `DetailPembayaran`.
   - Backend service `pembayaran.service.ts` memverifikasi bahwa bulan SPP yang diklaim belum pernah berstatus `Tervalidasi` untuk NIS santri tersebut.

2. **Aturan Perhitungan Kewajiban SPP Santri Baru**:
   - Santri yang mendaftar di pertengahan periode pendaftaran hanya diwajibkan membayar SPP sejak bulan mereka terdaftar (`Siswa.bulanMulaiSpp` atau `PeriodePendaftaran.bulanMulaiSpp`), sehingga indikator tunggakan tidak membengkak secara tidak adil.

3. **Status Transisi Pendaftar Dinamis**:
   - `Menunggu_Pembayaran` -> `Menunggu_Verifikasi` -> `Disetujui` -> `Siswa_Aktif`.
   - Pembatalan atau auto-deletion (`deleteMode = otomatis`) membersihkan pendaftar yang tidak melengkapi pembayaran dalam batas waktu `autoDeleteAt`.

---

## 6. Panduan Implementasi & Rekomendasi Langkah Selanjutnya

1. **Gunakan Modular Feature Structure**:
   - Pertahankan pemisahan code di bawah `src/features/[fitur]/` (misal: `siswa/`, `pembayaran/`, `pendaftaran/`).
2. **Standardisasi Skeuomorphic UI Components**:
   - Manfaatkan utility classes shadow outset/inset Neumorphic yang telah ditetapkan pada `AGENTS.md` agar konsistensi visual 3D Tactile tetap terjaga di mode Light maupun Dark.
3. **Data Fetching via Custom Hooks**:
   - Bungkus seluruh query ke `@tanstack/react-query` di folder `src/features/[fitur]/hooks/` untuk menjaga komponen UI tetap bersih dan deklaratif.

---
*Dokumen Analisis & Plan Arsitektur ini disusun sebagai panduan resmi pengembangan SIM Rumah Tahsin Al Fatih.*
