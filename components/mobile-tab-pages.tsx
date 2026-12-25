"use client"

import { quickAuth } from "@/lib/guest-mode"
import { Activity, createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { MOBILE_BOTTOM_NAV_ITEMS } from "@/lib/mobile-app-nav"

type Slot = { href: string; content: ReactNode }
const Register = createContext<((slot: Slot) => void) | null>(null)
const Restoring = createContext(false)

// Keep the router in charge of the URL, auth guards and fresh server props.
// Only the five student tab roots share a mounted view across navigations.
export function MobileTabPages({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { user, isStudent, needsOnboarding, profileSyncedUserId } = useAuth()
  // Switching to the cached tab tree remounts a running test. Defer until navigation.
  const resume = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (quickAuth && user) resume.current = pathname
    else if (!user || resume.current !== pathname) resume.current = null
  }, [pathname, user])
  const [mobile, setMobile] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 947px)").matches)
  useLayoutEffect(() => {
    const media = window.matchMedia("(max-width: 947px)")
    const update = () => setMobile(media.matches)
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])

  if (quickAuth || resume.current === pathname || !mobile || !user || !isStudent || needsOnboarding || profileSyncedUserId !== user.id ||
      !MOBILE_BOTTOM_NAV_ITEMS.some(item => item.href === pathname)) return children

  return <TabViews key={user.id} pathname={pathname}>{children}</TabViews>
}

function TabViews({ pathname, children }: { pathname: string; children: ReactNode }) {
  const [views, setViews] = useState<Record<string, ReactNode>>({})
  const register = useCallback(({ href, content }: Slot) => {
    setViews(old => old[href] === content ? old : { ...old, [href]: content })
  }, [])
  const ready = Boolean(views[pathname])

  return (
    <>
      <Register.Provider value={register}>
        <Restoring.Provider value={ready}>
          {/* Keep the router mounted for streamed updates, but remove its
              full-height layouts from flow as soon as the tab owns the page. */}
          <div style={{ display: ready ? "none" : "contents" }} data-tab-route={ready ? "ready" : "loading"}>
            {children}
          </div>
        </Restoring.Provider>
      </Register.Provider>
      {Object.entries(views).map(([href, content]) => (
        <Activity key={href} mode={href === pathname ? "visible" : "hidden"}>
          <TabView href={href}>{content}</TabView>
        </Activity>
      ))}
    </>
  )
}

function TabView({ href, children }: { href: string; children: ReactNode }) {
  const view = useRef<HTMLDivElement>(null)
  const visited = useRef(false)
  useLayoutEffect(() => {
    // Revealing display:none restarts CSS entrance animations. Finish only
    // those already present on return, leaving later path changes animated.
    if (visited.current) {
      for (const animation of view.current?.getAnimations?.({ subtree: true }) ?? []) {
        if ("animationName" in animation && /fadeInUp|slideDown|lessonPop/.test(String(animation.animationName))) {
          animation.finish()
        }
      }
    }
    visited.current = true
  }, [])
  return <div ref={view} className="contents" data-tab-view={href}>{children}</div>
}

// Register only confirmed page content. Streaming fallbacks must never replace it.
export function MobileTabPage({ href, children }: { href: string; children: ReactNode }) {
  const register = useContext(Register)
  useLayoutEffect(() => {
    register?.({ href, content: children })
  }, [register, href, children])
  return register ? null : children
}

export function MobileTabLoading({ children }: { children: ReactNode }) {
  return useContext(Restoring) ? null : children
}
