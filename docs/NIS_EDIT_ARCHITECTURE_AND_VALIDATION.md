# 🏛️ Analisis Profesional & Arsitektur Fitur Edit NIS Siswa

Dokumen ini berisi analisis mendalam, kajian teknis integritas data, serta panduan implementasi untuk memberikan **akses pengeditan NIS (Nomor Induk Siswa)** secara aman, tervalidasi, dan presisi pada sistem SIM Rumah Tahsin Al Fatih.

---

## 1. Analisis Kebutuhan Bisnis & Problematika Lapangan

### 🧐 Mengapa NIS Harus Bisa Diedit oleh Administrator?
Dalam operasional lembaga pendidikan/tahsin:
1. **Data Hasil Import / Temporary NIS**: Data awal santri sering kali di-import tanpa NIS resmi (misal menggunakan temporary code `SEED-T31-901` atau `TEMP-001`). Setelah pengurus lembaga menerbitkan NIS resmi, administrator harus dapat mengupdate data tersebut.
2. **Koreksi Kesalahan Input (Human Error)**: Petugas pendaftaran mungkin salah mengetik 1 atau 2 digit nomor NIS saat proses registrasi manual.
3. **Perubahan Format Penomoran Lembaga**: Lembaga sewaktu-waktu dapat memperbarui standar format NIS (misal dari `RT-2024-001` menjadi `RT-A1-2024001`).

> **Kesimpulan**: Memberikan fitur **Edit NIS** adalah kebutuhan vital dan wajib (*mandatory requirement*) agar sistem tetap fleksibel dan tidak kaku di lapangan.

---

## 2. Analisis Dampak Teknis & Risiko Integritas Basis Data

Dalam skema `prisma/schema.prisma`, kolom `Siswa.nis` berkedudukan sebagai **Primary Key (`@id`)**.

### ⚠️ Risiko Jika Edit NIS Tidak Ditangani dengan Benar:

```
[ Siswa ] (Primary Key: nis)
    │
    ├──► [ SiswaKelas ]            (FK: siswa_nis)
    ├──► [ SiswaKelompok ]         (FK: siswa_nis)
    ├──► [ RiwayatSiswaKelas ]     (FK: siswa_nis)
    ├──► [ Pembayaran ]            (FK: nis)  ──► [ DetailPembayaran ]
    ├──► [ PendaftarDinamis ]      (FK: siswa_nis)
    └──► [ AuditLog ]              (FK: nis)
```

Jika NIS milik seorang santri diubah dari `NIS_LAMA` menjadi `NIS_BARU` tanpa mekanisme kaskade (*cascade*) atau transaksi atomik:
1. **Foreign Key Constraint Violation**: PostgreSQL akan menolak query `UPDATE` karena tabel `pembayaran`, `siswa_kelas`, dll., masih merujuk ke `NIS_LAMA`.
2. **Data Yatim / Yatim Piatu (Orphaned Records)**: Jika relasi tidak terkunci, rekam jejak pembayaran SPP dan riwayat kelas santri bisa terputus dari profil santri tersebut.
3. **Konflik Duplikasi (Duplicate NIS)**: Jika `NIS_BARU` yang diinput sudah digunakan oleh santri lain, database akan *crash* karena melanggar aturan keunikan Primary Key.

---

## 3. Strategi & Solusi Arsitektur Terbaik (Recommended Architecture)

Untuk menyelesaikan problematika di atas, solusi terbaik terdiri dari **3 Pilar Utama**:

### 🛡️ Pilar 1: Validasi Keunikan Real-time (Backend & UI Validation)
- **Cek Eksistensi**: Sebelum update dilakukan, backend mengecek apakah `NIS_BARU` sudah digunakan oleh siswa lain:
  ```typescript
  if (newNis !== currentNis) {
    const existing = await prisma.siswa.findUnique({ where: { nis: newNis } })
    if (existing) throw new Error("NIS ini sudah digunakan oleh siswa lain.")
  }
  ```
- **Validasi Format**: Memastikan NIS tidak kosong, tidak berisi spasi berlebih, dan memenuhi karakter yang diizinkan (`/^[A-Za-z0-9\-_]+$/`).

### 🔄 Pilar 2: Cascading Update di Skema PostgreSQL (`onUpdate: Cascade`)
Menambahkan arahan `onUpdate: Cascade` pada seluruh relasi foreign key di `prisma/schema.prisma`. Dengan demikian, ketika Primary Key `Siswa.nis` diubah di tabel `siswa`, PostgreSQL **secara otomatis dan instan** memperbarui seluruh baris foreign key terkait di tabel `pembayaran`, `siswa_kelas`, `siswa_kelompok`, `riwayat_siswa_kelas`, `pendaftar_dinamis`, dan `audit_logs` dalam 1 operasi atomik!

### 📝 Pilar 3: Audit Trail Pencatatan Perubahan
Setiap kali NIS diubah, sistem membuat catatan otomatis di tabel `AuditLog` dengan aksi `UPDATE_NIS`, mencatat NIS lama, NIS baru, serta email admin yang melakukan perubahan.

---

## 4. Panduan Implementasi Kode (Step-by-Step Implementation)

### Langkah 1: Update Skema Prisma (`prisma/schema.prisma`)

Tambahkan `onUpdate: Cascade` pada relasi entitas `Siswa`:

```prisma
model SiswaKelas {
  siswaNis   String   @map("siswa_nis")
  kelasId    String   @map("kelas_id") @db.Uuid
  assignedAt DateTime @default(now()) @map("assigned_at") @db.Timestamptz(6)
  kelas      Kelas    @relation(fields: [kelasId], references: [id], onDelete: Cascade)
  siswa      Siswa    @relation(fields: [siswaNis], references: [nis], onDelete: Cascade, onUpdate: Cascade)

  @@id([siswaNis, kelasId])
  @@map("siswa_kelas")
}

model SiswaKelompok {
  siswaNis   String   @map("siswa_nis")
  kelompokId String   @map("kelompok_id") @db.Uuid
  assignedAt DateTime @default(now()) @map("assigned_at") @db.Timestamptz(6)
  kelompok   Kelompok @relation(fields: [kelompokId], references: [id], onDelete: Cascade)
  siswa      Siswa    @relation(fields: [siswaNis], references: [nis], onDelete: Cascade, onUpdate: Cascade)

  @@id([siswaNis, kelompokId])
  @@map("siswa_kelompok")
}

model Pembayaran {
  id               String             @id
  nis              String
  // ...
  siswa            Siswa              @relation(fields: [nis], references: [nis], onDelete: Restrict, onUpdate: Cascade)

  @@map("pembayaran")
}

model RiwayatSiswaKelas {
  // ...
  siswa    Siswa     @relation(fields: [siswaNis], references: [nis], onDelete: Cascade, onUpdate: Cascade)

  @@map("riwayat_siswa_kelas")
}

model PendaftarDinamis {
  // ...
  siswa    Siswa?    @relation(fields: [siswaNis], references: [nis], onDelete: SetNull, onUpdate: Cascade)

  @@map("pendaftar_dinamis")
}

model AuditLog {
  // ...
  siswa    Siswa?    @relation(fields: [nis], references: [nis], onDelete: SetNull, onUpdate: Cascade)

  @@map("audit_logs")
}
```

---

### Langkah 2: Logika Update di Service Layer (`src/features/student/services/student.service.ts`)

Perbarui method `updateSiswa` agar mendukung perubahan NIS:

```typescript
static async updateSiswa(currentNis: string, data: {
  newNis?: string
  nama?: string
  status?: string
  // ... field lainnya
}, adminUser?: { name: string; email: string }) {
  const existing = await prisma.siswa.findUnique({
    where: { nis: currentNis }
  })
  if (!existing) {
    throw new Error("Siswa tidak ditemukan")
  }

  let targetNis = currentNis

  // 1. Cek jika NIS diubah
  if (data.newNis && data.newNis.trim() !== currentNis) {
    const cleanNewNis = data.newNis.trim()

    // Validasi Karakter NIS
    if (!/^[A-Za-z0-9\-_]+$/.test(cleanNewNis)) {
      throw new Error("Format NIS hanya boleh memuat huruf, angka, tanda hubung (-), dan underscore (_).")
    }

    // Validasi Keunikan NIS
    const nisConflict = await prisma.siswa.findUnique({
      where: { nis: cleanNewNis }
    })
    if (nisConflict) {
      throw new Error(`NIS '${cleanNewNis}' sudah digunakan oleh siswa lain (${nisConflict.nama}).`)
    }

    targetNis = cleanNewNis
  }

  // 2. Eksekusi Update dalam Transaksi Atomik
  return await prisma.$transaction(async (tx) => {
    // Jika NIS berubah, update NIS di tabel Siswa (PostgreSQL onUpdate: Cascade akan mengupdate seluruh FK)
    const updated = await tx.siswa.update({
      where: { nis: currentNis },
      data: {
        nis: targetNis,
        ...(data.nama !== undefined && { nama: data.nama }),
        ...(data.status !== undefined && { status: data.status as StatusSiswa }),
        // ... field lainnya
      }
    })

    // 3. Catat Audit Log jika NIS diubah
    if (targetNis !== currentNis && adminUser) {
      await tx.auditLog.create({
        data: {
          action: "UPDATE_NIS",
          nis: targetNis,
          performedByName: adminUser.name,
          performedByEmail: adminUser.email,
          catatan: `Mengubah NIS santri (${existing.nama}) dari '${currentNis}' menjadi '${targetNis}'`
        }
      })
    }

    return updated
  })
}
```

---

### Langkah 3: Desain UI/UX Modal Edit NIS di Frontend (`src/features/student/`)

Pada antarmuka modal edit siswa (`SiswaFormModal.tsx`):

```tsx
<div className="space-y-2">
  <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
    Nomor Induk Siswa (NIS)
  </label>
  <div className="relative">
    <input
      type="text"
      value={nisInput}
      onChange={(e) => setNisInput(e.target.value)}
      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 
                 bg-slate-50 dark:bg-slate-900 focus:ring-2 focus:ring-pink-500 
                 shadow-[inset_2px_2px_4px_#cbd5e1,inset_-2px_-2px_4px_#ffffff]"
      placeholder="Masukkan NIS Santri"
    />
  </div>
  <p className="text-xs text-slate-500">
    ⚠️ Perhatian: Mengubah NIS akan memperbarui seluruh riwayat pembayaran & kelas santri ini secara otomatis.
  </p>
</div>
```

---

## 5. Ringkasan Rekomendasi Akhir

| Parameter | Keputusan Arsitektur | Alasan / Benefit |
| :--- | :--- | :--- |
| **Akses Edit NIS** | **DIIZINKAN** ✅ | Memberikan fleksibilitas operasional bagi pengurus lembaga untuk memperbaiki data temporary/seed & human error. |
| **Validasi Keunikan** | **WAJIB (MANDATORY)** 🔒 | Mencegah duplikasi NIS yang dapat merusak integritas Primary Key. |
| **Integritas Relasi** | **`onUpdate: Cascade`** ⚡ | Menjamin riwayat SPP & kelas santri tetap terhubung 100% tanpa ada data yang terputus atau hilang. |
| **Pencatatan Audit** | **`AuditLog` Entry** 📜 | Menjamin transparansi dan akuntabilitas jika terjadi perubahan data NIS oleh admin. |

---
*Dokumen Analisis & Rekomendasi Arsitektur Edit NIS SIM Rumah Tahsin Al Fatih.*
