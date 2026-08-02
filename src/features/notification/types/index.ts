export interface PushSubscriptionKeys {
  p256dh: string
  auth: string
}

export interface PushSubscriptionData {
  endpoint: string
  keys: PushSubscriptionKeys
}

export interface NotificationStatus {
  isSupported: boolean
  permission: NotificationPermission | 'default' | 'granted' | 'denied'
  isSubscribed: boolean
  isLoading: boolean
  error: string | null
}
