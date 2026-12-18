"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { KeyRound, Loader2, LockKeyholeOpen } from "lucide-react"
import { cn } from "@/lib/utils"

const HOLD_MS = 1200

// A rising band of filtered noise, started inside the user's gesture for mobile Safari.
function startWind() {
  let audio: AudioContext | undefined
  try {
    audio = new AudioContext()
    const source = audio.createBufferSource()
    const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    source.buffer = noise
    const filter = audio.createBiquadFilter()
    filter.type = "bandpass"
    const gain = audio.createGain()
    const now = audio.currentTime
    const end = now + HOLD_MS / 1000
    filter.frequency.setValueAtTime(240, now)
    filter.frequency.exponentialRampToValueAtTime(1100, end)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(0.35, end)
    source.connect(filter).connect(gain).connect(audio.destination)
    source.start()
    const context = audio
    source.onended = () => void context.close()
    return () => {
      gain.gain.cancelScheduledValues(context.currentTime)
      gain.gain.setTargetAtTime(0, context.currentTime, 0.012)
      source.stop(context.currentTime + 0.05)
    }
  } catch {
    void audio?.close()
    // Unlocking still works with audio disabled.
  }
}

interface HoldUnlockButtonProps {
  disabled: boolean
  pending: boolean
  opened: boolean
  onUnlock: () => void
  className: string
}

export function HoldUnlockButton({ disabled, pending, opened, onUnlock, className }: HoldUnlockButtonProps) {
  const [holding, setHolding] = useState(false)
  const hold = useRef<{ input: number | string; stop: () => void } | null>(null)
  const cancel = useCallback(() => {
    if (!hold.current) return
    hold.current.stop()
    hold.current = null
    setHolding(false)
  }, [])

  useEffect(() => {
    if (disabled) cancel()
    return cancel
  }, [cancel, disabled])

  function begin(button: HTMLButtonElement, input: number | string) {
    if (disabled || hold.current) return
    setHolding(true)
    const stopWind = startWind()
    const surface = button.closest('[role="dialog"]') ?? button.closest("main")
    const shake = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null :
      surface?.animate(
        [{ translate: "0 0" }, { translate: "1.5px -1px" }, { translate: "-1px 1px" },
          { translate: "1px 0" }, { translate: "-1.5px -1px" }, { translate: "0 0" }],
        { duration: 130, iterations: Infinity },
      )
    const timer = window.setTimeout(() => {
      cancel()
      if (!button.disabled && button.getClientRects().length) onUnlock()
    }, HOLD_MS)
    window.addEventListener("blur", cancel)
    document.addEventListener("visibilitychange", cancel)
    hold.current = {
      input,
      stop() {
        window.clearTimeout(timer)
        window.removeEventListener("blur", cancel)
        document.removeEventListener("visibilitychange", cancel)
        shake?.cancel()
        stopWind?.()
      },
    }
  }

  const Icon = opened ? LockKeyholeOpen : pending ? Loader2 : KeyRound
  return (
    <button
      type="button"
      disabled={disabled}
      onContextMenu={event => event.preventDefault()}
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        begin(event.currentTarget, event.pointerId)
      }}
      onPointerMove={event => {
        if (hold.current?.input !== event.pointerId) return
        const rect = event.currentTarget.getBoundingClientRect()
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) cancel()
      }}
      onPointerUp={cancel}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onBlur={cancel}
      onKeyDown={event => {
        if (event.key === "Escape") cancel()
        if (event.key !== " " && event.key !== "Enter") return
        event.preventDefault()
        if (!event.repeat) begin(event.currentTarget, event.key)
      }}
      onKeyUp={event => {
        if (hold.current?.input === event.key) cancel()
      }}
      className={cn(
        "relative inline-flex min-h-14 shrink-0 touch-pan-y select-none items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-b from-[#ffe58a] to-[#ffbf26] px-5 text-sm font-bold text-[#543100] shadow-[0_3px_0_#c58408] focus-visible:outline-offset-4 enabled:hover:brightness-105 [-webkit-touch-callout:none]",
        disabled && !pending && !opened && "opacity-60",
        className,
      )}
    >
      <span aria-hidden className="absolute inset-0 origin-left bg-amber-600/25"
        style={{ transform: holding || pending || opened ? "scaleX(1)" : "scaleX(0)",
          transition: holding ? `transform ${HOLD_MS}ms linear` : "none" }} />
      <Icon aria-hidden className={cn("relative size-5", pending && "motion-safe:animate-spin")} />
      <span className="relative flex flex-col leading-tight" aria-live="polite">
        {opened ? "Deblocat!" : pending ? "Se deblochează…" : "Deblochează traseul"}
        {!opened && !pending && <span className="text-xs font-medium">Ține apăsat</span>}
      </span>
    </button>
  )
}
