-- ==============================================================================
-- F-01: Nomor WhatsApp Admin Khusus per Kelas & Isolasi Nomor Bendahara SPP
-- Operasi Metadata-Only & Idempoten (100% Non-Destruktif untuk Produksi VPS)
-- ==============================================================================
ALTER TABLE "kelas" ADD COLUMN IF NOT EXISTS "nomor_admin" TEXT;
