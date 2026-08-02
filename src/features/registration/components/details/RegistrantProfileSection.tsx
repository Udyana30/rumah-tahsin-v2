"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"

interface RegistrantProfileSectionProps {
  registrant: any
  classes?: any[]
}

export function RegistrantProfileSection({ registrant, classes }: RegistrantProfileSectionProps) {
  const [showAllModal, setShowAllModal] = React.useState(false)

  // Robustly extract formSchema array from registrant.kelas OR classes list
  const schemaArr = React.useMemo(() => {
    let rawSchema = registrant.kelas?.formSchema
    if (!rawSchema && classes?.length) {
      const classId = registrant.kelas_id || registrant.kelasId
      const foundClass = classes.find((c) => c.id === classId)
      rawSchema = foundClass?.formSchema
    }

    if (!rawSchema) return []
    if (Array.isArray(rawSchema)) return rawSchema
    if (typeof rawSchema === "string") {
      try {
        const parsed = JSON.parse(rawSchema)
        return Array.isArray(parsed) ? parsed : []
      } catch {
        return []
      }
    }
    return []
  }, [registrant, classes])

  // Build schema label map for fast lookup
  const schemaMap = React.useMemo(() => {
    const map: Record<string, string> = {}
    schemaArr.forEach((f: any) => {
      if (f.id && f.label) {
        map[f.id] = f.label
        map[f.id.toLowerCase()] = f.label
        map[f.id.replace(/_/g, "")] = f.label
        map[f.id.toLowerCase().replace(/_/g, "")] = f.label
      }
    })
    return map
  }, [schemaArr])

  const getName = () => {
    const fd = registrant.formData || {}
    // If schema identifies a field labeled "nama", return its value
    const nameField = schemaArr.find((f: any) => f.label?.toLowerCase().includes("nama"))
    if (nameField && fd[nameField.id] !== undefined) {
      return String(fd[nameField.id])
    }
    return fd.nama || fd.nama_lengkap || fd.name || Object.values(fd)[0] || "—"
  }

  // Filter out ONLY the name field from dynamic fields, maintaining database order
  const fields = React.useMemo(() => {
    const fd = registrant.formData || {}
    const result: { key: string; label: string; value: any }[] = []

    // Identify name key
    const nameKey = Object.keys(fd).find((k) => {
      const mappedLabel = (schemaMap[k] || schemaMap[k.toLowerCase()] || k).toLowerCase()
      return mappedLabel.includes("nama") || mappedLabel === "name"
    })

    const entries = Object.entries(fd)
    entries.forEach(([key, val], entryIdx) => {
      if (typeof val === "object" && val !== null) return
      if (key === nameKey) return

      let label =
        schemaMap[key] ||
        schemaMap[key.toLowerCase()] ||
        schemaMap[key.replace(/_/g, "")] ||
        schemaMap[key.toLowerCase().replace(/_/g, "")]

      // Index fallback matching if key lookup failed
      if (!label && schemaArr[entryIdx]?.label) {
        label = schemaArr[entryIdx].label
      }

      // Final cleanup fallback
      if (!label) {
        label = key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
      }

      result.push({ key, label, value: val })
    })

    return result
  }, [registrant, schemaArr, schemaMap])

  // Limit grid displays to a maximum of 6 fields
  const visibleFields = React.useMemo(() => {
    return fields.slice(0, 6)
  }, [fields])

  return (
    <div className="bg-[#f0f2f8] dark:bg-[#161b25] border border-border/10 rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] p-6 pb-12 mb-1.5 flex flex-col">
      <h3 className="text-xs font-black text-foreground uppercase tracking-wider border-b border-border/10 pb-3 mb-3">
        Data Pendaftar
      </h3>

      {/* Header Profile Section */}
      <div className="flex items-center justify-between gap-3 border-b border-border/10 pb-3.5 mb-5 select-none">
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Scaled-down Profile Avatar */}
          <div className="relative w-12.5 h-12.5 rounded-2xl flex items-center justify-center shrink-0 bg-gradient-to-br from-rose-400 via-rose-300 to-pink-400 dark:from-slate-700 dark:via-slate-800 dark:to-slate-900 p-[1.5px] shadow-sm">
            <div className="w-full h-full rounded-[14px] bg-[#f0f2f8] dark:bg-[#161b25] flex items-center justify-center text-rose-500 dark:text-slate-300 font-black text-xl shadow-inner">
              {getName().charAt(0).toUpperCase()}
            </div>
          </div>

          {/* Only Name in the header section */}
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-foreground leading-snug truncate">{getName()}</h2>
            <p className="text-[10px] text-muted-foreground font-semibold mt-0.5">Data Siswa Pendaftar</p>
          </div>
        </div>

        {/* See All Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAllModal(true)}
          className="text-[10px] font-bold text-rose-500 hover:text-rose-600 hover:bg-rose-500/5 px-2.5 h-7 rounded-lg transition-colors border border-rose-500/10 shrink-0 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 dark:border-slate-800"
        >
          Lihat Semua
        </Button>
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
              <span 
                className="text-xs font-black text-foreground mt-1 block truncate" 
                title={String(field.value || "—")}
              >
                {String(field.value || "—")}
              </span>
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
                  <span className="text-xs font-semibold text-foreground mt-1 block break-words leading-relaxed">
                    {String(field.value || "—")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
