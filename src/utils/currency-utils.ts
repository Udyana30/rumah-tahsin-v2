export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value)
}

export function formatRupiahShort(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000
    const formatted = Number.isInteger(jt) ? jt.toString() : parseFloat(jt.toFixed(2)).toString()
    return `Rp ${formatted}Jt`
  }
  if (value >= 1_000) {
    const rb = value / 1_000
    const formatted = Number.isInteger(rb) ? rb.toString() : parseFloat(rb.toFixed(2)).toString()
    return `Rp ${formatted}Rb`
  }
  return `Rp ${value}`
}
