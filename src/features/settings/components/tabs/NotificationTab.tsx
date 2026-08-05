"use client"

import React from "react"
import { Bell, Smartphone, Laptop } from "lucide-react"
import { NotificationToggle } from "@/features/notification"

export function NotificationTab() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
          <Bell className="w-5 h-5 text-primary" />
          Pengaturan Notifikasi Real-Time
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Dapatkan pemberitahuan otomatis di layar HP dan Laptop Anda setiap kali ada transaksi pembayaran SPP atau pendaftar santri baru.
        </p>
      </div>

      <div className="border-t border-border/10 pt-4">
        <NotificationToggle showTestButton={true} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div className="p-4 rounded-xl bg-card border border-border/50 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Laptop className="w-4 h-4 text-primary" />
            Notifikasi Komputer / Laptop
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Notifikasi akan muncul di sudut layar Windows / macOS sebagai sistem pop-up native meskipun browser minimized atau tab ditutup.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-card border border-border/50 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-sm text-foreground">
            <Smartphone className="w-4 h-4 text-pink-500" />
            Notifikasi Handphone (Android & iOS)
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Pastikan izin notifikasi diizinkan pada browser HP Anda. Untuk pengguna HP Xiaomi/Oppo, matikan pembatasan baterai pada aplikasi Chrome.
          </p>
        </div>
      </div>


    </div>
  )
}
