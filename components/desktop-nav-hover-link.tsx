"use client"

import { useEffect, useRef } from "react"
import { TABLET_QUERY } from "@/lib/tablet"
import Link from "next/link"
import { ArrowRight, ChevronDown, type LucideIcon } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"

export type DesktopNavCard = {
  href: string
  label: string
  description: string
  icon: LucideIcon
}

const NAV_MENU_SPRING = { type: "spring" as const, stiffness: 460, damping: 32, mass: 0.7 }

export function desktopNavItemClass(active: boolean, useLightNav: boolean, navPrimaryText: string, padding = "px-3") {
  return `relative h-full ${padding} py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${active ? (useLightNav ? "after:bg-gray-900" : "after:bg-white") : `after:bg-transparent ${useLightNav ? "hover:after:bg-gray-400" : "hover:after:bg-gray-500"}`} ${useLightNav ? "hover:text-gray-700" : "hover:text-gray-300"}`
}

export function DesktopNavHoverLink<T extends string>({
  alignToGroup = false,
  href,
  label,
  icon: Icon,
  active,
  items,
  useLightNav,
  navPrimaryText,
  padding,
  menuId,
  open,
  onOpen,
  onClose,
}: {
  alignToGroup?: boolean
  href: string
  label: string
  icon: LucideIcon
  active: boolean
  items: DesktopNavCard[]
  useLightNav: boolean
  navPrimaryText: string
  padding?: string
  menuId: T
  open: boolean
  onOpen: (menuId: T) => void
  onClose: (menuId: T) => void
}) {
  const closeTimer = useRef<number | null>(null)

  const root = useRef<HTMLDivElement>(null)
  const openOnTap = useRef(false)

  useEffect(() => {
    if (!open || !window.matchMedia(TABLET_QUERY).matches) return
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) onClose(menuId)
    }
    document.addEventListener("pointerdown", dismiss)
    return () => document.removeEventListener("pointerdown", dismiss)
  }, [menuId, onClose, open])

  const show = () => {
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current)
    onOpen(menuId)
  }

  const hide = () => {
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => onClose(menuId), 90)
  }

  return (
    <div ref={root} className={alignToGroup ? "flex h-full items-stretch" : "relative flex h-full items-stretch"} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          event.currentTarget.querySelector("a")?.focus({ preventScroll: true })
          onClose(menuId)
        }
      }}>
      <Link
        href={href}
        className={desktopNavItemClass(active, useLightNav, navPrimaryText, padding)}
        onPointerDown={event => {
          // Capture before the synthetic mouseenter/focus that precedes a touch click.
          openOnTap.current = !open && event.pointerType === "touch" && window.matchMedia(TABLET_QUERY).matches
        }}
        onClick={event => {
          if (openOnTap.current && event.detail > 0) {
            event.preventDefault()
            show()
          }
          openOnTap.current = false
        }}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Icon size={16} />
        {label}
        <motion.span
          className="inline-flex opacity-60"
          animate={{ rotate: open ? 180 : 0 }}
          transition={NAV_MENU_SPRING}
        >
          <ChevronDown size={14} aria-hidden />
        </motion.span>
      </Link>
      <AnimatePresence>
        {open ? (
          <motion.div
            key="menu"
            className="absolute left-0 top-full z-[600] origin-top-left pt-2"
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={NAV_MENU_SPRING}
          >
            <div className="grid w-[760px] tablet:max-w-[calc(100vw-16rem)] tablet:max-lg:grid-cols-2 grid-cols-4 gap-2 rounded-2xl border border-gray-200 bg-[#f3f4f6] p-2 shadow-[0_16px_40px_rgba(15,23,42,0.12)]">
              {items.map((item, index) => {
                const ItemIcon = item.icon
                const ItemLink = item.href.startsWith("#") ? "a" : Link
                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...NAV_MENU_SPRING, delay: index * 0.035 }}
                  >
                    <ItemLink
                      href={item.href}
                      onClick={() => onClose(menuId)}
                      className="group/card flex h-full min-h-[158px] flex-col rounded-xl border border-gray-200 bg-white p-3.5 text-left shadow-sm transition-colors hover:border-gray-300"
                    >
                      <span className="text-[15px] font-semibold leading-tight text-gray-950">{item.label}</span>
                      <span className="mt-1.5 text-xs leading-snug text-gray-500">{item.description}</span>
                      <span className="mt-auto flex items-end justify-between pt-4">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
                          <ItemIcon className="h-4 w-4" aria-hidden />
                        </span>
                        <ArrowRight className="h-4 w-4 text-gray-400 transition-transform group-hover/card:translate-x-0.5 group-hover/card:text-gray-700" aria-hidden />
                      </span>
                    </ItemLink>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
