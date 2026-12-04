"use client"

import * as React from "react"
import { AlertTriangle, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { useRegistrants } from "../hooks/useRegistrants"
import { useRegistrantDetailActions } from "../hooks/useRegistrantDetailActions"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { RejectDialog, RevisiDialog, FinalizeDialog, DeleteDialog, RevertDialog, FollowUpDialog } from "./RegistrantDecisionDialogs"
import { getSavedRouteHref } from "@/hooks/usePersistedFilters"
import { RegistrantDetailHeader } from "./details/RegistrantDetailHeader"
import { RegistrantProfileSection } from "./details/RegistrantProfileSection"
import { RegistrantPaymentSection } from "./details/RegistrantPaymentSection"
import { RegistrantActionSection } from "./details/RegistrantActionSection"
import { RegistrantEditDialog } from "./details/RegistrantEditDialog"

interface RegistrantDetailFeatureProps {
  id: string
}

export function RegistrantDetailFeature({ id }: RegistrantDetailFeatureProps) {
  const router = useRouter()
  const {
    registrants,
    classes,
    groups,
    waConfig,
    isLoading,
    approveRegistrant,
    rejectRegistrant,
    requestRevisi,
    revertRegistrant,
    deleteRegistrant,
    updateDeleteSettings,
    finalisasiKelompok,
    toggleFollowUp,
    updateRegistrantFormData,
    replaceRegistrantProof,
    mutate
  } = useRegistrants()

  const registrant = React.useMemo(() => {
    return registrants.find((r) => r.id === id || r.nomor_pendaftaran === id || (r as any).nomorPendaftaran === id)
  }, [registrants, id])

  const actions = useRegistrantDetailActions({
    registrant,
    waConfig,
    approveRegistrant,
    rejectRegistrant,
    requestRevisi,
    revertRegistrant,
    deleteRegistrant,
    updateDeleteSettings,
    finalisasiKelompok,
    toggleFollowUp,
    updateRegistrantFormData,
    replaceRegistrantProof,
    mutate
  })

  if (isLoading || actions.isDeleting) {
    return (
      <div className="flex flex-col items-center justify-center py-48">
        <LoadingSpinner label={actions.isDeleting ? "Menghapus Pendaftaran..." : "Memuat Detail Pendaftaran..."} size="md" />
      </div>
    )
  }

  if (!registrant) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center select-none">
        <AlertTriangle className="w-16 h-16 text-rose-500 mb-4 animate-bounce" />
        <h2 className="text-lg font-black text-foreground">Data Pendaftar Tidak Ditemukan</h2>
        <p className="text-xs text-muted-foreground mt-1 max-w-md leading-relaxed">
          Maaf, data pendaftaran dengan ID <code className="font-mono text-rose-600 bg-rose-500/10 px-1 py-0.5 rounded">{id}</code> tidak ditemukan atau telah dihapus oleh sistem.
        </p>
        <Button 
          onClick={() => router.push(getSavedRouteHref("/registrants"))} 
          className="rounded-xl mt-6 gap-2 font-bold text-xs shadow-sm h-10 active:translate-y-[1px]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar
        </Button>
      </div>
    )
  }

  const classGroups = groups.filter((g) => g.kelasId === registrant.kelas_id)

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Hidden File Input for Admin Manual Proof Upload */}
      <input
        type="file"
        ref={actions.fileInputRef}
        onChange={actions.handleAdminFileChange}
        accept="image/png, image/jpeg, image/jpg, image/webp"
        className="hidden"
      />

      {/* 1. Header Section */}
      <RegistrantDetailHeader
        registrant={registrant}
        onBackClick={() => router.push(getSavedRouteHref("/registrants"))}
        onRefresh={actions.handleRefresh}
        isRefreshing={actions.isRefreshing}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full items-stretch relative select-none">
        
        {/* 2. Left Column: Data Pendaftar & Actions */}
        <div className="flex flex-col gap-6 h-full">
          <RegistrantProfileSection
            registrant={registrant}
            classes={classes}
            onEditClick={() => actions.setShowEditDialog(true)}
          />
          
          <RegistrantActionSection
            registrant={registrant}
            loadingAction={actions.loadingAction}
            onApprove={actions.handleApprove}
            onShowReject={actions.setShowRejectDialog}
            onShowFinalize={actions.setShowFinalizeDialog}
            onShowDelete={actions.setShowDeleteDialog}
            onSendWA={actions.handleSendWA}
            onRevert={() => actions.setShowRevertDialog(true)}
            onToggleFollowUp={() => actions.setShowFollowUpDialog(true)}
            adminSelectedFile={actions.adminSelectedFile}
            onTriggerFileSelect={actions.handleTriggerFileSelect}
            onSaveAdminProof={actions.handleSaveAdminProof}
          />
        </div>

        {/* 3. Right Column: Informasi Pembayaran */}
        <RegistrantPaymentSection 
          registrant={registrant} 
          adminLocalPreviewUrl={actions.adminLocalPreviewUrl}
          onTriggerFileSelect={actions.handleTriggerFileSelect}
          onSaveLocalProof={actions.handleReplaceProofPreserveStatus}
          onCancelLocalProof={actions.handleCancelAdminProof}
          savingProof={actions.loadingAction}
        />

      </div>

      {/* Decision Dialog Modals */}
      <RejectDialog
        open={actions.showRejectDialog}
        onOpenChange={actions.setShowRejectDialog}
        reason={actions.rejectReason}
        onReasonChange={actions.setRejectReason}
        onSubmit={actions.handleReject}
        loading={actions.loadingAction}
      />

      <RevisiDialog
        open={actions.showRevisiDialog}
        onOpenChange={actions.setShowRevisiDialog}
        notes={actions.revisiCatatan}
        onNotesChange={actions.setRevisiCatatan}
        onSubmit={actions.handleRequestRevisi}
        loading={actions.loadingAction}
      />

      <FinalizeDialog
        open={actions.showFinalizeDialog}
        onOpenChange={actions.setShowFinalizeDialog}
        selectedGroupId={actions.selectedKelompokId}
        onGroupIdChange={actions.setSelectedKelompokId}
        classGroups={classGroups}
        classNameStr={registrant.kelas_nama}
        onSubmit={actions.handleFinalize}
        loading={actions.loadingAction}
      />

      <DeleteDialog
        open={actions.showDeleteDialog}
        onOpenChange={actions.setShowDeleteDialog}
        onSubmit={actions.handleDelete}
        loading={actions.loadingAction}
        status={registrant.status}
      />

      <RevertDialog
        open={actions.showRevertDialog}
        onOpenChange={actions.setShowRevertDialog}
        onSubmit={actions.handleRevert}
        loading={actions.loadingAction}
      />

      <FollowUpDialog
        open={actions.showFollowUpDialog}
        onOpenChange={actions.setShowFollowUpDialog}
        onSubmit={actions.handleToggleFollowUp}
        loading={actions.loadingAction}
        isCurrentlyFollowUp={registrant.status === "Follow_Up"}
      />

      <RegistrantEditDialog
        key={`${registrant.id}-${actions.showEditDialog ? "open" : "closed"}`}
        open={actions.showEditDialog}
        onOpenChange={actions.setShowEditDialog}
        registrant={registrant}
        classes={classes}
        onSubmit={actions.handleSaveEditFormData}
        loading={actions.loadingAction}
      />

    </div>
  )
}
