"use client"

import * as React from "react"

/**
 * Enterprise-grade custom hook for URL + LocalStorage synchronized state with Cross-Tab Listener.
 *
 * Priority Resolution:
 * 1. URL Query Search Parameter (`?key=val`) -> High priority (Deep Linking)
 * 2. LocalStorage (`sim_tahsin_<key>`) -> Fallback priority (Session Persistence)
 * 3. Default Value -> Initial Fallback
 *
 * @param key The state key (e.g. 'tab', 'mode')
 * @param defaultValue Default value if no URL or localStorage value exists
 * @param validValues Optional array of valid literal values for runtime type safety
 */
export function usePersistedQueryState<T extends string>(
  key: string,
  defaultValue: T,
  validValues?: readonly T[]
): [T, (val: T) => void] {
  const storageKey = `sim_tahsin_${key}`

  // Helper to extract valid value from URL or localStorage
  const getInitialValue = React.useCallback((): T => {
    if (typeof window === "undefined") return defaultValue

    try {
      // 1. URL search param check
      const params = new URLSearchParams(window.location.search)
      const urlVal = params.get(key) as T
      if (urlVal && (!validValues || validValues.includes(urlVal))) {
        return urlVal
      }

      // 2. LocalStorage check
      const saved = localStorage.getItem(storageKey) as T
      if (saved && (!validValues || validValues.includes(saved))) {
        return saved
      }
    } catch {
      // Ignore security/privacy errors in restricted browser modes
    }

    return defaultValue
  }, [key, storageKey, defaultValue, validValues])

  const [state, setState] = React.useState<T>(getInitialValue)

  // Sync state if URL changes (e.g. browser Back / Forward navigation)
  React.useEffect(() => {
    const handlePopState = () => {
      const currentVal = getInitialValue()
      setState(currentVal)
    }

    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [getInitialValue])

  // Cross-Tab Synchronization (Observer for other open tabs)
  React.useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === storageKey && e.newValue) {
        const newVal = e.newValue as T
        if (!validValues || validValues.includes(newVal)) {
          setState(newVal)
        }
      }
    }

    window.addEventListener("storage", handleStorageChange)
    return () => window.removeEventListener("storage", handleStorageChange)
  }, [storageKey, validValues])

  // Setter that updates React state, LocalStorage, and URL SearchParams atomically
  const setPersistedState = React.useCallback(
    (newValue: T) => {
      if (validValues && !validValues.includes(newValue)) return

      setState(newValue)

      if (typeof window !== "undefined") {
        try {
          // Persist to LocalStorage
          localStorage.setItem(storageKey, newValue)

          // Sync to URL SearchParams seamlessly without page reload
          const params = new URLSearchParams(window.location.search)
          if (params.get(key) !== newValue) {
            params.set(key, newValue)
            window.history.replaceState(null, "", `?${params.toString()}`)
          }
        } catch {
          // Fail gracefully in restricted environments
        }
      }
    },
    [key, storageKey, validValues]
  )

  return [state, setPersistedState]
}
