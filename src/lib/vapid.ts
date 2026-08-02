import webpush from 'web-push'

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
const privateKey = process.env.VAPID_PRIVATE_KEY
const subject = process.env.VAPID_SUBJECT || 'mailto:admin@rumahtahsin.com'

if (publicKey && privateKey) {
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey)
  } catch (error) {
    console.error('Failed to configure VAPID details:', error)
  }
} else {
  console.warn('⚠️ VAPID keys are missing from environment variables.')
}

export { webpush }
