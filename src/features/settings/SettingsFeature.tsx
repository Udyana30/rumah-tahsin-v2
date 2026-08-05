"use client"

import * as React from "react"
import { User, CreditCard, Calendar, Palette, Bell } from "lucide-react"
import { IconWhatsApp } from "@/components/icons"
import { cn } from "@/lib/utils"
import { LoadingState } from "@/components/ui/loading"
import { AccountTab } from "./components/tabs/AccountTab"
import { BankAccountsTab } from "./components/tabs/BankAccountsTab"
import { PeriodeTab } from "./components/tabs/PeriodeTab"
import { WhatsAppTab } from "./components/tabs/WhatsAppTab"
import { AppearanceTab } from "./components/tabs/AppearanceTab"
import { NotificationTab } from "./components/tabs/NotificationTab"
import { MetaAdsTab } from "./components/tabs/MetaAdsTab"
import { Target } from "lucide-react"

import { usePersistedQueryState } from "@/hooks/usePersistedQueryState"

const SECTIONS = [
  { id: "account", label: "Akun Pengguna", icon: User },
  { id: "rekening", label: "Kelola Rekening", icon: CreditCard },
  { id: "periode", label: "Periode Pendaftaran", icon: Calendar },
  { id: "meta", label: "Meta Ads", icon: Target },
  { id: "notifikasi", label: "Notifikasi Push", icon: Bell },
  { id: "whatsapp", label: "Template WA", icon: IconWhatsApp },
  { id: "tampilan", label: "Tampilan", icon: Palette },
] as const

type SectionId = (typeof SECTIONS)[number]["id"]
const VALID_TABS: readonly SectionId[] = ["account", "rekening", "periode", "meta", "notifikasi", "whatsapp", "tampilan"]

export function SettingsFeature() {
  const [active, setActive] = usePersistedQueryState<SectionId>("tab", "account", VALID_TABS)

  const renderContent = () => {
    switch (active) {
      case "account":    return <AccountTab />
      case "rekening":   return <BankAccountsTab />
      case "periode":    return <PeriodeTab />
      case "meta":       return <MetaAdsTab />
      case "notifikasi": return <NotificationTab />
      case "whatsapp":   return <WhatsAppTab />
      case "tampilan":   return <AppearanceTab />
    }
  }

  return (
    <div className="relative w-full space-y-6" data-testid="settings-page">
      {/* Background decoration elements */}
      <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

      {/* Page header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border/10">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground" data-testid="settings-title">
            Pengaturan
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            Konfigurasi sistem, preferensi aplikasi, dan akun pengguna.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left nav */}
        <div className="lg:col-span-1">
          <nav className="rounded-2xl border border-border bg-card shadow-sm p-2 sticky top-24 space-y-0.5">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActive(id)}
                data-testid={`settings-nav-${id}`}
                className={cn(
                  "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 text-left cursor-pointer",
                  active === id
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent"
                )}
              >
                <Icon className={cn("w-4 h-4 shrink-0", active === id ? "text-primary" : "text-muted-foreground")} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content panel */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-border bg-card shadow-sm p-6 md:p-8">
            <React.Suspense fallback={<LoadingState text="Memuat halaman..." />}>
              {renderContent()}
            </React.Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}
