export const PLANCK_PATH_KEY_EARNED_EVENT = "planck:path-key-earned"
export const PLANCK_PATH_KEYS_CHANGED_EVENT = "planck:path-keys-changed"

const DASHBOARD_PATHS_STALE_KEY = "planck_dashboard_paths_stale"
const DASHBOARD_SESSION_CACHE_PREFIX = "dashboard_cache_v3_"

let learningPathUnlockEpoch = 0

export function readLearningPathUnlockEpoch(): number {
  return learningPathUnlockEpoch
}

export function readLearningPathUnlocksStaleToken(): string | null {
  if (typeof window === "undefined") return null
  try {
    return sessionStorage.getItem(DASHBOARD_PATHS_STALE_KEY)
  } catch {
    return null
  }
}

export function clearLearningPathUnlocksStaleToken(expected: string | null) {
  if (typeof window === "undefined") return
  try {
    if (sessionStorage.getItem(DASHBOARD_PATHS_STALE_KEY) === expected) {
      sessionStorage.removeItem(DASHBOARD_PATHS_STALE_KEY)
    }
  } catch {
    // Ignore storage errors.
  }
}

/** Drop the cached dashboard snapshot and tell open views that unlocks changed. */
export function markLearningPathUnlocksChanged() {
  learningPathUnlockEpoch += 1
  if (typeof window === "undefined") return
  try {
    sessionStorage.setItem(DASHBOARD_PATHS_STALE_KEY, String(Date.now()))
    const keysToRemove: string[] = []
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index)
      if (key?.startsWith(DASHBOARD_SESSION_CACHE_PREFIX)) keysToRemove.push(key)
    }
    for (const key of keysToRemove) sessionStorage.removeItem(key)
  } catch {
    // Ignore storage errors.
  }
  window.dispatchEvent(new CustomEvent(PLANCK_PATH_KEYS_CHANGED_EVENT))
}
