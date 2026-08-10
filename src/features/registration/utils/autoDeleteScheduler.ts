/**
 * ARCHIVED UTILITY: Automatic Delete Manager for Registrations
 * 
 * Note: Automatic deletion logic is currently disabled in favor of 
 * strict manual deletion workflows. This module isolates the 
 * auto-deletion calculator and payload generator so it can be 
 * re-activated immediately whenever requested in future releases.
 */

export interface AutoDeleteSettings {
  deleteMode: "otomatis" | "manual"
  autoDeleteAt?: string | null
}

/**
 * Validates whether a registration record is eligible for automatic deletion.
 */
export function isEligibleForAutoDelete(
  deleteMode: string,
  autoDeleteAt?: string | null
): boolean {
  if (deleteMode !== "otomatis" || !autoDeleteAt) return false
  const targetDate = new Date(autoDeleteAt).getTime()
  const now = Date.now()
  return now >= targetDate
}

/**
 * Formats ISO string into local input datetime format.
 */
export function formatAutoDeleteDate(dateStr?: string | null): string {
  if (!dateStr) return ""
  try {
    return new Date(dateStr).toISOString().slice(0, 16)
  } catch {
    return ""
  }
}

/**
 * Prepares payload for updating deletion settings in registration API.
 */
export function prepareDeleteSettingsPayload(
  deleteMode: "otomatis" | "manual",
  autoDeleteAtStr?: string
): { delete_mode: "otomatis" | "manual"; auto_delete_at: string | null } {
  const formattedDate =
    deleteMode === "otomatis" && autoDeleteAtStr
      ? new Date(autoDeleteAtStr).toISOString()
      : null

  return {
    delete_mode: deleteMode,
    auto_delete_at: formattedDate,
  }
}
