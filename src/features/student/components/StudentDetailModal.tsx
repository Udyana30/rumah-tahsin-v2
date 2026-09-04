"use client"

import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { User, Edit3, Printer, History } from "lucide-react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Tabs } from "@/components/ui/tabs"
import { TactileTabs } from "@/components/ui/tactile-tabs"

import { Student, Kelas, Kelompok } from "../types"
import { getEquivalentClasses, getHigherTierClasses } from "../utils/student-class-hierarchy"

import { StudentDetailHeader } from "./detail-modal/StudentDetailHeader"
import { StudentProfileTab } from "./detail-modal/tabs/StudentProfileTab"
import { StudentEditTab } from "./detail-modal/tabs/StudentEditTab"
import { StudentCardTab } from "./detail-modal/tabs/StudentCardTab"
import { StudentHistoryTab } from "./detail-modal/tabs/StudentHistoryTab"
import { StudentStatusSubmissionView } from "./detail-modal/views/StudentStatusSubmissionView"

interface StudentDetailModalProps {
  isOpen: boolean
  onClose: () => void
  student: Student | null
  kelasList: Kelas[]
  groups: Kelompok[]
  onSaveSuccess: () => void
  onRefreshList?: () => void
  updateStudent: (nis: string, payload: any) => Promise<any>
}

const TAB_ITEMS = [
  { id: "detail", labelText: "Profil", icon: User },
  { id: "edit", labelText: "Ubah Data", icon: Edit3 },
  { id: "card", labelText: "Kartu", icon: Printer },
  { id: "riwayat_studi", labelText: "Riwayat Studi", icon: History },
]

export function StudentDetailModal({
  isOpen,
  onClose,
  student,
  kelasList,
  groups,
  onSaveSuccess,
  onRefreshList,
  updateStudent
}: StudentDetailModalProps) {
  // Modal Top-Level View Mode: "detail" (default) or "pengajuan" (full modal view)
  const [viewMode, setViewMode] = React.useState<"detail" | "pengajuan">("detail")

  // Tabs inside "detail" view: "detail" (Profil), "edit" (Ubah Data), "card" (Kartu), "riwayat_studi" (Riwayat Studi)
  const [activeTab, setActiveTab] = React.useState("detail")

  // Status History Timeline States
  const [statusHistory, setStatusHistory] = React.useState<any[]>([])
  const [loadingHistory, setLoadingHistory] = React.useState(false)
  const [riwayatKelasList, setRiwayatKelasList] = React.useState<any[]>([])

  // Fetch status history & mutation history when modal opens
  const fetchHistories = React.useCallback(async (nis: string) => {
    setLoadingHistory(true)
    try {
      const [resStatus, resMutation] = await Promise.all([
        fetch(`/api/students/${nis}/status`),
        fetch(`/api/students/${nis}/mutation`)
      ])
      const dataStatus = await resStatus.json()
      const dataMutation = await resMutation.json()

      if (dataStatus.ok && Array.isArray(dataStatus.data)) {
        setStatusHistory(dataStatus.data)
      }
      if (dataMutation.ok && Array.isArray(dataMutation.data)) {
        setRiwayatKelasList(dataMutation.data)
      }
    } catch (e) {
      console.error("Fetch histories error:", e)
    } finally {
      setLoadingHistory(false)
    }
  }, [])

  React.useEffect(() => {
    if (student?.nis && isOpen) {
      setViewMode("detail")
      setActiveTab("detail")
      fetchHistories(student.nis)
    }
  }, [student?.nis, isOpen, fetchHistories])

  // Calculate equivalent & higher tier classes using SSOT utility
  const equivalentClasses = React.useMemo(() => {
    return getEquivalentClasses(student, kelasList, riwayatKelasList)
  }, [student, kelasList, riwayatKelasList])

  const higherTierClasses = React.useMemo(() => {
    return getHigherTierClasses(student, kelasList, riwayatKelasList)
  }, [student, kelasList, riwayatKelasList])

  if (!student) return null

  const initials = student.nama
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="3xl" className="max-w-4xl w-full h-[740px] max-h-[92vh] rounded-2xl p-0 overflow-hidden flex flex-col gap-0 bg-background border border-border/10 shadow-2xl" data-testid="siswa-detail-panel">
        <AnimatePresence mode="wait">
          {viewMode === "detail" ? (
            <motion.div
              key="view-detail"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="w-full h-full flex flex-col overflow-hidden"
            >
              {/* Profile Header Banner */}
              <StudentDetailHeader
                student={student}
                initials={initials}
                onOpenPengajuan={() => setViewMode("pengajuan")}
              />

              {/* Tabs Navigation & Body */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col overflow-hidden">
                <div className="border-b border-border/10 bg-muted/30 px-5 shrink-0 py-2.5 flex justify-center w-full">
                  <TactileTabs
                    tabs={TAB_ITEMS.map((t) => {
                      const isActive = activeTab === t.id
                      const IconComp = t.icon
                      return {
                        id: t.id,
                        label: (
                          <div className="flex items-center justify-center gap-1.5">
                            <AnimatePresence mode="wait">
                              {isActive && (
                                <motion.span
                                  key={`icon-${t.id}`}
                                  initial={{ opacity: 0, scale: 0.5, width: 0 }}
                                  animate={{ opacity: 1, scale: 1, width: "auto" }}
                                  exit={{ opacity: 0, scale: 0.5, width: 0 }}
                                  transition={{ duration: 0.18, ease: "easeOut" }}
                                  className="inline-flex items-center justify-center overflow-hidden shrink-0"
                                >
                                  <IconComp className="w-3.5 h-3.5" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                            <span>{t.labelText}</span>
                          </div>
                        )
                      }
                    })}
                    activeTab={activeTab}
                    onChange={setActiveTab}
                    layoutId="studentDetailModalTabIndicator"
                    fullWidth
                  />
                </div>

                {/* TAB CONTENT COMPONENTS */}
                <StudentProfileTab student={student} />

                <StudentEditTab
                  student={student}
                  kelasList={kelasList}
                  groups={groups}
                  equivalentClasses={equivalentClasses}
                  updateStudent={updateStudent}
                  onSaveSuccess={() => {
                    onRefreshList?.()
                    onSaveSuccess()
                  }}
                />

                <StudentCardTab student={student} initials={initials} />

                <StudentHistoryTab
                  siswaNis={student.nis}
                  statusHistory={statusHistory}
                  riwayatKelasList={riwayatKelasList}
                  loadingHistory={loadingHistory}
                  refetchHistories={fetchHistories}
                  onDeleteSuccess={() => {
                    onRefreshList?.()
                  }}
                />
              </Tabs>
            </motion.div>
          ) : (
            <StudentStatusSubmissionView
              student={student}
              initials={initials}
              groups={groups}
              higherTierClasses={higherTierClasses}
              onBackToDetail={() => setViewMode("detail")}
              onSuccess={() => {
                onRefreshList?.()
                setViewMode("detail")
                setActiveTab("riwayat_studi")
              }}
              refetchHistories={fetchHistories}
            />
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  )
}
