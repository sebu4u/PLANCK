"use client"

import mobileStyles from "@/components/dashboard/free-mobile/mobile-dashboard.module.css"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type MouseEvent as ReactMouseEvent,
} from "react"
import { motion, useMotionValue, useTransform, animate } from "framer-motion"
import { usePlanckPass } from "@/hooks/use-planckpass"
import { cn } from "@/lib/utils"
import { PLANCKPASS_EXPANDED_BODY_CLASS, PLANCKPASS_EXPANDED_HEIGHT } from "./planckpass-layout"
import { PlanckPassSection } from "./planckpass-section"

const STORAGE_KEY = "planckpass-collapsed"
const COLLAPSED_HEIGHT = 0
const SNAP_THRESHOLD = 56
const PULL_DISTANCE = 90
const SCROLL_CLOSE_SECONDS = 0.6
/** Ghost-click window after handle gesture (layout shifts under the finger). */
const CLICK_SUPPRESS_MS = 500

interface PlanckPassMobileShellProps {
  children: ReactNode
  className?: string
}

export function PlanckPassMobileShell({ children, className }: PlanckPassMobileShellProps) {
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return true
    try {
      return sessionStorage.getItem(STORAGE_KEY) !== "0"
    } catch {
      return true
    }
  })
  const pass = usePlanckPass()
  const showClaim = collapsed && pass.state.tiers.some((tier) => tier.claimable)
  const [ready, setReady] = useState(false)
  const [contentInteractive, setContentInteractive] = useState(true)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [atTop, setAtTop] = useState(true)
  const dragStartY = useRef(0)
  const dragStartHeight = useRef(PLANCKPASS_EXPANDED_HEIGHT)
  const dragging = useRef(false)
  const suppressClicksUntil = useRef(0)
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const passHeight = useMotionValue(
    collapsed ? COLLAPSED_HEIGHT : PLANCKPASS_EXPANDED_HEIGHT,
  )
  const passOpacity = useTransform(passHeight, [0, PLANCKPASS_EXPANDED_HEIGHT], [0, 1])

  useEffect(() => {
    setReady(true)
  }, [])

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)")
    const sync = () => {
      if (mq.matches) {
        document.body.classList.toggle(PLANCKPASS_EXPANDED_BODY_CLASS, !collapsed)
      }
    }
    sync()
    mq.addEventListener("change", sync)
    return () => {
      mq.removeEventListener("change", sync)
      if (mq.matches) {
        document.body.classList.remove(PLANCKPASS_EXPANDED_BODY_CLASS)
      }
    }
  }, [collapsed])

  const armClickSuppress = useCallback(() => {
    suppressClicksUntil.current = Date.now() + CLICK_SUPPRESS_MS
    setContentInteractive(false)
    if (suppressTimerRef.current) clearTimeout(suppressTimerRef.current)
    suppressTimerRef.current = setTimeout(() => {
      setContentInteractive(true)
      suppressTimerRef.current = null
    }, CLICK_SUPPRESS_MS)
  }, [])

  const persist = useCallback((nextCollapsed: boolean) => {
    setCollapsed(nextCollapsed)
    try {
      sessionStorage.setItem(STORAGE_KEY, nextCollapsed ? "1" : "0")
    } catch {
      /* ignore */
    }
  }, [])

  const snapTo = useCallback(
    (nextCollapsed: boolean, scrollClose = false) => {
      if (!nextCollapsed && (scrollRef.current?.scrollTop ?? 0) > 0) nextCollapsed = true
      const target = nextCollapsed ? COLLAPSED_HEIGHT : PLANCKPASS_EXPANDED_HEIGHT
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        passHeight.stop()
        passHeight.set(target)
      } else if (scrollClose) {
        animate(passHeight, target, {
          type: "tween",
          duration: SCROLL_CLOSE_SECONDS,
          ease: [0.22, 0.68, 0.28, 1],
        })
      } else {
        animate(passHeight, target, {
          type: "spring",
          stiffness: 380,
          damping: 36,
          mass: 0.85,
        })
      }
      persist(nextCollapsed)
    },
    [passHeight, persist],
  )

  useEffect(() => {
    const scroller = scrollRef.current
    if (!scroller || !collapsed) return

    // Only a new gesture at the top can open the pass. Ignore momentum from below.
    let start: { x: number; y: number } | null = null
    const reset = () => { start = null }
    const begin = (event: TouchEvent) => {
      reset()
      if (scroller.scrollTop > 0 || event.touches.length !== 1 || dragging.current) return
      if (event.target instanceof Element && event.target.closest("[data-pass-handle], input, textarea, select")) return
      const touch = event.touches[0]
      start = { x: touch.clientX, y: touch.clientY }
    }
    const move = (event: TouchEvent) => {
      if (!start) return
      if (event.touches.length !== 1 || scroller.scrollTop > 0 || dragging.current) return reset()
      const touch = event.touches[0]
      const dy = touch.clientY - start.y
      const dx = Math.abs(touch.clientX - start.x)
      if (dy < -6 || (dx > 8 && dx > dy)) return reset()
      if (dy <= 0) return
      if (event.cancelable) event.preventDefault()
      if (dy < PULL_DISTANCE) return
      reset()
      armClickSuppress()
      snapTo(false)
    }

    let lastWheel = -Infinity
    let distance = 0
    let startedAtTop = false
    const wheel = (event: WheelEvent) => {
      if (event.timeStamp - lastWheel > 180) {
        startedAtTop = scroller.scrollTop <= 0
        distance = 0
      }
      lastWheel = event.timeStamp
      if (event.ctrlKey || event.deltaY >= 0 || scroller.scrollTop > 0 || Math.abs(event.deltaX) > -event.deltaY) {
        startedAtTop = false
      }
      if (!startedAtTop || dragging.current) return
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientHeight : 1
      distance -= event.deltaY * unit
      if (distance >= PULL_DISTANCE) {
        startedAtTop = false
        snapTo(false)
      }
    }

    scroller.addEventListener("wheel", wheel, { passive: true })
    scroller.addEventListener("touchstart", begin, { passive: true })
    scroller.addEventListener("touchmove", move, { passive: false })
    scroller.addEventListener("touchend", reset)
    scroller.addEventListener("touchcancel", reset)
    return () => {
      scroller.removeEventListener("wheel", wheel)
      scroller.removeEventListener("touchstart", begin)
      scroller.removeEventListener("touchmove", move)
      scroller.removeEventListener("touchend", reset)
      scroller.removeEventListener("touchcancel", reset)
    }
  }, [collapsed, armClickSuppress, snapTo])

  const onHandlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if ((scrollRef.current?.scrollTop ?? 0) > 0) return
      // Prevent synthetic mouse click that would hit dashboard content after layout shift
      e.preventDefault()
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      passHeight.stop()
      dragging.current = true
      dragStartY.current = e.clientY
      dragStartHeight.current = passHeight.get()
    },
    [passHeight],
  )

  const onHandlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!dragging.current) return
      // Drag sheet down → expand pass; drag up → collapse pass
      const delta = e.clientY - dragStartY.current
      const next = Math.min(
        PLANCKPASS_EXPANDED_HEIGHT,
        Math.max(COLLAPSED_HEIGHT, dragStartHeight.current + delta),
      )
      passHeight.set(next)
    },
    [passHeight],
  )

  const onHandlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (!dragging.current) return
      dragging.current = false
      e.preventDefault()
      e.stopPropagation()
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }

      armClickSuppress()

      const current = passHeight.get()
      const delta = current - dragStartHeight.current

      if (e.type === "pointercancel") {
        snapTo(collapsed)
        return
      }

      if (Math.abs(delta) < 8) {
        // Tap handle toggles
        snapTo(!collapsed)
        return
      }

      if (collapsed) {
        snapTo(current <= SNAP_THRESHOLD)
      } else {
        snapTo(current < PLANCKPASS_EXPANDED_HEIGHT - SNAP_THRESHOLD)
      }
    },
    [armClickSuppress, collapsed, passHeight, snapTo],
  )

  const onContentClickCapture = useCallback((e: ReactMouseEvent) => {
    if (Date.now() < suppressClicksUntil.current) {
      e.preventDefault()
      e.stopPropagation()
    }
  }, [])

  return (
    <div
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden",
        "bg-[#5020F0]",
        className,
      )}
    >
      <motion.div
        className="relative shrink-0 overflow-hidden"
        style={{ height: ready ? passHeight : COLLAPSED_HEIGHT, opacity: passOpacity }}
      >
        <div
          className={cn(
            "absolute inset-0",
            (collapsed || !contentInteractive) && "pointer-events-none",
          )}
          style={{ height: PLANCKPASS_EXPANDED_HEIGHT }}
          onClickCapture={onContentClickCapture}
        >
          <PlanckPassSection pass={pass} expanded={!collapsed} />
        </div>
      </motion.div>

      <div
        className={cn(
          mobileStyles.surface,
          "relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden transition-[border-radius,box-shadow,background-color] duration-500 motion-reduce:transition-none",
          !collapsed && "rounded-t-[2.25rem] shadow-[0_-8px_24px_rgba(26,10,74,0.22)]",
        )}
      >
        <div
          ref={scrollRef}
          onScroll={(event) => {
            const top = event.currentTarget.scrollTop <= 0
            setAtTop(top)
            if (!top && (!collapsed || dragging.current)) {
              dragging.current = false
              snapTo(true, true)
            }
          }}
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain",
            !contentInteractive && "pointer-events-none",
          )}
          onClickCapture={onContentClickCapture}
        >
          <div
            data-pass-handle=""
            role="button"
            inert={!atTop}
            tabIndex={atTop ? 0 : -1}
            aria-label={showClaim ? "Deschide PlanckPass pentru a revendica recompensa" : collapsed ? "Extinde PlanckPass" : "Restrânge PlanckPass"}
            aria-expanded={!collapsed}
            className={cn(
              "flex cursor-grab touch-none flex-col items-center py-2 active:cursor-grabbing",
              !atTop && "invisible",
            )}
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onPointerCancel={onHandlePointerUp}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                armClickSuppress()
                snapTo(!collapsed)
              }
            }}
          >
            {showClaim ? (
              <span className={mobileStyles.claimLabel}>REVENDICĂ</span>
            ) : (
              <div className="h-1.5 w-12 rounded-full bg-[#d4d4d8]" />
            )}
            <span className={cn(
              "overflow-hidden text-[10px] font-semibold uppercase tracking-wider text-[#777] transition-[height,opacity] duration-500 motion-reduce:transition-none",
              collapsed ? "h-0 opacity-0" : "h-5 opacity-100",
            )}>
              Trage pentru a închide
            </span>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
