"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Loader2, Save, Info, RotateCcw } from "lucide-react"
import { FormFieldSchema } from "@/features/class/types"
import { DynamicFormField } from "@/features/enrollment/components/forms/DynamicFormField"

interface RegistrantEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  registrant: {
    id: string
    status?: string
    kelas_id?: string
    kelasId?: string
    kelas_nama?: string
    formData?: Record<string, unknown>
    kelas?: { formSchema?: unknown }
  }
  classes?: { id: string; formSchema?: unknown }[]
  onSubmit: (formData: Record<string, unknown>) => Promise<void>
  loading: boolean
}

function slugifyKey(str: string): string {
  if (!str) return ""
  return str
    .toLowerCase()
    .replace(/^f_/, "")
    .replace(/[^a-z0-9]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
}

export function RegistrantEditDialog({
  open,
  onOpenChange,
  registrant,
  classes,
  onSubmit,
  loading,
}: RegistrantEditDialogProps) {
  const schemaArr: FormFieldSchema[] = React.useMemo(() => {
    let rawSchema = registrant?.kelas?.formSchema
    if (!rawSchema && classes?.length) {
      const classId = registrant?.kelas_id || registrant?.kelasId
      const matchedClass = classes.find((c) => c.id === classId)
      if (matchedClass) rawSchema = matchedClass.formSchema
    }
    if (Array.isArray(rawSchema)) return rawSchema as FormFieldSchema[]
    if (typeof rawSchema === "string") {
      try {
        const parsed = JSON.parse(rawSchema)
        return Array.isArray(parsed) ? (parsed as FormFieldSchema[]) : []
      } catch {
        return []
      }
    }
    return []
  }, [registrant, classes])

  const initialFormData = registrant.formData
  const [draftFormData, setDraftFormData] = React.useState<Record<string, unknown>>(() => ({
    ...(initialFormData || {}),
  }))
  const [uploadingCount, setUploadingCount] = React.useState(0)
  const [showConfirmSave, setShowConfirmSave] = React.useState(false)

  const handleFieldChange = React.useCallback((key: string, val: unknown) => {
    setDraftFormData((prev) => ({
      ...prev,
      [key]: val,
    }))
  }, [])

  const handleUploadingChange = React.useCallback((isUp: boolean) => {
    setUploadingCount((c) => (isUp ? c + 1 : Math.max(0, c - 1)))
  }, [])

  const isDirty = React.useMemo(() => {
    return JSON.stringify(draftFormData) !== JSON.stringify(initialFormData || {})
  }, [draftFormData, initialFormData])

  const handleResetDraft = React.useCallback(() => {
    setDraftFormData({ ...(initialFormData || {}) })
  }, [initialFormData])

  // Identifikasi key tambahan/arsip yang sudah ada di formData tetapi tidak lagi berada pada formSchema kelas aktif
  const archivedEntries = React.useMemo(() => {
    const matchedKeys = new Set<string>()
    schemaArr.forEach((f) => {
      if (f.id) {
        matchedKeys.add(f.id)
        matchedKeys.add(f.id.toLowerCase())
      }
      if (f.label) {
        const slug = slugifyKey(f.label)
        if (slug) {
          matchedKeys.add(slug)
          matchedKeys.add(`f_${slug}`)
        }
        matchedKeys.add(f.label)
        matchedKeys.add(f.label.toLowerCase())
      }
    })

    const initialKeys = Object.keys(initialFormData || {})
    return initialKeys.filter((k) => {
      if (matchedKeys.has(k) || matchedKeys.has(k.toLowerCase()) || matchedKeys.has(slugifyKey(k))) {
        return false
      }
      const val = draftFormData[k]
      // Hindari mengedit raw object file dari arsip secara mentah sebagai teks
      return val === null || val === undefined || typeof val !== "object"
    })
  }, [schemaArr, initialFormData, draftFormData])

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (uploadingCount > 0 || loading) return
    setShowConfirmSave(true)
  }

  const handleConfirmedSave = async () => {
    await onSubmit(draftFormData)
    setShowConfirmSave(false)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          size="2xl"
          className="w-[95vw] max-h-[88vh] flex flex-col bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 text-foreground border-none select-none"
        >
          <DialogHeader className="pb-3 border-b border-border/10 shrink-0">
            <DialogTitle className="text-base font-black">Edit Data Formulir Pendaftar</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Perbarui informasi pendaftar untuk kelas <strong>{registrant.kelas_nama || "—"}</strong> kapan saja.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRequestSubmit} className="flex-1 flex flex-col min-h-0">
            {/* Padding horizontal (px-2) mencegah border/focus-ring field terpotong oleh overflow scroll */}
            <div className="flex-1 overflow-y-auto px-2 py-4 space-y-4">
              {registrant.status === "Siswa_Aktif" && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-medium">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Pendaftar ini sudah menjadi <strong>Siswa Aktif</strong>. Perubahan biodata (Nama, WA, Alamat, TTL, Orang Tua) otomatis disinkronkan ke data master Siswa.
                  </span>
                </div>
              )}

              {schemaArr.length === 0 ? (
                <div className="space-y-3">
                  {Object.entries(draftFormData)
                    .filter(([, val]) => typeof val !== "object" || val === null)
                    .map(([key, val]) => (
                      <div key={key} className="space-y-1.5">
                        <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          {key.replace(/^f_/, "").replace(/_/g, " ")}
                        </Label>
                        <Input
                          value={String(val ?? "")}
                          onChange={(e) => handleFieldChange(key, e.target.value)}
                          className="rounded-xl h-10"
                        />
                      </div>
                    ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {schemaArr.map((field) => (
                    <DynamicFormField
                      key={field.id}
                      field={field}
                      value={draftFormData[field.id]}
                      onChange={(val) => handleFieldChange(field.id, val)}
                      disabled={loading}
                      kelasNama={registrant.kelas_nama}
                      pendaftarId={registrant.id}
                      allFormData={draftFormData}
                      onUploadingChange={handleUploadingChange}
                    />
                  ))}
                </div>
              )}

              {archivedEntries.length > 0 && (
                <div className="pt-3 border-t border-border/10 space-y-3">
                  <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    Kolom Tambahan / Arsip Formulir
                  </div>
                  {archivedEntries.map((key) => (
                    <div key={key} className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        {key.replace(/^f_/, "").replace(/_/g, " ")}
                      </Label>
                      <Input
                        value={String(draftFormData[key] ?? "")}
                        onChange={(e) => handleFieldChange(key, e.target.value)}
                        disabled={loading}
                        className="rounded-xl h-10"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter className="flex flex-row items-center justify-between sm:justify-between gap-2 pt-3 border-t border-border/10 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetDraft}
                disabled={!isDirty || loading}
                className="rounded-xl font-bold gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Data</span>
              </Button>

              <Button
                type="submit"
                size="sm"
                disabled={loading || uploadingCount > 0}
                className="rounded-xl font-bold gap-1.5"
              >
                {loading || uploadingCount > 0 ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{uploadingCount > 0 ? "Mengunggah Berkas..." : loading ? "Menyimpan..." : "Simpan Perubahan"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reusable Global Confirm Dialog sebelum menyimpan perubahan */}
      <ConfirmDialog
        open={showConfirmSave}
        onOpenChange={setShowConfirmSave}
        variant="primary"
        title="Simpan Perubahan Data Formulir?"
        description={
          registrant.status === "Siswa_Aktif"
            ? "Perubahan data formulir akan disimpan dan otomatis disinkronkan ke profil master Siswa."
            : "Pastikan seluruh isian data formulir pendaftar sudah benar sebelum disimpan ke database."
        }
        confirmText="Ya, Simpan"
        cancelText="Periksa Kembali"
        loading={loading}
        onConfirm={handleConfirmedSave}
      />
    </>
  )
}
