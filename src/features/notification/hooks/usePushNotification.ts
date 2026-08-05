'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  subscribePushNotification,
  unsubscribePushNotification,
  sendTestNotification,
} from '../services/notification.api'
import { NotificationStatus } from '../types'

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export function usePushNotification() {
  const isSupportedSync =
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window

  const isGrantedSync =
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "granted"

  const [status, setStatus] = useState<NotificationStatus>({
    isSupported: isSupportedSync,
    permission: typeof window !== "undefined" && "Notification" in window ? Notification.permission : "default",
    isSubscribed: isGrantedSync,
    isLoading: true,
    error: null,
  })

  // Periksa dukungan browser & status registrasi saat mount
  const checkSubscription = useCallback(async () => {
    if (typeof window === 'undefined') return

    const supported =
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window

    if (!supported) {
      setStatus((prev) => ({
        ...prev,
        isSupported: false,
        isLoading: false,
        error: 'Browser Anda tidak mendukung Web Push Notification.',
      }))
      return
    }

    const currentPermission = Notification.permission

    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js')
      let existingSub: PushSubscription | null = null

      if (registration) {
        existingSub = await registration.pushManager.getSubscription()
      }

      setStatus({
        isSupported: true,
        permission: currentPermission,
        isSubscribed: !!existingSub,
        isLoading: false,
        error: null,
      })
    } catch (err: any) {
      console.error('Error checking push subscription:', err)
      setStatus({
        isSupported: true,
        permission: currentPermission,
        isSubscribed: false,
        isLoading: false,
        error: err?.message || 'Gagal mengecek status notifikasi',
      })
    }
  }, [])

  useEffect(() => {
    checkSubscription()
  }, [checkSubscription])

  // Mengaktifkan notifikasi push
  const subscribe = async () => {
    setStatus((prev) => ({ ...prev, isLoading: true, error: null }))

    try {
      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      if (!vapidPublicKey) {
        throw new Error('VAPID Public Key belum dikonfigurasi di environment server.')
      }

      // Request Izin Browser
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        throw new Error('Izin notifikasi ditolak oleh pengguna pada browser.')
      }

      // Registrasi Service Worker public/sw.js
      const registration = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready

      const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey)

      // Subscribe ke PushManager
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey,
      })

      // Simpan subscription ke database backend
      await subscribePushNotification(subscription)

      setStatus({
        isSupported: true,
        permission: 'granted',
        isSubscribed: true,
        isLoading: false,
        error: null,
      })

      return true
    } catch (err: any) {
      console.error('Error subscribing to push:', err)
      setStatus((prev) => ({
        ...prev,
        isLoading: false,
        error: err?.message || 'Gagal mengaktifkan notifikasi.',
      }))
      return false
    }
  }

  // Mematikan notifikasi push
  const unsubscribe = async () => {
    setStatus((prev) => ({ ...prev, isLoading: true, error: null }))

    try {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js')
      if (registration) {
        const subscription = await registration.pushManager.getSubscription()
        if (subscription) {
          await unsubscribePushNotification(subscription.endpoint)
          await subscription.unsubscribe()
        }
      }

      setStatus((prev) => ({
        ...prev,
        isSubscribed: false,
        isLoading: false,
        error: null,
      }))

      return true
    } catch (err: any) {
      console.error('Error unsubscribing push:', err)
      setStatus((prev) => ({
        ...prev,
        isLoading: false,
        error: err?.message || 'Gagal mematikan notifikasi.',
      }))
      return false
    }
  }

  // Pengujian kirim notifikasi
  const triggerTest = async () => {
    try {
      await sendTestNotification()
      return true
    } catch (err: any) {
      setStatus((prev) => ({ ...prev, error: err?.message || 'Gagal tes kirim notifikasi' }))
      return false
    }
  }

  return {
    ...status,
    subscribe,
    unsubscribe,
    triggerTest,
    refetch: checkSubscription,
  }
}
