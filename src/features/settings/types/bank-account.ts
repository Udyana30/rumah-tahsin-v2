export interface BankAccount {
  id?: string
  type?: "bank" | "qris" | string
  bank: string
  noRekening: string
  atasNama: string
  imageUrl?: string | null
  color?: string | null
  isActive?: boolean
}

export interface CardColorTheme {
  id: string
  label: string
  light: string
  dark: string
}

export const CARD_COLORS: CardColorTheme[] = [
  {
    id: "default",
    label: "Default Dark",
    light: "from-slate-700 via-slate-800 to-slate-900",
    dark: "from-slate-600 via-slate-700 to-slate-800",
  },
  {
    id: "ocean",
    label: "Ocean Blue",
    light: "from-blue-600 via-cyan-600 to-teal-700",
    dark: "from-blue-500 via-cyan-500 to-teal-600",
  },
  {
    id: "rose",
    label: "Rose Velvet",
    light: "from-rose-500 via-pink-600 to-fuchsia-700",
    dark: "from-rose-400 via-pink-500 to-fuchsia-600",
  },
  {
    id: "sunset",
    label: "Sunset Gold",
    light: "from-orange-500 via-amber-500 to-yellow-600",
    dark: "from-orange-400 via-amber-400 to-yellow-500",
  },
  {
    id: "forest",
    label: "Forest Emerald",
    light: "from-emerald-600 via-green-600 to-teal-700",
    dark: "from-emerald-500 via-green-500 to-teal-600",
  },
  {
    id: "violet",
    label: "Violet Deep",
    light: "from-violet-600 via-purple-600 to-indigo-700",
    dark: "from-violet-500 via-purple-500 to-indigo-600",
  },
  {
    id: "glass",
    label: "Glassmorphic",
    light: "from-slate-800/80 via-slate-900/80 to-black/80 backdrop-blur-md border border-white/20",
    dark: "from-slate-900/90 via-black/90 to-black backdrop-blur-md border border-white/10",
  },
]

export function getCardGradient(colorId: string | null | undefined, isDark: boolean): string {
  const theme = CARD_COLORS.find((c) => c.id === colorId) ?? CARD_COLORS[0]
  return isDark ? theme.dark : theme.light
}
