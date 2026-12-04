"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

export type FilterValue = string | number | boolean
export type FilterRecord = Record<string, FilterValue>

type WidenFilterValue<V> = V extends string
  ? string
  : V extends number
    ? number
    : V extends boolean
      ? boolean
      : V

export type WidenedFilterRecord<T extends FilterRecord> = {
  [K in keyof T]: WidenFilterValue<T[K]>
}

const STORAGE_PREFIX = "sim_tahsin_page_filters:"
const LEGACY_STORAGE_PREFIX = "sim_tahsin_filters:"

// Registry listener per routeKey agar perubahan / reset pada rute aktif tersinkronisasi dengan cepat.
const routeListeners = new Map<string, Set<() => void>>()

function notifyRouteListeners(routeKey: string) {
  const listeners = routeListeners.get(routeKey)
  if (!listeners) return
  listeners.forEach((cb) => cb())
}

function subscribeRoute(routeKey: string, callback: () => void): () => void {
  let listeners = routeListeners.get(routeKey)
  if (!listeners) {
    listeners = new Set()
    routeListeners.set(routeKey, listeners)
  }
  listeners.add(callback)

  return () => {
    listeners?.delete(callback)
    if (listeners && listeners.size === 0) {
      routeListeners.delete(routeKey)
    }
  }
}

export function getFilterStorageKey(routeKey: string): string {
  return `${STORAGE_PREFIX}${routeKey}`
}


export function isPathWithinRouteScope(pathname: string, routeKey: string): boolean {
  if (!pathname || !routeKey) return false
  return pathname === routeKey || pathname.startsWith(`${routeKey}/`)
}

export function prunePersistedFiltersOutsideScope(currentPathname: string): void {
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
          notifyRouteListeners(savedRouteKey)
        }
      }
    }
  } catch {
    // Abaikan error quota / restricted browser mode
  }
}

/**
 * Hook global untuk DashboardLayout: membersihkan filter tersimpan milik halaman lain setiap kali rute berpindah.
 */
export function usePersistedFilterScopeGuard(pathname: string): void {
  React.useLayoutEffect(() => {
    prunePersistedFiltersOutsideScope(pathname)
  }, [pathname])
}

function coerceValue<V extends FilterValue>(raw: unknown, defaultVal: V): V {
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

function readStoredObject(routeKey: string): Record<string, unknown> {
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

function writeStateToStorage(
  routeKey: string,
  state: FilterRecord,
  defaults: FilterRecord
): void {
  if (typeof window === "undefined") return

  const keys = Object.keys(defaults)

  try {
    const currentStored = readStoredObject(routeKey)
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

function buildSnapshotObject<T extends FilterRecord>(
  routeKey: string,
  defaults: T,
  currentPathname: string
): WidenedFilterRecord<T> {
  if (typeof window === "undefined" || !isPathWithinRouteScope(currentPathname, routeKey)) {
    return { ...defaults } as unknown as WidenedFilterRecord<T>
  }

  const keys = Object.keys(defaults) as (keyof T & string)[]
  const next = { ...defaults } as Record<string, FilterValue>
  const stored = readStoredObject(routeKey)

  for (const key of keys) {
    if (key in stored) {
      next[key] = coerceValue(stored[key], defaults[key])
    }
  }
  return next as WidenedFilterRecord<T>
}

/**
 * Mengembalikan URL tujuan halaman daftar saat kembali dari halaman detail.
 * Filter tetap tersimpan terisolasi di sessionStorage scope rute aktif tanpa mencemari query string rute lain.
 */
export function getSavedRouteHref(routePath: string): string {
  return routePath
}

export interface UsePersistedFiltersOptions<T extends FilterRecord> {
  /** Path rute daftar sebagai namespace SSOT terisolasi, mis. "/registrants" atau "/groups" */
  routeKey: string
  /** Nilai default seluruh parameter filter & pagination */
  defaults: T
  /** Kunci pagination yang otomatis direset ke default saat filter non-UI berubah */
  pageKey?: keyof T & string
  /** Kunci yang tidak memicu reset pagination saat diubah (mis. viewMode, filtersOpen) */
  preservePageKeys?: (keyof T & string)[]
}

export function usePersistedFilters<T extends FilterRecord>({
  routeKey,
  defaults,
  pageKey,
  preservePageKeys = [],
}: UsePersistedFiltersOptions<T>) {
  const pathname = usePathname() || ""
  const defaultsJson = JSON.stringify(defaults)
  const stableDefaults = React.useMemo(() => JSON.parse(defaultsJson) as T, [defaultsJson])
  const preserveKeySet = React.useMemo(() => new Set<string>(preservePageKeys), [preservePageKeys])

  const getClientSnapshot = React.useCallback(() => {
    return JSON.stringify(buildSnapshotObject(routeKey, stableDefaults, pathname))
  }, [routeKey, stableDefaults, pathname])

  const getServerSnapshot = React.useCallback(() => defaultsJson, [defaultsJson])

  const subscribe = React.useCallback(
    (cb: () => void) => subscribeRoute(routeKey, cb),
    [routeKey]
  )

  const snapshotJson = React.useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)
  const filters = React.useMemo(
    () => JSON.parse(snapshotJson) as WidenedFilterRecord<T>,
    [snapshotJson]
  )

  const hasActiveFilters = React.useMemo(() => {
    const keys = Object.keys(stableDefaults) as (keyof T & string)[]
    return keys.some((key) => {
      if (key === pageKey || preserveKeySet.has(key)) return false
      return filters[key] !== stableDefaults[key]
    })
  }, [filters, stableDefaults, pageKey, preserveKeySet])

  const setFilter = React.useCallback(
    <K extends keyof T & string>(key: K, value: WidenedFilterRecord<T>[K]) => {
      const current = buildSnapshotObject(routeKey, stableDefaults, pathname)
      const next: WidenedFilterRecord<T> = { ...current, [key]: value }

      if (pageKey && key !== pageKey && !preserveKeySet.has(key)) {
        (next as FilterRecord)[pageKey] = stableDefaults[pageKey]
      }

      writeStateToStorage(routeKey, next, stableDefaults)
      notifyRouteListeners(routeKey)
    },
    [routeKey, stableDefaults, pathname, pageKey, preserveKeySet]
  )

  const setFilters = React.useCallback(
    (patch: Partial<WidenedFilterRecord<T>>, options?: { resetPage?: boolean }) => {
      const current = buildSnapshotObject(routeKey, stableDefaults, pathname)
      const next: WidenedFilterRecord<T> = { ...current, ...patch }
      const shouldResetPage = options?.resetPage ?? true

      if (shouldResetPage && pageKey && !(pageKey in patch)) {
        const changedMeaningfulFilter = Object.keys(patch).some(
          (k) => k !== pageKey && !preserveKeySet.has(k)
        )
        if (changedMeaningfulFilter) {
          (next as FilterRecord)[pageKey] = stableDefaults[pageKey]
        }
      }

      writeStateToStorage(routeKey, next, stableDefaults)
      notifyRouteListeners(routeKey)
    },
    [routeKey, stableDefaults, pathname, pageKey, preserveKeySet]
  )

  const resetFilters = React.useCallback(() => {
    writeStateToStorage(routeKey, stableDefaults, stableDefaults)
    notifyRouteListeners(routeKey)
  }, [routeKey, stableDefaults])

  return {
    filters,
    setFilter,
    setFilters,
    resetFilters,
    hasActiveFilters,
  }
}
