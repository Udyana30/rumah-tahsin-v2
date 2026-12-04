"use client"

import * as React from "react"
import { Eye, FileText, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { DocumentViewerModal } from "@/components/ui/document-viewer-modal"
import { resolveImageUrl } from "@/lib/image-utils"
import { RegistrantAvatar } from "../RegistrantAvatar"

interface RegistrantProfileSectionProps {
  registrant: any
  classes?: any[]
  onEditClick?: () => void
}

function slugifyKey(str: string): string {
  if (!str) return ""
  return str.toLowerCase().replace(/^f_/, "").replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "")
}

function parseFileValue(val: any): { isFile: boolean; fileUrl?: string; filename?: string } | null {
  if (!val) return null

  let pathStr = ""
  let nameStr = ""

  if (typeof val === "object" && val !== null) {
    pathStr = val.path || val.url || ""
    nameStr = val.filename || val.name || ""
  } else if (typeof val === "string" && val.trim()) {
    const trimmed = val.trim()
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed)
        if (typeof parsed === "object" && parsed !== null) {
          pathStr = parsed.path || parsed.url || ""
          nameStr = parsed.filename || parsed.name || ""
        }
      } catch {}
    }
    if (!pathStr) {
      if (
        trimmed.startsWith("sim-rumah-tahsin/") ||
        trimmed.startsWith("http://") ||
        trimmed.startsWith("https://") ||
        trimmed.startsWith("/uploads/") ||
        trimmed.startsWith("/api/files/") ||
        /\.(png|jpe?g|webp|pdf|gif|svg)$/i.test(trimmed)
      ) {
        pathStr = trimmed
      }
    }
  }

  if (pathStr) {
    return {
      isFile: true,
      fileUrl: resolveImageUrl(pathStr),
      filename: nameStr || pathStr.split("/").pop() || "Lihat Berkas"
    }
  }
  return null
}

export function RegistrantProfileSection({ registrant, classes, onEditClick }: RegistrantProfileSectionProps) {
  const [showAllModal, setShowAllModal] = React.useState(false)
  const [previewDoc, setPreviewDoc] = React.useState<{ url: string; filename: string; title: string } | null>(null)

  // Robustly extract formSchema array from registrant.kelas OR classes list
  const schemaArr = React.useMemo(() => {
    let rawSchema = registrant.kelas?.formSchema
    if (!rawSchema && classes?.length) {
      const classId = registrant.kelas_id || registrant.kelasId
      const matchedClass = classes.find((c) => c.id === classId)
      if (matchedClass) {
        rawSchema = matchedClass.formSchema
      }
    }
    if (Array.isArray(rawSchema)) return rawSchema
    if (typeof rawSchema === "string") {
      try { return JSON.parse(rawSchema) } catch { return [] }
    }
    return []
  }, [registrant, classes])

  // Build a lookup map of id/name/slug -> label from class formSchema
  const schemaMap = React.useMemo(() => {
    const map: Record<string, string> = {}
    schemaArr.forEach((field: any) => {
      if (field.id && field.label) {
        map[field.id] = field.label
        map[field.id.toLowerCase()] = field.label
        map[slugifyKey(field.id)] = field.label
      }
      if (field.label) {
        map[slugifyKey(field.label)] = field.label
      }
      if (field.name && field.label) {
        map[field.name] = field.label
        map[field.name.toLowerCase()] = field.label
        map[slugifyKey(field.name)] = field.label
      }
    })
    return map
  }, [schemaArr])

  // Helper to extract student name safely
  const getName = () => {
    if (registrant.nama) return registrant.nama
    const fd = registrant.formData || {}
    for (const [key, val] of Object.entries(fd)) {
      const mappedLabel = (schemaMap[key] || schemaMap[key.toLowerCase()] || schemaMap[slugifyKey(key)] || key).toLowerCase()
      if ((mappedLabel.includes("nama") || mappedLabel === "name") && typeof val === "string" && val.trim()) {
        return val
      }
    }
    return "Pendaftar (Tanpa Nama)"
  }

  // Filter out ONLY the name field from dynamic fields, maintaining database order
  const fields = React.useMemo(() => {
    const fd = registrant.formData || {}
    const result: { key: string; label: string; value: any; isFile?: boolean; fileUrl?: string; filename?: string }[] = []

    // Identify name key
    const nameKey = Object.keys(fd).find((k) => {
      const mappedLabel = (schemaMap[k] || schemaMap[k.toLowerCase()] || schemaMap[slugifyKey(k)] || k).toLowerCase()
      return mappedLabel.includes("nama") || mappedLabel === "name"
    })

    const entries = Object.entries(fd)
    entries.forEach(([key, val]) => {
      if (key === nameKey) return

      const matchingSchemaField = schemaArr.find(
        (f: any) =>
          f.id === key ||
          f.name === key ||
          f.id?.toLowerCase() === key.toLowerCase() ||
          slugifyKey(f.label) === slugifyKey(key)
      )

      let label =
        schemaMap[key] ||
        schemaMap[key.toLowerCase()] ||
        schemaMap[slugifyKey(key)] ||
        matchingSchemaField?.label

      const isArchived = !label
      if (!label) {
        label = key.replace(/^f_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) + " (Arsip)"
      }

      const parsedFile = parseFileValue(val)
      if (parsedFile) {
        result.push({
          key,
          label,
          value: parsedFile.filename,
          isFile: true,
          fileUrl: parsedFile.fileUrl,
          filename: parsedFile.filename
        })
        return
      }

      const schemaField = schemaArr.find(
        (f: any) =>
          f.id === key ||
          f.name === key ||
          f.id?.toLowerCase() === key.toLowerCase() ||
          slugifyKey(f.label) === slugifyKey(key)
      )
      if (schemaField && ["file", "upload", "image", "pdf"].includes(String(schemaField.type).toLowerCase()) && typeof val === "string" && val.trim()) {
        result.push({
          key,
          label,
          value: val.split("/").pop() || "Lihat Berkas",
          isFile: true,
          fileUrl: resolveImageUrl(val),
          filename: val.split("/").pop() || "Lihat Berkas"
        })
        return
      }

      const displayValue = typeof val === "object" && val !== null ? ((val as any).filename || (val as any).name || (val as any).path || JSON.stringify(val)) : val
      result.push({ key, label, value: displayValue })
    })

    return result
  }, [registrant, schemaArr, schemaMap])

  // Limit grid displays to a maximum of 6 fields
  const visibleFields = React.useMemo(() => {
    return fields.slice(0, 6)
  }, [fields])

  return (
    <>
      <div className="bg-[#f0f2f8] dark:bg-[#161b25] border border-border/10 rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] p-6 flex flex-col flex-1">
        <h3 className="text-xs font-black text-foreground uppercase tracking-wider border-b border-border/10 pb-3 mb-3">
          Data Pendaftar
        </h3>

        {/* Header Profile Section */}
        <div className="flex items-center justify-between gap-3 border-b border-border/10 pb-3.5 mb-5 select-none">
          <div className="flex items-center gap-3.5 min-w-0">
            <RegistrantAvatar nama={getName()} status={registrant.status} size="lg" />

            {/* Only Name in the header section */}
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-foreground leading-snug truncate">{getName()}</h2>
              <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">
                {registrant.status === "Siswa_Aktif" ? "Data Siswa Aktif" : "Data Calon Santri Pendaftar"}
              </p>
            </div>
          </div>

          {/* Action Buttons: Edit & See All (seragam gaya ghost rose/slate) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {onEditClick && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onEditClick}
                className="text-[10px] font-bold text-rose-500 hover:text-rose-600 hover:bg-rose-500/5 px-2.5 h-7 rounded-lg transition-colors border border-rose-500/10 shrink-0 gap-1 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 dark:border-slate-800"
              >
                <Pencil className="w-3 h-3" /> Edit
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAllModal(true)}
              className="text-[10px] font-bold text-rose-500 hover:text-rose-600 hover:bg-rose-500/5 px-2.5 h-7 rounded-lg transition-colors border border-rose-500/10 shrink-0 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 dark:border-slate-800"
            >
              Lihat Semua
            </Button>
          </div>
        </div>

        {/* Fields Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {visibleFields.map((field, index) => {
            const isLastAndOdd = index === visibleFields.length - 1 && visibleFields.length % 2 !== 0
            return (
              <div 
                key={field.key} 
                className={`bg-card border border-border/30 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow ${
                  isLastAndOdd ? "col-span-full sm:col-span-2" : ""
                }`}
              >
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  {field.label}
                </span>
                {field.isFile && field.fileUrl ? (
                  <button
                    type="button"
                    onClick={() => setPreviewDoc({ url: field.fileUrl!, filename: field.filename!, title: field.label })}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-foreground hover:bg-primary px-2.5 py-1.5 rounded-lg border border-primary/30 transition-all cursor-pointer shadow-xs group"
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{field.filename}</span>
                    <Eye className="w-3.5 h-3.5 shrink-0 ml-0.5 opacity-70 group-hover:opacity-100" />
                  </button>
                ) : (
                  <span 
                    className="text-xs font-black text-foreground mt-1 block truncate" 
                    title={String(field.value || "—")}
                  >
                    {String(field.value || "—")}
                  </span>
                )}
              </div>
            )
          })}
        </div>

        {/* See All Modal Dialog */}
        <Dialog open={showAllModal} onOpenChange={setShowAllModal}>
          <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 text-foreground border-none">
            <DialogHeader className="pb-3 border-b border-border/10">
              <DialogTitle className="text-sm font-black">Data Lengkap Pendaftar</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Menampilkan seluruh bidang data yang disubmit melalui formulir pendaftaran.
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-3 py-4">
              <div className="grid grid-cols-1 gap-3">
                {/* Nama Lengkap (First Item) */}
                <div className="bg-card border border-border/30 rounded-xl p-4 shadow-sm">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                    Nama Lengkap
                  </span>
                  <span className="text-xs font-black text-foreground mt-1 block break-words leading-relaxed">
                    {getName()}
                  </span>
                </div>

                {/* Rest of Dynamic Fields */}
                {fields.map((field) => (
                  <div key={field.key} className="bg-card border border-border/30 rounded-xl p-4 shadow-sm">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                      {field.label}
                    </span>
                    {field.isFile && field.fileUrl ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewDoc({ url: field.fileUrl!, filename: field.filename!, title: field.label })
                        }}
                        className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary-foreground hover:bg-primary px-2.5 py-1.5 rounded-lg border border-primary/30 transition-all cursor-pointer shadow-xs group"
                      >
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{field.filename}</span>
                        <Eye className="w-3.5 h-3.5 shrink-0 ml-0.5 opacity-70 group-hover:opacity-100" />
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-foreground mt-1 block break-words leading-relaxed">
                        {String(field.value || "—")}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Dedicated In-App File & Document Viewer Modal */}
      <DocumentViewerModal
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        fileUrl={previewDoc?.url || null}
        title={previewDoc?.title}
        filename={previewDoc?.filename}
      />
    </>
  )
}
