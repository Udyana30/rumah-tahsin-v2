-- ==============================================================================
-- MIGRASI KOMPREHENSIF SINKRONISASI SKEMA DATABASE SIM RUMAH TAHSIN
-- ==============================================================================

-- 1. Update Enum Role & StatusSiswa
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'master_admin';
ALTER TYPE "StatusSiswa" ADD VALUE IF NOT EXISTS 'Lulus';

-- 2. Create Enum StatusStudiSiswa (if not exists)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'StatusStudiSiswa') THEN
        CREATE TYPE "StatusStudiSiswa" AS ENUM ('Aktif', 'Cuti', 'Lulus', 'Keluar');
    END IF;
END $$;

-- 3. Alter Table users
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_active" BOOLEAN NOT NULL DEFAULT true;

-- 4. Alter Table settings_whatsapp
ALTER TABLE "settings_whatsapp" ADD COLUMN IF NOT EXISTS "template_spp_rejection" TEXT;

-- 5. Alter Table settings_rekening
ALTER TABLE "settings_rekening" ADD COLUMN IF NOT EXISTS "type" TEXT DEFAULT 'bank',
ADD COLUMN IF NOT EXISTS "image_url" TEXT,
ADD COLUMN IF NOT EXISTS "color" TEXT DEFAULT 'default';

-- 6. Alter Table periode_pendaftaran
ALTER TABLE "periode_pendaftaran" ADD COLUMN IF NOT EXISTS "tanggal_mulai" DATE,
ADD COLUMN IF NOT EXISTS "tanggal_selesai" DATE,
ADD COLUMN IF NOT EXISTS "tanggal_temu_perdana" DATE,
ADD COLUMN IF NOT EXISTS "tanggal_kelas_perdana" DATE,
ADD COLUMN IF NOT EXISTS "bulan_mulai_spp" DATE;

-- 7. Alter Table kelas
ALTER TABLE "kelas" ADD COLUMN IF NOT EXISTS "biaya_berlaku_mulai" DATE;

-- 8. Alter Table kelompok
ALTER TABLE "kelompok" ADD COLUMN IF NOT EXISTS "periode_id" UUID;

-- 9. Alter Table siswa
ALTER TABLE "siswa" ADD COLUMN IF NOT EXISTS "bulan_mulai_spp" DATE;

-- 10. Alter Table pendaftar_dinamis (Form Pendaftaran, Nomor Pendaftaran & Marketing Meta Ads)
ALTER TABLE "pendaftar_dinamis" ADD COLUMN IF NOT EXISTS "nomor_pendaftaran" TEXT,
ADD COLUMN IF NOT EXISTS "utm_source" TEXT,
ADD COLUMN IF NOT EXISTS "utm_medium" TEXT,
ADD COLUMN IF NOT EXISTS "utm_campaign" TEXT,
ADD COLUMN IF NOT EXISTS "utm_content" TEXT,
ADD COLUMN IF NOT EXISTS "utm_term" TEXT,
ADD COLUMN IF NOT EXISTS "fbclid" TEXT;

-- 11. Create Table kelas_prerequisites (Prasarat Hierarki Kelas Lanjutan)
CREATE TABLE IF NOT EXISTS "kelas_prerequisites" (
    "parent_kelas_id" UUID NOT NULL,
    "child_kelas_id" UUID NOT NULL,
    CONSTRAINT "kelas_prerequisites_pkey" PRIMARY KEY ("parent_kelas_id", "child_kelas_id")
);

-- 12. Create Table push_subscriptions (Notifikasi Web Push)
CREATE TABLE IF NOT EXISTS "push_subscriptions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "user_role" "Role" NOT NULL,
    "endpoint" TEXT NOT NULL,
    "keys" JSONB NOT NULL,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- 13. Create Table system_settings
CREATE TABLE IF NOT EXISTS "system_settings" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("key")
);

-- 14. Create Table riwayat_siswa_kelas (Riwayat Histori Kelas Siswa)
CREATE TABLE IF NOT EXISTS "riwayat_siswa_kelas" (
    "id" UUID NOT NULL,
    "siswa_nis" TEXT NOT NULL,
    "kelas_id" UUID NOT NULL,
    "kelompok_id" UUID,
    "tanggal_mulai" DATE NOT NULL,
    "tanggal_selesai" DATE,
    "status_lulus" BOOLEAN NOT NULL DEFAULT false,
    "catatan" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "riwayat_siswa_kelas_pkey" PRIMARY KEY ("id")
);

-- 15. Create Table riwayat_studi_siswa (Riwayat Status Aktif/Cuti/Lulus/Keluar)
CREATE TABLE IF NOT EXISTS "riwayat_studi_siswa" (
    "id" UUID NOT NULL,
    "siswa_nis" TEXT NOT NULL,
    "status" "StatusStudiSiswa" NOT NULL,
    "tanggal_mulai" DATE NOT NULL,
    "tanggal_selesai" DATE,
    "alasan" TEXT,
    "approved_by" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "riwayat_studi_siswa_pkey" PRIMARY KEY ("id")
);

-- 16. Indeks Unik & Relasi Foreign Key
CREATE UNIQUE INDEX IF NOT EXISTS "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");

DO $$
BEGIN
    -- Foreign Key: kelas_prerequisites -> kelas (parent)
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'kelas_prerequisites_parent_kelas_id_fkey') THEN
        ALTER TABLE "kelas_prerequisites" ADD CONSTRAINT "kelas_prerequisites_parent_kelas_id_fkey" FOREIGN KEY ("parent_kelas_id") REFERENCES "kelas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- Foreign Key: kelas_prerequisites -> kelas (child)
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'kelas_prerequisites_child_kelas_id_fkey') THEN
        ALTER TABLE "kelas_prerequisites" ADD CONSTRAINT "kelas_prerequisites_child_kelas_id_fkey" FOREIGN KEY ("child_kelas_id") REFERENCES "kelas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- Foreign Key: kelompok -> periode_pendaftaran
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'kelompok_periode_id_fkey') THEN
        ALTER TABLE "kelompok" ADD CONSTRAINT "kelompok_periode_id_fkey" FOREIGN KEY ("periode_id") REFERENCES "periode_pendaftaran"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    -- Foreign Key: push_subscriptions -> users
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'push_subscriptions_user_id_fkey') THEN
        ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- Foreign Keys for riwayat_siswa_kelas
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'riwayat_siswa_kelas_siswa_nis_fkey') THEN
        ALTER TABLE "riwayat_siswa_kelas" ADD CONSTRAINT "riwayat_siswa_kelas_siswa_nis_fkey" FOREIGN KEY ("siswa_nis") REFERENCES "siswa"("nis") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'riwayat_siswa_kelas_kelas_id_fkey') THEN
        ALTER TABLE "riwayat_siswa_kelas" ADD CONSTRAINT "riwayat_siswa_kelas_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'riwayat_siswa_kelas_kelompok_id_fkey') THEN
        ALTER TABLE "riwayat_siswa_kelas" ADD CONSTRAINT "riwayat_siswa_kelas_kelompok_id_fkey" FOREIGN KEY ("kelompok_id") REFERENCES "kelompok"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    -- Foreign Keys for riwayat_studi_siswa
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'riwayat_studi_siswa_siswa_nis_fkey') THEN
        ALTER TABLE "riwayat_studi_siswa" ADD CONSTRAINT "riwayat_studi_siswa_siswa_nis_fkey" FOREIGN KEY ("siswa_nis") REFERENCES "siswa"("nis") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
