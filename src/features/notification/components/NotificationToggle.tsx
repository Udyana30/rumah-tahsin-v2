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

  if (!isSupported) {
    return (
      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-sm">
        ⚠️ Browser Anda tidak mendukung Web Push Notification.
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white dark:bg-[#121620] border border-gray-200/60 dark:border-white/10 shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] transition-all">
        <div className="flex items-center gap-4">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition-all ${
              isSubscribed
                ? 'bg-pink-500/10 text-pink-500 shadow-[inset_2px_2px_4px_#cfd4df,inset_-2px_-2px_4px_#ffffff] dark:shadow-[inset_2px_2px_4px_#0a0d13,inset_-2px_-2px_4px_#1e2433]'
                : 'bg-gray-100 dark:bg-slate-800 text-gray-400 shadow-[4px_4px_8px_#cfd4df,-4px_-4px_8px_#ffffff] dark:shadow-[4px_4px_8px_#0a0d13,-4px_-4px_8px_#1e2433]'
            }`}
          >
            {isSubscribed ? '🔔' : '🔕'}
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-base">
              Notifikasi Pembayaran Real-Time
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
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
              className="px-3.5 py-2 text-xs font-semibold rounded-xl text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 active:translate-y-[1px] active:scale-[0.98] shadow-[4px_4px_8px_#cfd4df,-4px_-4px_8px_#ffffff] dark:shadow-[4px_4px_8px_#0a0d13,-4px_-4px_8px_#1e2433] transition-all disabled:opacity-50"
            >
              🧪 Tes Notifikasi
            </button>
          )}

          <button
            type="button"
            onClick={handleToggle}
            disabled={isLoading}
            className={`relative inline-flex h-7 w-14 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              isSubscribed
                ? 'bg-pink-500 shadow-[inset_2px_2px_4px_rgba(0,0,0,0.2)]'
                : 'bg-gray-300 dark:bg-slate-700 shadow-[inset_2px_2px_4px_#cfd4df,inset_-2px_-2px_4px_#ffffff] dark:shadow-[inset_2px_2px_4px_#0a0d13,inset_-2px_-2px_4px_#1e2433]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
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
