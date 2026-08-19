import * as React from "react"
import { BookOpenCheck } from "lucide-react"

interface AuthPanelFrameProps {
  children: React.ReactNode
}

export function AuthPanelFrame({ children }: AuthPanelFrameProps) {
  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-background select-none">
      {/* Left panel — glossy pink gradient */}
      <div className="fixed left-0 top-0 bottom-0 w-[50vw] flex flex-col justify-between p-12 overflow-hidden shadow-[10px_0_40px_rgba(0,0,0,0.2)]">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-b from-rose-500 via-rose-400 to-pink-500 dark:from-rose-900 dark:via-pink-950 dark:to-slate-900" />
          <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-white/30 to-transparent dark:from-white/8" />
          <div className="absolute -top-16 -left-16 w-72 h-72 rounded-full bg-rose-300/40 dark:bg-rose-700/20 blur-3xl" />
          <div className="absolute top-0 right-0 bottom-0 w-px bg-white/25" />
        </div>
        <div className="hidden lg:flex flex-col justify-between h-full relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 backdrop-blur flex items-center justify-center font-bold text-lg text-white">RT</div>
            <div className="text-lg font-bold tracking-tight text-white">Rumah Tahsin Al Fatih</div>
          </div>
          <div>
            <BookOpenCheck className="w-14 h-14 text-white mb-6" strokeWidth={1.5} />
            <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-white">Sistem Akademik<br />& Keuangan</h2>
            <p className="mt-4 text-white/80 text-sm max-w-md leading-relaxed">Kelola data siswa, verifikasi pembayaran SPP, dan rekapitulasi laporan dengan satu antarmuka yang ergonomis.</p>
          </div>
          <div className="text-xs text-white/60 font-semibold tracking-wider uppercase">© 2026 Rumah Tahsin Al Fatih · Versi 1.0</div>
        </div>
      </div>
      {/* Right panel — container for form or loading spinner */}
      <div className="fixed right-0 top-0 bottom-0 w-[50vw] bg-card flex items-center justify-center shadow-[-10px_0_30px_rgba(0,0,0,0.1)] dark:shadow-[-10px_0_30px_rgba(0,0,0,0.4)]">
        {children}
      </div>
      {/* Middle divider */}
      <div className="fixed left-1/2 -translate-x-1/2 top-0 bottom-0 w-px bg-border/20 z-10" />
    </div>
  )
}
