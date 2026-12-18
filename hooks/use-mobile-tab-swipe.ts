"use client"

import { useLayoutEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import type { MobileBottomNavItem } from "@/lib/mobile-app-nav"

function ownsGesture(target: Element) {
  if (target.closest('input, textarea, select, canvas, video, [contenteditable], [role="slider"], [data-no-tab-swipe]')) return true
  if (document.querySelector('dialog[open], [aria-modal="true"]:not([data-state="closed"]), [role="dialog"]:not([data-state="closed"]):not([hidden]), [data-scroll-locked]')) return true

  // Keep the entire gesture in a carousel, even at either end of its scroll range.
  for (let node: Element | null = target; node && node !== document.body; node = node.parentElement) {
    if (node.scrollWidth > node.clientWidth && /^(auto|scroll)$/.test(getComputedStyle(node).overflowX)) {
      return true
    }
  }
  return false
}

// A single inert, in-memory copy for swiping back. Never mount a second live
// route (auth, analytics, dialogs) or persist a user's page across sessions.
function snapshot(page: HTMLElement) {
  const copy = page.cloneNode(true) as HTMLElement
  copy.removeAttribute("id")
  copy.querySelectorAll("script, style, link, iframe, video, audio, input, textarea, select, [hidden], [role=dialog]").forEach(node => node.remove())
  copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"))
  return copy
}

const translate = (x: number) => `translate3d(${x}px,0,0)`

export function useMobileTabSwipe(
  items: MobileBottomNavItem[], pathname: string | null, enabled: boolean, userId?: string,
) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [destination, setDestination] = useState<number | null>(null)
  const [preview, setPreview] = useState<MobileBottomNavItem | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const snapshotHost = useRef<HTMLDivElement>(null)
  const previous = useRef<{ href: string; node: HTMLElement } | null>(null)
  const reset = useRef<(() => void) | null>(null)

  useLayoutEffect(() => {
    previous.current = null
  }, [items, userId])

  useLayoutEffect(() => {
    // Also restore the page if a navigation finishes without a route change.
    if (!pending) reset.current?.()
  }, [pending])

  useLayoutEffect(() => {
    const index = items.findIndex(item => item.href === pathname)
    const viewport = document.getElementById("tab-viewport")
    const page = document.getElementById("tab-page")
    const incoming = panel.current
    const host = snapshotHost.current
    if (!enabled || index < 0 || !viewport || !page || !incoming || !host) return

    const mobile = window.matchMedia("(max-width: 947px)")
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    let origin: Touch | null = null
    let target: MobileBottomNavItem | undefined
    let offset = 0
    let edge = 0
    let animations: Animation[] = []

    const clear = () => {
      origin = null
      target = undefined
      animations.forEach(animation => {
        animation.onfinish = null
        animation.cancel()
      })
      animations = []
      incoming.hidden = true
      host.replaceChildren()
      setPreview(null)
      setDestination(null)
      viewport.removeAttribute("data-swiping")
      viewport.style.removeProperty("--tab-x")
      viewport.style.removeProperty("--tab-scroll")
      reset.current = null
    }

    const show = (dx: number) => {
      // Drag left to reveal the next tab on the right, and vice versa.
      const next = items[index - Math.sign(dx)]
      if (!dx || !next) {
        if (target) {
          const start = origin
          clear()
          origin = start
        }
        return
      }
      if (next !== target) {
        target = next
        edge = -Math.sign(dx) * window.innerWidth
        const saved = previous.current
        const retained = page.querySelector<HTMLElement>(`[data-tab-view="${next.href}"]`)
        if (retained) {
          const copy = snapshot(retained)
          copy.style.removeProperty("display")
          copy.removeAttribute("data-tab-view")
          host.replaceChildren(copy)
          setPreview(null)
        } else if (saved?.href === next.href) {
          host.replaceChildren(saved.node)
          setPreview(null)
        } else {
          const header = page.querySelector<HTMLElement>(`[data-tab-view="${pathname}"] [data-tab-header]`) ?? page.querySelector<HTMLElement>("[data-tab-header]")
          host.replaceChildren(...(header ? [snapshot(header)] : []))
          setPreview(next)
        }
        viewport.style.setProperty("--tab-scroll", `${window.scrollY}px`)
        viewport.setAttribute("data-swiping", "")
        incoming.hidden = false
      }
      offset = Math.sign(dx) * Math.min(Math.abs(dx), window.innerWidth * 0.72)
      viewport.style.setProperty("--tab-x", `${offset}px`)
      incoming.style.transform = translate(edge + offset)
    }

    const settle = (commit: boolean) => {
      origin = null
      const next = target
      if (!next || animations.length) return
      if (commit) setDestination(items.indexOf(next))
      const finish = () => {
        if (!commit) return clear()
        // The student shell already retains real tab views. Never clone the
        // entire tree of hidden tabs when leaving one of them.
        previous.current = page.querySelector("[data-tab-view]") ? null : { href: items[index].href, node: snapshot(page) }
        reset.current = clear
        startTransition(() => router.push(next.href))
      }
      if (reduced.matches || !page.animate) {
        if (commit) {
          viewport.style.setProperty("--tab-x", `${-edge}px`)
          incoming.style.transform = translate(0)
        }
        return finish()
      }
      const options = { duration: commit ? 250 : 180, easing: "cubic-bezier(.22,.75,.25,1)", fill: "forwards" as const }
      const end = commit ? -edge : 0
      animations = [
        page.animate([{ transform: translate(offset) }, { transform: translate(end) }], options),
        incoming.animate([{ transform: translate(edge + offset) }, { transform: translate(edge + end) }], options),
      ]
      animations[1].onfinish = finish
    }

    const cancel = () => settle(false)
    const begin = (event: TouchEvent) => {
      if (animations.length || reset.current) return
      if (event.touches.length !== 1) return cancel()
      if (!mobile.matches || !(event.target instanceof Element)) return
      const touch = event.touches[0]
      if (touch.clientX < 20 || touch.clientX > window.innerWidth - 20 || ownsGesture(event.target)) return
      origin = touch
    }

    const move = (event: TouchEvent) => {
      if (!origin) return
      const touch = event.touches[0]
      if (event.touches.length !== 1 || touch.identifier !== origin.identifier) return cancel()
      const dx = touch.clientX - origin.clientX
      const dy = Math.abs(touch.clientY - origin.clientY)
      if (dy > 12 && dy >= Math.abs(dx)) return cancel()
      if (!target && (Math.abs(dx) < 10 || Math.abs(dx) < 1.6 * dy)) return
      if (!reduced.matches) show(dx)
    }

    const end = (event: TouchEvent) => {
      if (!origin) return
      const touch = event.changedTouches[0]
      if (!mobile.matches || !touch || touch.identifier !== origin.identifier || event.touches.length) return cancel()
      const dx = touch.clientX - origin.clientX
      const dy = touch.clientY - origin.clientY
      if (Math.abs(dx) < 56 || Math.abs(dx) < 1.6 * Math.abs(dy)) return cancel()
      show(dx)
      settle(true)
    }

    const options = { passive: true, capture: true }
    document.addEventListener("touchstart", begin, options)
    document.addEventListener("touchmove", move, options)
    document.addEventListener("touchend", end, options)
    document.addEventListener("touchcancel", cancel, options)
    mobile.addEventListener("change", clear)
    return () => {
      clear()
      document.removeEventListener("touchstart", begin, options)
      document.removeEventListener("touchmove", move, options)
      document.removeEventListener("touchend", end, options)
      document.removeEventListener("touchcancel", cancel, options)
      mobile.removeEventListener("change", clear)
    }
  }, [enabled, items, pathname, router, startTransition, userId])

  return { panel, snapshotHost, preview, destination }
}
