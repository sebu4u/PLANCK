"use client"

import { useEffect, useLayoutEffect, useState } from "react"
import dynamic from "next/dynamic"
import styles from "./mobile-bottom-nav.module.css"
import { mobilePage, mobileInsightPages } from "@/lib/mobile-insight"
import { PROBLEMS_BG_AVATAR_SRC } from "@/lib/planck-catalog-avatar"
import Image from "next/image"
import Link, { useLinkStatus } from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { createPortal } from "react-dom"
import type { LucideIcon } from "lucide-react"
import { LogOut, MessageSquare, Settings, Sparkles, User } from "lucide-react"
import { PRESS_SHRINK_CLASS, PRESS_SHRINK_STRONG_CLASS } from "@/lib/press-shrink"
import { cn } from "@/lib/utils"
import {
  shouldShowMobileBottomNav,
  MOBILE_BOTTOM_NAV_HEIGHT,
  MOBILE_BOTTOM_NAV_ITEMS,
  MOBILE_BOTTOM_NAV_PARENT_ITEMS,
  MOBILE_BOTTOM_NAV_TEACHER_ITEMS,
} from "@/lib/mobile-app-nav"
import { isInformaticaProblemDetailRoute } from "@/lib/planckcode-shell-routes"
import { PRODUCT_GUIDE_ANCHOR_ATTR } from "@/lib/product-guide/dom"
import { useAuth } from "@/components/auth-provider"
import { CosmeticsAvatarFrame } from "@/components/planckpass/cosmetics-avatar-frame"
import { useEquippedCosmetics } from "@/components/planckpass/planckpass-inventory"
import { MobileTabPreview } from "./mobile-tab-preview"
import { useMobileTabSwipe } from "@/hooks/use-mobile-tab-swipe"
import { useToast } from "@/hooks/use-toast"

const MobileInsight = dynamic(() => import("./mobile-insight"), { ssr: false })

const PROFILE_MENU_ITEMS: Array<{
  id: string
  label: string
  icon: LucideIcon
  href: string | null
  danger?: boolean
}> = [
  { id: "profil", label: "Profil", icon: User, href: "/profil" },
  { id: "setari", label: "Setari", icon: Settings, href: "/profil?setari=1" },
  { id: "premium", label: "Premium", icon: Sparkles, href: "/abonament" },
  { id: "feedback", label: "Feedback", icon: MessageSquare, href: "/contact" },
  { id: "logout", label: "Deconecteaza-te", icon: LogOut, href: null, danger: true },
]

export type MobileBottomNavVariant = "light" | "dark"

interface MobileBottomNavProps {
  variant?: MobileBottomNavVariant
}

// Keep the same indicator mounted across route loading boundaries.
export function MobileBottomNavShell() {
  const pathname = usePathname()
  const { user } = useAuth()
  if (!shouldShowMobileBottomNav(pathname, Boolean(user))) return null
  return <MobileBottomNav variant={isInformaticaProblemDetailRoute(pathname) ? "dark" : "light"} />
}

function PendingTab({ index, setPending }: {
  index: number
  setPending: React.Dispatch<React.SetStateAction<number | null>>
}) {
  const { pending } = useLinkStatus()
  useLayoutEffect(() => {
    if (!pending) return
    setPending(index)
    return () => setPending(current => current === index ? null : current)
  }, [pending, index, setPending])
  return null
}

export function MobileBottomNav({ variant = "light" }: MobileBottomNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { isTeacher, isParent, logout, profile, user } = useAuth()
  const cosmetics = useEquippedCosmetics()
  const { toast } = useToast()
  const [pendingIndex, setPendingIndex] = useState<number | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [compact, setCompact] = useState(false)
  const [insightOpen, setInsightOpen] = useState(false)
  const [insightLoaded, setInsightLoaded] = useState(false)
  const page = user && !isTeacher && !isParent ? mobilePage(pathname) : null
  const isDark = variant === "dark"

  const navItems = isTeacher
    ? MOBILE_BOTTOM_NAV_TEACHER_ITEMS
    : isParent
      ? MOBILE_BOTTOM_NAV_PARENT_ITEMS
      : MOBILE_BOTTOM_NAV_ITEMS

  const swipe = useMobileTabSwipe(navItems, pathname, !menuOpen && !insightOpen && pendingIndex === null, user?.id)

  const selectedIndex = menuOpen
    ? navItems.findIndex(item => item.href === "/profil")
    : pendingIndex ?? swipe.destination ?? navItems.findIndex(item => item.isActive(pathname))
  const violet = navItems[selectedIndex]?.href === "/dashboard" && !isTeacher && !isParent

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    setMenuOpen(false)
    setInsightOpen(false)

    const mobile = window.matchMedia("(max-width: 947px)")
    // Some pages scroll inside their own panel instead of the document.
    const positions = new WeakMap<Element, number>()
    const onScroll = (event: Event) => {
      if (event.target instanceof Element && event.target.closest("[data-insight-sheet]")) return
      const panel = event.target === document ? document.scrollingElement : event.target
      if (!(panel instanceof Element) || panel.scrollHeight <= panel.clientHeight) return

      // Clamp elastic overscroll and accumulate small movements to avoid flicker.
      const y = Math.max(0, Math.min(panel.scrollTop, panel.scrollHeight - panel.clientHeight))
      const previous = positions.get(panel) ?? 0
      if (y > 0 && Math.abs(y - previous) < 8) return
      positions.set(panel, y)
      setCompact(y > previous)
    }

    const syncViewport = () => {
      if (!mobile.matches) setInsightOpen(false)
      document.removeEventListener("scroll", onScroll, true)
      setCompact(false)
      if (mobile.matches) {
        document.addEventListener("scroll", onScroll, { capture: true, passive: true })
      }
    }
    syncViewport()
    mobile.addEventListener("change", syncViewport)
    return () => {
      mobile.removeEventListener("change", syncViewport)
      document.removeEventListener("scroll", onScroll, true)
    }
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }

    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [menuOpen])

  const handleLogout = async () => {
    setMenuOpen(false)
    await logout()
    toast({ title: "Te-ai delogat cu succes!" })
    router.push("/")
  }

  const profileMenu =
    mounted && menuOpen
      ? createPortal(
          <div className="fixed inset-0 z-[560] burger:hidden" role="presentation">
            <button
              type="button"
              aria-label="Închide meniul"
              className="absolute inset-0"
              onClick={() => setMenuOpen(false)}
            />
            <div
              role="menu"
              aria-label="Meniu profil"
              className="absolute right-3 w-[13.5rem] animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 duration-150"
              style={{
                bottom: `calc(${MOBILE_BOTTOM_NAV_HEIGHT} + env(safe-area-inset-bottom, 0px) + 0.5rem)`,
              }}
            >
              <div
                className={cn(
                  "overflow-hidden rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.14)]",
                  isDark
                    ? "border border-white/10 bg-[#181818]"
                    : "border border-[#e8eaed] bg-white",
                )}
              >
                {PROFILE_MENU_ITEMS.map((item) => {
                  const Icon = item.icon
                  const itemClass = cn(
                    PRESS_SHRINK_CLASS,
                    "flex w-full items-center gap-2.5 px-3.5 py-3 text-left text-[13px] font-medium transition-colors last:border-b-0",
                    isDark ? "border-b border-white/10" : "border-b border-[#f0f1f3]",
                    item.danger
                      ? isDark
                        ? "text-red-400 active:bg-red-500/10"
                        : "text-red-600 active:bg-red-50"
                      : isDark
                        ? "text-white/85 active:bg-white/10"
                        : "text-[#191919] active:bg-[#f5f6f8]",
                  )

                  if (item.href) {
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={itemClass}
                      >
                        <Icon className="h-4 w-4 shrink-0 stroke-[1.75] text-current opacity-70" aria-hidden />
                        <span>{item.label}</span>
                      </Link>
                    )
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className={itemClass}
                    >
                      <Icon className="h-4 w-4 shrink-0 stroke-[1.75] text-current opacity-70" aria-hidden />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <>
      {page && user && insightLoaded && (
        <MobileInsight key={user.id} page={page} open={insightOpen} onOpenChange={setInsightOpen}
          name={profile?.nickname || profile?.name?.split(" ")[0] || ""} />
      )}
      <div ref={swipe.panel} className={styles.preview} aria-hidden="true" inert hidden>
        <div ref={swipe.snapshotHost} className="contents" />
        {swipe.preview && <MobileTabPreview item={swipe.preview} />}
      </div>
      <div className={styles.dock} data-compact={compact}>
        {page && (
          <button type="button" aria-haspopup="dialog" aria-expanded={insightOpen}
            data-mobile-insight={compact ? "compact" : "expanded"}
            onClick={() => { setInsightLoaded(true); setInsightOpen(true) }}
            className={styles.insight}>
            <img src={PROBLEMS_BG_AVATAR_SRC} alt="" />
            <span>{mobileInsightPages[page][0]}</span>
          </button>
        )}
        <nav
          aria-label="Navigare principală"
          className={cn(
            styles.bar,
            "rounded-full p-1 shadow-[0_6px_24px_rgba(15,23,42,0.14)] ring-1 ring-black/5 backdrop-blur-xl",
            isDark ? "bg-[#181818]/80 ring-white/10" : "bg-white/80",
          )}
        >
          {selectedIndex >= 0 && (
            <span aria-hidden="true"
              className={cn(styles.indicator, isDark ? "bg-sky-400/15" : violet ? "bg-violet-100" : "bg-sky-50")}
              style={{ width: `calc((100% - 0.5rem) / ${navItems.length})`, transform: `translateX(${selectedIndex * 100}%)` }}
            />
          )}
          {navItems.map(({ href, label, icon: Icon, isActive, elevated, imageSrc, hideLabel, showDot }, index) => {
            const active = isActive(pathname)
            const isProfileTab = href === "/profil"
            const selected = selectedIndex === index
            const tabClass = cn(
              "relative flex min-w-0 flex-1 items-center justify-center rounded-full transition-colors",
              isDark
                ? selected ? "text-sky-200" : "text-white/75"
                : selected && violet
                  ? "text-violet-700"
                  : selected ? "text-sky-700" : "text-zinc-600",
            )
            const tabClusterClass = cn(
              PRESS_SHRINK_CLASS,
              PRESS_SHRINK_STRONG_CLASS,
              "flex min-w-0 flex-col items-center justify-center",
            )
            const tabLabel = hideLabel ? null : (
              <span
                className={cn(
                  "max-w-full truncate text-[clamp(9px,2.85vw,12px)] font-semibold leading-4 transition-[height,opacity] motion-reduce:transition-none",
                  compact ? "h-0 opacity-0 duration-300" : "h-4 opacity-100 duration-200",
                )}
              >
                {label}
              </span>
            )

            if (isProfileTab) {
              if (!user) {
                return (
                  <Link key={href} href="/register" className={tabClass}>
                    <PendingTab index={index} setPending={setPendingIndex} />
                    <span className={tabClusterClass}>
                      <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                        {Icon ? <Icon className="h-5 w-5 shrink-0" aria-hidden /> : null}
                      </span>
                      {tabLabel}
                    </span>
                  </Link>
                )
              }

              const avatarUrl =
                cosmetics.icon?.imageUrl || (profile?.user_icon as string | undefined) || ""
              const avatarInitial = (
                profile?.nickname ||
                profile?.name ||
                user?.email ||
                "U"
              )
                .charAt(0)
                .toUpperCase()
              const hasCosmeticBorder = Boolean(
                cosmetics.borderPresetId || cosmetics.border?.imageUrl,
              )

              return (
                <button
                  key={href}
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="Deschide meniul profil"
                  onClick={() => setMenuOpen((open) => !open)}
                  className={tabClass}
                >
                  <span className={tabClusterClass}>
                    <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                    <CosmeticsAvatarFrame
                      size={20}
                      borderPresetId={cosmetics.borderPresetId}
                      borderImageUrl={
                        cosmetics.borderPresetId ? null : cosmetics.border?.imageUrl
                      }
                      className="shrink-0"
                    >
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt=""
                          width={20}
                          height={20}
                          className={cn(
                            "h-full w-full object-cover",
                            !hasCosmeticBorder && "rounded-full",
                          )}
                          draggable={false}
                        />
                      ) : Icon ? (
                        <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      ) : (
                        <span
                          className={cn(
                            "flex h-full w-full items-center justify-center text-[8px] font-semibold",
                            isDark
                              ? "bg-white/10 text-white/70"
                              : "bg-gray-200 text-gray-600",
                            !hasCosmeticBorder && "rounded-full",
                          )}
                        >
                          {avatarInitial}
                        </span>
                      )}
                    </CosmeticsAvatarFrame>
                  </span>
                  {tabLabel}
                  </span>
                </button>
              )
            }

            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                onNavigate={event => {
                  if (pathname === href && !window.location.search) event.preventDefault()
                }}
                className={tabClass}
                {...(href === "/pregatire"
                  ? { [PRODUCT_GUIDE_ANCHOR_ATTR]: "pregatiri-nav" }
                  : {})}
              >
                <PendingTab index={index} setPending={setPendingIndex} />
                <span className={tabClusterClass}>
                <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                  {imageSrc ? (
                    <Image
                      src={imageSrc}
                      alt=""
                      width={elevated ? 28 : 20}
                      height={elevated ? 28 : 20}
                      className={cn(
                        "object-contain",
                        elevated ? "absolute bottom-0 h-7 w-7 -translate-y-2.5" : "h-5 w-5",
                      )}
                    />
                  ) : Icon ? (
                    <Icon
                      className={cn(
                        "shrink-0",
                        elevated ? "absolute bottom-0 h-6 w-6 -translate-y-2.5" : "h-5 w-5",
                      )}
                      aria-hidden
                    />
                  ) : null}
                  {showDot ? (
                    <span
                      className={cn(
                        "absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-red-500 ring-2",
                        isDark ? "ring-[#181818]" : "ring-white",
                      )}
                      aria-hidden
                    />
                  ) : null}
                </span>
                {tabLabel}
                </span>
              </Link>
            )
          })}
        </nav>
      </div>
      {profileMenu}
    </>
  )
}
