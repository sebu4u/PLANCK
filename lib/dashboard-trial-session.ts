import type { User } from "@supabase/supabase-js"

const repeatDelay = 10 * 60 * 1000

export function trialSession(user: Pick<User, "id" | "last_sign_in_at">) {
  const name = `planck_trial_${user.id}`
  const login = encodeURIComponent(user.last_sign_in_at ?? "session")
  const historyKey = `${name}_displayed`

  function write(value: string) {
    document.cookie = `${name}=${value}; Path=/; SameSite=Lax`
  }

  function currentVisit() {
    return document.cookie.split(/;\s*/).find(item => item.startsWith(name + "="))?.slice(name.length + 1)
  }

  return {
    // Registration and ineligible accounts skip the entire session.
    markSeen() {
      write(login)
    },
    canShow() {
      const value = currentVisit()
      if (value === login) return false
      if (!value?.startsWith(login + ".")) return true
      return Date.now() - Number(value.slice(login.length + 1)) >= repeatDelay
    },
    recordDisplay() {
      const secondVisit = currentVisit()?.startsWith(login + ".") ?? false
      write(secondVisit ? login : `${login}.${Date.now()}`)
      try {
        const returning = secondVisit || localStorage.getItem(historyKey) === "1"
        localStorage.setItem(historyKey, "1")
        return returning
      } catch {
        return secondVisit
      }
    },
  }
}
