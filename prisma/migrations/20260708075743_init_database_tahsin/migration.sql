-- CreateEnum
CREATE TYPE "Role" AS ENUM ('admin', 'bendahara');

-- CreateEnum
CREATE TYPE "StatusSiswa" AS ENUM ('Aktif', 'Cuti', 'Keluar');

-- CreateEnum
CREATE TYPE "StatusPembayaran" AS ENUM ('Menunggu', 'Tervalidasi', 'Ditolak');

-- CreateEnum
CREATE TYPE "StatusPendaftar" AS ENUM ('Menunggu Pembayaran', 'Menunggu Verifikasi', 'Disetujui', 'Ditolak', 'Revisi Diperlukan', 'Siswa Aktif');

-- CreateEnum
CREATE TYPE "DeleteMode" AS ENUM ('otomatis', 'manual');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('Laki-laki', 'Perempuan');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "username" TEXT,
    "must_change_password" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "periode_pendaftaran" (
    "id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "periode_pendaftaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kelas" (
    "id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "deskripsi" TEXT,
    "biaya" INTEGER NOT NULL DEFAULT 150000,
    "kapasitas" INTEGER NOT NULL DEFAULT 30,
    "jadwal" JSONB NOT NULL DEFAULT '[]',
    "banner_url" TEXT,
    "instruksi" TEXT,
    "rekening_info" TEXT,
    "form_schema" JSONB NOT NULL DEFAULT '[]',
    "gambar_urls" JSONB NOT NULL DEFAULT '[]',
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "periode_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kelas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kelompok" (
    "id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT,
    "jadwal" JSONB NOT NULL DEFAULT '[]',
    "kapasitas" INTEGER NOT NULL DEFAULT 30,
    "prefix_nis" TEXT,
    "last_seq" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kelompok_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "siswa" (
    "nis" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "status" "StatusSiswa" NOT NULL DEFAULT 'Aktif',
    "tanggal_daftar" DATE NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "jenis_kelamin" "Gender" NOT NULL,
    "ttl" TEXT NOT NULL,
    "alamat" TEXT NOT NULL,
    "nama_ayah" TEXT,
    "hp_ayah" TEXT,
    "nama_ibu" TEXT,
    "hp_ibu" TEXT,
    "form_data" JSONB NOT NULL DEFAULT '{}',
    "periode_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "siswa_pkey" PRIMARY KEY ("nis")
);

-- CreateTable
CREATE TABLE "siswa_kelas" (
    "siswa_nis" TEXT NOT NULL,
    "kelas_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "siswa_kelas_pkey" PRIMARY KEY ("siswa_nis","kelas_id")
);

-- CreateTable
CREATE TABLE "siswa_kelompok" (
    "siswa_nis" TEXT NOT NULL,
    "kelompok_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "siswa_kelompok_pkey" PRIMARY KEY ("siswa_nis","kelompok_id")
);

-- CreateTable
CREATE TABLE "pendaftar_dinamis" (
    "id" TEXT NOT NULL,
    "kelas_id" UUID NOT NULL,
    "biaya" INTEGER NOT NULL,
    "form_data" JSONB NOT NULL DEFAULT '{}',
    "bukti_path" TEXT,
    "status" "StatusPendaftar" NOT NULL DEFAULT 'Menunggu Pembayaran',
    "delete_mode" "DeleteMode" NOT NULL DEFAULT 'otomatis',
    "auto_delete_at" TIMESTAMPTZ,
    "periode_id" UUID,
    "akun_generated" BOOLEAN NOT NULL DEFAULT false,
    "siswa_nis" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_at" TIMESTAMPTZ,
    "approved_at" TIMESTAMPTZ,
    "rejected_at" TIMESTAMPTZ,
    "revisi_at" TIMESTAMPTZ,
    "akun_at" TIMESTAMPTZ,
    "approved_by" TEXT,
    "rejected_by" TEXT,
    "alasan_tolak" TEXT,
    "revisi_catatan" TEXT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pendaftar_dinamis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pembayaran" (
    "id" TEXT NOT NULL,
    "nis" TEXT NOT NULL,
    "total" INTEGER NOT NULL,
    "keterangan" TEXT,
    "tanggal" TIMESTAMPTZ NOT NULL,
    "bukti_path" TEXT,
    "pengirim" TEXT,
    "catatan" TEXT,
    "status" "StatusPembayaran" NOT NULL DEFAULT 'Menunggu',
    "validated_by" TEXT,
    "validated_at" TIMESTAMPTZ,
    "rejected_by" TEXT,
    "rejected_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pembayaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "detail_pembayaran" (
    "id" UUID NOT NULL,
    "pembayaran_id" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "bulan" TEXT NOT NULL,
    "tahun" INTEGER NOT NULL,
    "nominal" INTEGER NOT NULL,

    CONSTRAINT "detail_pembayaran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "pembayaran_id" TEXT,
    "nis" TEXT,
    "performed_by_name" TEXT NOT NULL,
    "performed_by_email" TEXT NOT NULL,
    "catatan" TEXT,
    "corrected" BOOLEAN NOT NULL DEFAULT false,
    "corrected_by" TEXT,
    "correction_reason" TEXT,
    "corrected_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_files" (
    "id" UUID NOT NULL,
    "storage_path" TEXT NOT NULL,
    "original_filename" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploader_email" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "via_portal" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings_rekening" (
    "id" UUID NOT NULL,
    "bank" TEXT NOT NULL,
    "no_rekening" TEXT NOT NULL,
    "atas_nama" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "settings_rekening_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings_whatsapp" (
    "id" TEXT NOT NULL DEFAULT 'whatsapp_config',
    "admin_phone" TEXT NOT NULL,
    "template_siswa_kontak" TEXT NOT NULL,
    "template_rejection" TEXT NOT NULL,
    "template_invoice" TEXT NOT NULL,
    "template_confirm" TEXT NOT NULL,
    "template_reminder_simple" TEXT NOT NULL,
    "template_reminder_table" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "settings_whatsapp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pendaftaran_legacy" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "umur" INTEGER,
    "kelas" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "nama_ortu" TEXT,
    "alamat" TEXT,
    "catatan" TEXT,
    "status" TEXT NOT NULL,
    "tanggal" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_at" TIMESTAMPTZ,
    "rejected_at" TIMESTAMPTZ,

    CONSTRAINT "pendaftaran_legacy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "kelas_slug_key" ON "kelas"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "detail_pembayaran_pembayaran_id_bulan_tahun_key" ON "detail_pembayaran"("pembayaran_id", "bulan", "tahun");

-- CreateIndex
CREATE UNIQUE INDEX "media_files_storage_path_key" ON "media_files"("storage_path");

-- AddForeignKey
ALTER TABLE "kelas" ADD CONSTRAINT "kelas_periode_id_fkey" FOREIGN KEY ("periode_id") REFERENCES "periode_pendaftaran"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelompok" ADD CONSTRAINT "kelompok_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "siswa" ADD CONSTRAINT "siswa_periode_id_fkey" FOREIGN KEY ("periode_id") REFERENCES "periode_pendaftaran"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "siswa_kelas" ADD CONSTRAINT "siswa_kelas_siswa_nis_fkey" FOREIGN KEY ("siswa_nis") REFERENCES "siswa"("nis") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "siswa_kelas" ADD CONSTRAINT "siswa_kelas_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "siswa_kelompok" ADD CONSTRAINT "siswa_kelompok_siswa_nis_fkey" FOREIGN KEY ("siswa_nis") REFERENCES "siswa"("nis") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "siswa_kelompok" ADD CONSTRAINT "siswa_kelompok_kelompok_id_fkey" FOREIGN KEY ("kelompok_id") REFERENCES "kelompok"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pendaftar_dinamis" ADD CONSTRAINT "pendaftar_dinamis_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pendaftar_dinamis" ADD CONSTRAINT "pendaftar_dinamis_periode_id_fkey" FOREIGN KEY ("periode_id") REFERENCES "periode_pendaftaran"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pendaftar_dinamis" ADD CONSTRAINT "pendaftar_dinamis_siswa_nis_fkey" FOREIGN KEY ("siswa_nis") REFERENCES "siswa"("nis") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pembayaran" ADD CONSTRAINT "pembayaran_nis_fkey" FOREIGN KEY ("nis") REFERENCES "siswa"("nis") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detail_pembayaran" ADD CONSTRAINT "detail_pembayaran_pembayaran_id_fkey" FOREIGN KEY ("pembayaran_id") REFERENCES "pembayaran"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_pembayaran_id_fkey" FOREIGN KEY ("pembayaran_id") REFERENCES "pembayaran"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_nis_fkey" FOREIGN KEY ("nis") REFERENCES "siswa"("nis") ON DELETE SET NULL ON UPDATE CASCADE;
