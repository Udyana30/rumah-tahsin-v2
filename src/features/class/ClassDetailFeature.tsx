"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { ArrowLeft, RotateCcw, Save, Loader2, Trash2, GitFork } from "lucide-react"
import { toast } from "sonner"
import axios from "axios"
import { LoadingSpinner } from "@/components/loading-spinner"
import { useClassDetail } from "./hooks/useClassDetail"
import { ClassInfoTab } from "./components/ClassInfoTab"
import { ClassFormBuilderTab } from "./components/ClassFormBuilderTab"
import { ClassKelompokTab } from "./components/ClassKelompokTab"
import { ClassTypeDialog } from "./components/ClassTypeDialog"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FormFieldSchema, Kelas } from "./types"
import { ESSENTIAL_STARTER_SCHEMA, DEFAULT_FORM_SCHEMA, CONFIRM_MESSAGES } from "./class.constants"
import { checkHasUnsavedChanges, slugify } from "./class.utils"
import { Badge } from "@/components/ui/badge"
import { TactileTabs } from "@/components/ui/tactile-tabs"
import { uploadFileDirect } from "@/lib/direct-upload"
import { getSavedRouteHref } from "@/hooks/usePersistedFilters"

interface ClassDetailFeatureProps {
  classId: string
}

export function ClassDetailFeature({ classId }: ClassDetailFeatureProps) {
  const router = useRouter()
  const { data: session } = useSession()
  const { kelas, periodes, allClasses, isLoading, updateKelas, deleteKelas, mutate } = useClassDetail(classId)
  
  const [formSchema, setFormSchema] = React.useState<FormFieldSchema[]>([])
  const [infoState, setInfoState] = React.useState<Partial<Kelas>>({})
  const [pendingFiles, setPendingFiles] = React.useState<Map<string, File>>(new Map())
  const [deletedUrls, setDeletedUrls] = React.useState<Set<string>>(new Set())
  const [saving, setSaving] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState("info")
  const [classTypeOpen, setClassTypeOpen] = React.useState(false)
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [confirmData, setConfirmData] = React.useState<{
    title: string
    description: string
    onConfirm: () => void
    confirmText?: string
    variant?: "default" | "destructive"
  } | null>(null)

  const triggerConfirm = (
    title: string,
    description: string,
    onConfirm: () => void,
    confirmText = "Konfirmasi",
    variant: "default" | "destructive" = "default"
  ) => {
    setConfirmData({ title, description, onConfirm, confirmText, variant })
    setConfirmOpen(true)
  }

  const user = session?.user
  const isAdmin = user?.role === "admin"
  const isMasterAdmin = user?.role === "master_admin"
  const canManageClass = user?.role === "master_admin" || user?.role === "admin"

  // Initialize states synchronously from fetched data to prevent layout flickering & toggle state jumps
  const initialLoadedIdRef = React.useRef<string | null>(null)
  if (kelas && initialLoadedIdRef.current !== kelas.id) {
    initialLoadedIdRef.current = kelas.id
    setInfoState({
      nama: kelas.nama,
      biaya: kelas.biaya,
      biayaBerlakuMulai: kelas.biayaBerlakuMulai,
      kapasitas: kelas.kapasitas,
      periodeId: kelas.periodeId || "global",
      deskripsi: kelas.deskripsi || "",
      instruksi: kelas.instruksi || "",
      nomorAdmin: kelas.nomorAdmin || "",
      aktif: kelas.aktif,
      jadwal: Array.isArray(kelas.jadwal) ? kelas.jadwal : [],
      gambarUrls: kelas.gambarUrls || [],
      prerequisiteIds: kelas.prerequisiteIds || []
    })

    let parsed: FormFieldSchema[] = []
    if (kelas.formSchema) {
      if (Array.isArray(kelas.formSchema)) {
        parsed = kelas.formSchema
      } else {
        try {
          parsed = JSON.parse(kelas.formSchema as unknown as string)
        } catch {
          parsed = []
        }
      }
    }
    const normalized = parsed.map((f) => ({
      ...f,
      type: f.type === ("select" as any) ? "dropdown" : f.type,
    }))
    setFormSchema(normalized)
  }

  // Compute if form has unsaved changes
  const hasUnsavedChanges = React.useMemo(() => {
    return checkHasUnsavedChanges(kelas, formSchema, infoState)
  }, [kelas, formSchema, infoState])

  // Warn and prevent unload on unsaved changes
  React.useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [hasUnsavedChanges])

  // Custom navigate back handler
  const handleGoBack = () => {
    if (hasUnsavedChanges) {
      toast.warning("Perubahan Belum Disimpan", {
        description: "Silakan simpan konfigurasi kelas Anda sebelum kembali."
      })
      const msg = CONFIRM_MESSAGES.backToClasses
      triggerConfirm(
        msg.title,
        msg.description,
        () => router.push(getSavedRouteHref("/classes")),
        msg.confirmText,
        "destructive"
      )
    } else {
      router.push(getSavedRouteHref("/classes"))
    }
  }

  const handleResetForm = async () => {
    const msg = CONFIRM_MESSAGES.resetForm
    triggerConfirm(
      msg.title,
      msg.description,
      async () => {
        // Revoke any created blob URLs
        for (const blobUrl of Array.from(pendingFiles.keys())) {
          URL.revokeObjectURL(blobUrl)
        }
        setPendingFiles(new Map())
        setDeletedUrls(new Set())

        if (kelas) {
          setInfoState({
            nama: kelas.nama,
            biaya: kelas.biaya,
            biayaBerlakuMulai: kelas.biayaBerlakuMulai,
            kapasitas: kelas.kapasitas,
            periodeId: kelas.periodeId || "global",
            deskripsi: kelas.deskripsi || "",
            instruksi: kelas.instruksi || "",
            nomorAdmin: kelas.nomorAdmin || "",
            aktif: kelas.aktif,
            jadwal: Array.isArray(kelas.jadwal) ? kelas.jadwal : [],
            gambarUrls: kelas.gambarUrls || [],
            prerequisiteIds: kelas.prerequisiteIds || []
          })

          let initialSchema = ESSENTIAL_STARTER_SCHEMA
          if (kelas.formSchema) {
            if (Array.isArray(kelas.formSchema)) {
              initialSchema = kelas.formSchema
            } else {
              try {
                initialSchema = JSON.parse(kelas.formSchema as string)
              } catch {
                initialSchema = ESSENTIAL_STARTER_SCHEMA
              }
            }
          }
          setFormSchema(initialSchema)
        }
        toast.info("Formulir & draf media berhasil di-reset ke data awal.")
      },
      msg.confirmText,
      "destructive"
    )
  }

  const handleSave = async () => {
    if (!kelas) return
    setSaving(true)

    const hasDeletions = deletedUrls.size > 0
    const currentUrls = infoState.gambarUrls || []
    const hasUploads = currentUrls.some((url: string) => url.startsWith("blob:") && pendingFiles.has(url))

    let successMessage = "Perubahan detail kelas berhasil disimpan"
    if (hasDeletions && hasUploads) {
      successMessage = "Pembaruan pamflet dan detail kelas berhasil disimpan"
    } else if (hasDeletions) {
      successMessage = "Penghapusan pamflet dan perubahan kelas berhasil disimpan"
    } else if (hasUploads) {
      successMessage = "Pengunggahan pamflet dan perubahan kelas berhasil disimpan"
    }

    try {
      // 1. Execute queued deletions on server for removed existing images
      if (deletedUrls.size > 0) {
        for (const targetUrl of Array.from(deletedUrls)) {
          try {
            await axios.delete(`/api/files?path=${encodeURIComponent(targetUrl)}`)
          } catch (err) {
            console.warn("Soft fail deleting file on server:", targetUrl, err)
          }
        }
      }

      // 2. Upload pending local files to Cloudinary/server
      const currentGambarUrls = infoState.gambarUrls || []
      const finalGambarUrls: string[] = []

      for (const url of currentGambarUrls) {
        if (url.startsWith("blob:") && pendingFiles.has(url)) {
          const file = pendingFiles.get(url)!
          const targetSlug = infoState.slug || (infoState.nama ? slugify(infoState.nama) : kelas.slug)

          const uploadRes = await uploadFileDirect({
            file,
            type: "pamflet",
            kelasSlug: targetSlug,
          })

          if (uploadRes && uploadRes.path) {
            finalGambarUrls.push(uploadRes.path)
            URL.revokeObjectURL(url)
          } else {
            throw new Error("Respon server tidak mengembalikan path media yang valid.")
          }
        } else if (!url.startsWith("blob:")) {
          finalGambarUrls.push(url)
        }
      }

      // 3. Save updated class state to DB
      const cleanPeriodeId = infoState.periodeId === "global" ? null : infoState.periodeId
      
      const normalizedFormSchema = formSchema.map((f) => ({
        ...f,
        type: f.type === ("select" as any) ? "dropdown" : f.type,
      }))

      const updatedData = await updateKelas({
        ...infoState,
        gambarUrls: finalGambarUrls,
        periodeId: cleanPeriodeId,
        formSchema: normalizedFormSchema
      })

      // Sync local state immediately with normalized saved data
      let updatedSchemaList: FormFieldSchema[] = []
      if (updatedData?.formSchema) {
        if (Array.isArray(updatedData.formSchema)) {
          updatedSchemaList = updatedData.formSchema
        } else {
          try {
            updatedSchemaList = JSON.parse(updatedData.formSchema as unknown as string)
          } catch {
            updatedSchemaList = normalizedFormSchema
          }
        }
      } else {
        updatedSchemaList = normalizedFormSchema
      }

      const finalSchema = updatedSchemaList.map((f) => ({
        ...f,
        type: f.type === ("select" as any) ? "dropdown" : f.type,
      }))

      setFormSchema(finalSchema)
      setInfoState((prev) => ({
        ...prev,
        ...updatedData,
        nomorAdmin: updatedData?.nomorAdmin || "",
        gambarUrls: finalGambarUrls,
        periodeId: cleanPeriodeId || "global"
      }))

      // Force SWR re-validation
      await mutate()

      // Reset pending state buffers
      setPendingFiles(new Map())
      setDeletedUrls(new Set())

      toast.success(successMessage)
    } catch (err: any) {
      toast.error("Gagal menyimpan perubahan", {
        description: err.response?.data?.detail || err.message || "Terjadi kesalahan saat menyimpan data ke server."
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteClass = async () => {
    if (!kelas) return
    const msg = CONFIRM_MESSAGES.deleteClass(kelas.nama)
    triggerConfirm(
      msg.title,
      msg.description,
      async () => {
        setDeleting(true)
        try {
          await deleteKelas()
          toast.success("Kelas berhasil dihapus")
          router.push(getSavedRouteHref("/classes"))
        } catch (err: any) {
          toast.error("Gagal menghapus kelas", {
            description: err.response?.data?.detail || "Terjadi kesalahan saat menghapus kelas."
          })
        } finally {
          setDeleting(false)
        }
      },
      msg.confirmText,
      "destructive"
    )
  }

  const handleSaveClassType = async (prerequisiteIds: string[]) => {
    try {
      const updated = await updateKelas({ prerequisiteIds })
      setInfoState((prev) => ({
        ...prev,
        prerequisiteIds: updated?.prerequisiteIds || prerequisiteIds,
        prerequisiteClasses: updated?.prerequisiteClasses || prev.prerequisiteClasses,
        isTingkatLanjut: (updated?.prerequisiteIds || prerequisiteIds).length > 0,
        aktif: (updated?.prerequisiteIds || prerequisiteIds).length > 0 ? false : prev.aktif
      }))
      await mutate()
      toast.success("Konfigurasi tipe kelas berhasil diperbarui.")
    } catch (err: any) {
      toast.error("Gagal menyimpan tipe kelas", {
        description: err.response?.data?.detail || err.message || "Terjadi kesalahan saat mengubah tipe kelas."
      })
      throw err
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <LoadingSpinner label="Memuat Detail Kelas..." size="md" />
      </div>
    )
  }

  if (!kelas) {
    return (
      <div className="text-center py-16">
        <p className="text-sm font-semibold text-muted-foreground">Kelas tidak ditemukan.</p>
        <Button variant="link" onClick={() => router.push(getSavedRouteHref("/classes"))} className="text-primary font-black mt-2">
          Kembali ke Daftar Kelas
        </Button>
      </div>
    )
  }

  return (
    <div className="relative w-full space-y-6" data-testid="kelas-detail-page">
      {/* Action Header: Back button aligned with Reset, Ganti Tipe, and Save buttons */}
      <div className="flex flex-row justify-between items-center pb-3 border-b border-border/10">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleGoBack} 
          className="text-muted-foreground hover:text-foreground hover:bg-transparent hover:shadow-none active:translate-y-0 active:scale-100 gap-1.5 -ml-2 text-xs font-bold transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar Kelas
        </Button>

        <div className="flex items-center gap-2">
          {activeTab === "form" ? (
            <Button 
              onClick={handleResetForm} 
              variant="outline" 
              className="rounded-xl gap-2 border-amber-500/25 text-amber-500 hover:bg-amber-500/5 shadow-sm text-xs font-bold h-9 px-4" 
              data-testid="btn-reset-form-detail"
            >
              <RotateCcw className="w-4 h-4" /> Reset Form
            </Button>
          ) : (
            <Button 
              onClick={async () => {
                await mutate()
                toast.info("Data kelas berhasil diperbarui.")
              }} 
              variant="outline" 
              className="rounded-xl gap-2 border-primary/25 text-primary hover:bg-primary/5 shadow-sm text-xs font-bold h-9 px-4" 
              data-testid="btn-refresh-detail"
            >
              <RotateCcw className="w-4 h-4" /> Refresh
            </Button>
          )}

          {/* Ganti Tipe button specifically for MASTER ADMIN */}
          {isMasterAdmin && (
            <Button
              onClick={() => setClassTypeOpen(true)}
              variant="outline"
              className="rounded-xl gap-2 border-border/20 text-muted-foreground hover:border-primary hover:text-primary hover:bg-primary/5 active:bg-primary/10 shadow-sm text-xs font-bold h-9 px-4 transition-all duration-150"
              data-testid="btn-change-class-type"
            >
              <GitFork className="w-4 h-4" /> Ganti Tipe
            </Button>
          )}

          {canManageClass && (
            <Button 
              onClick={handleSave} 
              disabled={saving} 
              data-testid="btn-save-kelas" 
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-sm text-xs font-bold h-9 px-4"
            >
              {saving ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...</>
              ) : (
                <><Save className="w-4 h-4" /> Simpan Data</>
              )}
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* Row 2: Title & Slug (left) + TabsList (right, wraps to bottom if space is small) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              {kelas.nama}
            </h1>
            
            {/* Modern interactive slug badge */}
            <Badge variant="interactive" textToCopy={`/daftar/${kelas.slug}`} title="Klik untuk menyalin tautan pendaftaran">
              <span>Tautan: </span>
              <span className="font-extrabold font-mono tracking-tight text-foreground/80">
                /daftar/{kelas.slug}
              </span>
            </Badge>
          </div>

          {/* Skeuomorphic tactile tab tray with smooth spring sliding active indicator */}
          <TactileTabs
            tabs={[
              { id: "info", label: "Informasi", testId: "tab-info" },
              { id: "form", label: "Form Pendaftaran", testId: "tab-form-builder" },
              { id: "kelompok", label: "Kelompok Belajar", testId: "tab-kelompok" }
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </div>

        <TabsContent value="info" className="mt-2 outline-none">
          <ClassInfoTab 
            kelas={kelas} 
            periodes={periodes} 
            isStaff={canManageClass}
            infoState={infoState}
            setInfoState={setInfoState}
            pendingFiles={pendingFiles}
            setPendingFiles={setPendingFiles}
            deletedUrls={deletedUrls}
            setDeletedUrls={setDeletedUrls}
            onDelete={handleDeleteClass}
            triggerConfirm={triggerConfirm}
            updateKelas={updateKelas}
          />
        </TabsContent>

        <TabsContent value="form" className="mt-2 outline-none">
          <ClassFormBuilderTab 
            formSchema={formSchema} 
            onChange={setFormSchema}
          />
        </TabsContent>

        <TabsContent value="kelompok" className="mt-2 outline-none">
          <ClassKelompokTab 
            kelompok={kelas.kelompok || []} 
          />
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md rounded-2xl border-border/15 bg-card/95 backdrop-blur-md">
          <DialogHeader>
            <DialogTitle className="text-foreground font-black text-lg">
              {confirmData?.title}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              {confirmData?.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/10">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              className="rounded-xl text-xs font-bold h-9 cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant={confirmData?.variant === "destructive" ? "destructive" : "default"}
              onClick={() => {
                confirmData?.onConfirm()
                setConfirmOpen(false)
              }}
              className="rounded-xl text-xs font-bold h-9 cursor-pointer"
            >
              {confirmData?.confirmText || "Konfirmasi"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Class Type Configuration Dialog (Master Admin) */}
      <ClassTypeDialog
        open={classTypeOpen}
        onOpenChange={setClassTypeOpen}
        currentClass={kelas}
        allClasses={allClasses}
        onSave={handleSaveClassType}
      />
    </div>
  )
}
