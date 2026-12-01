import type { PublicKelas, PublicPendaftar } from "../types"
import type { UtmParams } from "@/hooks/useUtmTracker"
import { uploadFileDirect } from "@/lib/direct-upload"

export async function fetchClassDetailBySlug(slug: string): Promise<PublicKelas> {
  const res = await fetch(`/api/registrations/public/daftar/${slug}`, {
    cache: "no-store",
    headers: { Pragma: "no-cache" },
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.detail ?? "Kelas tidak ditemukan atau tidak aktif")
  }
  return data as PublicKelas
}

export async function fetchPendaftarDetail(id: string): Promise<PublicPendaftar> {
  const res = await fetch(`/api/registrations/public/pendaftar/${id}`, {
    cache: "no-store",
    headers: { Pragma: "no-cache" },
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.detail ?? "Data pendaftaran tidak ditemukan atau kadaluarsa")
  }
  return data as PublicPendaftar
}

export async function fetchPublicWhatsAppConfig(): Promise<string> {
  try {
    const res = await fetch("/api/public/whatsapp-config")
    const data = await res.json()
    return data?.adminPhone || data?.admin_phone || ""
  } catch {
    return ""
  }
}

export async function submitEnrollmentForm(
  slug: string,
  payload: {
    id?: string
    nomorPendaftaran?: string
    formData: Record<string, unknown>
    utmParams: UtmParams
  }
): Promise<{ id: string; nomorPendaftaran?: string }> {
  const res = await fetch(`/api/registrations/public/daftar/${slug}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.detail ?? "Gagal menyimpan pendaftaran")
  }
  return data
}

export async function uploadProofFile(
  file: File,
  kelasNama: string,
  periodeNama?: string | null,
  pendaftarId?: string | null,
  nomorPendaftaran?: string | null,
  onProgress?: (percent: number) => void
): Promise<{ path: string }> {
  const result = await uploadFileDirect({
    file,
    type: "pendaftaran",
    kelas: kelasNama,
    periode: periodeNama,
    pendaftarId,
    nomorPendaftaran,
    onProgress,
  })
  return { path: result.path }
}

export async function fetchClassCatalog() {
  const res = await fetch("/api/public/kelas", {
    cache: "no-store",
    headers: { Pragma: "no-cache" },
  })
  const data = await res.json()
  if (!res.ok || !Array.isArray(data)) {
    throw new Error(
      typeof data === "object" && data?.detail ? data.detail : "Gagal memuat data kelas"
    )
  }
  return data
}

export async function uploadFormAttachment(
  file: File,
  kelasNama?: string,
  periodeNama?: string | null,
  pendaftarId?: string | null,
  onProgress?: (percent: number) => void
): Promise<{ path: string }> {
  const result = await uploadFileDirect({
    file,
    type: "lampiran-formulir",
    kelas: kelasNama,
    periode: periodeNama,
    pendaftarId,
    onProgress,
  })
  return { path: result.path }
}

export async function submitProofPath(
  slug: string,
  pendaftarId: string,
  buktiPath: string
): Promise<void> {
  const res = await fetch(
    `/api/registrations/public/daftar/${slug}/bukti/${pendaftarId}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ buktiPath }),
    }
  )
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.detail ?? "Gagal mengirim bukti pendaftaran")
  }
}
