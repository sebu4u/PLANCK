export function getRecentClassroom(userId: string): string | null {
  try {
    return window.localStorage.getItem(`planck:last-classroom:${userId}`)
  } catch {
    return null
  }
}

export function rememberClassroom(userId: string, classroomId: string) {
  try {
    window.localStorage.setItem(`planck:last-classroom:${userId}`, classroomId)
  } catch {
    // Classroom navigation also works when browser storage is unavailable.
  }
}
