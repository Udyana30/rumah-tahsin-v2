'use client'

import React from 'react'
import { usePushNotification } from '../hooks/usePushNotification'

interface NotificationToggleProps {
  showTestButton?: boolean
  className?: string
}

export const NotificationToggle: React.FC<NotificationToggleProps> = ({
  showTestButton = true,
  className = '',
}) => {
  const {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    error,
    subscribe,
    unsubscribe,
    triggerTest,
  } = usePushNotification()

  const handleToggle = async () => {
    if (isSubscribed) {
      await unsubscribe()
    } else {
      await subscribe()
    }
  }

  if (!isSupported && !isLoading) {
    return (
      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-sm">
        ⚠️ Browser Anda tidak mendukung Web Push Notification.
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-card border border-border/60 shadow-sm transition-all duration-300">
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-all ${
              isSubscribed
                ? 'bg-pink-500/10 text-pink-500 border border-pink-500/20'
                : 'bg-muted text-muted-foreground border border-border/40'
            }`}
          >
            {isSubscribed ? '🔔' : '🔕'}
          </div>
          <div>
            <h4 className="font-semibold text-foreground text-base">
              Notifikasi Pembayaran Real-Time
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isSubscribed
                ? 'Aktif! Pop-up pembayaran SPP & pendaftar akan otomatis muncul di HP/Laptop ini.'
                : 'Aktifkan agar notifikasi transaksi langsung muncul di layar meskipun tab web ditutup.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {showTestButton && isSubscribed && (
            <button
              type="button"
              onClick={() => triggerTest()}
              disabled={isLoading}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl text-foreground bg-muted hover:bg-muted/80 border border-border/60 transition-all disabled:opacity-50 cursor-pointer"
            >
              🧪 Tes Notifikasi
            </button>
          )}

          <button
            type="button"
            onClick={handleToggle}
            disabled={isLoading}
            className={`relative inline-flex h-7 w-14 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent focus:outline-none ${
              isLoading ? "" : "transition-colors duration-200 ease-in-out"
            } ${
              isSubscribed
                ? 'bg-pink-500 shadow-xs'
                : 'bg-muted border-border/60'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white dark:bg-slate-200 shadow-md ring-0 ${
                isLoading ? "" : "transition duration-200 ease-in-out"
              } ${
                isSubscribed ? 'translate-x-7' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {permission === 'denied' && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
          <span>🚫</span>
          <span>
            Izin notifikasi ditolak oleh browser. Silakan klik ikon gembok di address bar browser Anda dan ubah notifikasi ke <strong>"Allow/Izinkan"</strong>.
          </span>
        </div>
      )}

      {error && permission !== 'denied' && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-2">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}
    </div>
  )
}
