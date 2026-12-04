/**
 * Pure SSOT utilities for scoped per-route filter persistence in sessionStorage.
 * Separated from React/Next.js hooks for SRP and direct unit testability.
 */

export type FilterValue = string | number | boolean
export type FilterRecord = Record<string, FilterValue>

export const STORAGE_PREFIX = "sim_tahsin_page_filters:"
export const LEGACY_STORAGE_PREFIX = "sim_tahsin_filters:"

export function getFilterStorageKey(routeKey: string): string {
  return `${STORAGE_PREFIX}${routeKey}`
}

function normalizeRoutePath(path: string): string {
  if (!path) return ""
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path
}

/**
 * Menentukan apakah `pathname` saat ini masih berada di dalam lingkup modul `routeKey`.
 * Contoh: "/registrants" dan "/registrants/abc-123" berada dalam scope "/registrants",
 * sedangkan "/groups", "/students", atau "/" TIDAK termasuk scope "/registrants".
 */
export function isPathWithinRouteScope(pathname: string, routeKey: string): boolean {
  const normPath = normalizeRoutePath(pathname)
  const normKey = normalizeRoutePath(routeKey)
  if (!normPath || !normKey) return false
  return normPath === normKey || normPath.startsWith(`${normKey}/`)
}

/**
 * Menghapus semua state filter rute lain dari sessionStorage saat user berpindah ke halaman di luar scope-nya.
 * Dengan cara ini:
 * - Filter hanya bertahan saat masuk ke sub-halaman detail dan kembali ke halaman yang sama.
 * - Pindah ke menu/halaman lain otomatis membersihkan filter halaman sebelumnya & mencegah value bocor antar halaman.
 */
export function prunePersistedFiltersOutsideScope(
  currentPathname: string,
  onPrunedRoute?: (routeKey: string) => void
): void {
  if (typeof window === "undefined" || !currentPathname) return

  try {
    const keysToCheck: string[] = []
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i)
      if (k) keysToCheck.push(k)
    }

    for (const fullKey of keysToCheck) {
      if (fullKey.startsWith(LEGACY_STORAGE_PREFIX)) {
        window.sessionStorage.removeItem(fullKey)
        continue
      }

      if (fullKey.startsWith(STORAGE_PREFIX)) {
        const savedRouteKey = fullKey.slice(STORAGE_PREFIX.length)
        if (!isPathWithinRouteScope(currentPathname, savedRouteKey)) {
          window.sessionStorage.removeItem(fullKey)
          onPrunedRoute?.(savedRouteKey)
        }
      }
    }
  } catch {
    // Abaikan error quota / restricted browser mode
  }
}

export function coerceFilterValue<V extends FilterValue>(raw: unknown, defaultVal: V): V {
  if (typeof defaultVal === "number") {
    const parsed = typeof raw === "number" ? raw : Number(raw)
    if (!Number.isFinite(parsed) || parsed < 1) return defaultVal
    return Math.trunc(parsed) as V
  }
  if (typeof defaultVal === "boolean") {
    if (typeof raw === "boolean") return raw as V
    if (raw === "true" || raw === "1") return true as V
    if (raw === "false" || raw === "0") return false as V
    return defaultVal
  }
  return (raw === null || raw === undefined ? defaultVal : String(raw)) as V
}

export function readStoredFilterObject(routeKey: string): Record<string, unknown> {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.sessionStorage.getItem(getFilterStorageKey(routeKey))
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

export function writeFilterStateToStorage(
  routeKey: string,
  state: FilterRecord,
  defaults: FilterRecord
): void {
  if (typeof window === "undefined") return

  const keys = Object.keys(defaults)

  try {
    const currentStored = readStoredFilterObject(routeKey)
    for (const key of keys) {
      if (state[key] === defaults[key]) {
        delete currentStored[key]
      } else {
        currentStored[key] = state[key]
      }
    }

    if (Object.keys(currentStored).length === 0) {
      window.sessionStorage.removeItem(getFilterStorageKey(routeKey))
    } else {
      window.sessionStorage.setItem(getFilterStorageKey(routeKey), JSON.stringify(currentStored))
    }
  } catch {
    // Abaikan error quota / private mode
  }
}

export function buildScopedFilterSnapshot<T extends FilterRecord>(
  routeKey: string,
  defaults: T,
  currentPathname: string
): T {
  const next = { ...defaults }
  if (typeof window === "undefined" || !isPathWithinRouteScope(currentPathname, routeKey)) {
    return next
  }

  const keys = Object.keys(defaults) as (keyof T & string)[]
  const stored = readStoredFilterObject(routeKey)

  for (const key of keys) {
    if (key in stored) {
      next[key] = coerceFilterValue(stored[key], defaults[key])
    }
  }
  return next
}

/**
 * Mengembalikan URL tujuan halaman daftar saat kembali dari halaman detail.
 * Filter tetap tersimpan terisolasi di sessionStorage scope rute aktif tanpa mencemari query string rute lain.
 */
export function getSavedRouteHref(routePath: string): string {
  return routePath
}
