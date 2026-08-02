export function normalizePhoneToWA(phone: string): string {
  return phone.replace(/[^0-9]/g, "").replace(/^0/, "62")
}

export function openWhatsAppChat(phone: string, message: string) {
  const normalized = normalizePhoneToWA(phone)
  window.open(`https://wa.me/${normalized}?text=${encodeURIComponent(message)}`, "_blank")
}
