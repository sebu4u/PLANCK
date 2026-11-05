"use client"

import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react"
import Link from "next/link"
import { X } from "lucide-react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useAuth } from "@/components/auth-provider"
import { useSubscriptionPlan } from "@/hooks/use-subscription-plan"
import { PLANCK_STREAK_UPDATED_EVENT } from "@/hooks/use-learning-path-item-completion"
import {
  PLANCK_PATH_KEY_EARNED_EVENT,
  PLANCK_PATH_KEYS_CHANGED_EVENT,
} from "@/lib/learning-path-key-events"
import { PRESS_SHRINK_CLASS } from "@/lib/press-shrink"
import { supabase } from "@/lib/supabaseClient"
import { cn } from "@/lib/utils"

const DAY_LABELS = ["Du", "Lu", "Ma", "Mi", "Jo", "Vi", "Sâ"] as const
const STREAK_WINDOW_DAYS = 5
const COMPACT_NAV_QUERY = "(max-width: 947px)"
const PanelCloseContext = createContext<(() => void) | null>(null)

function PricingLink({ className, children }: { className?: string; children: ReactNode }) {
  const close = useContext(PanelCloseContext)
  return (
    <Link href="/pricing" onClick={() => close?.()} className={className}>
      {children}
    </Link>
  )
}

function useCompactNav() {
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    const media = window.matchMedia(COMPACT_NAV_QUERY)
    const apply = () => setCompact(media.matches)
    apply()
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [])

  return compact
}

function isoDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function upcomingDays(count: number) {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date
  })
}

function keysHeadline(unlimited: boolean, spareKeys: number | null) {
  if (unlimited) return "Ai chei nelimitate"
  if (spareKeys == null) return "Cheile tale"
  if (spareKeys === 0) return "Nu mai ai nicio cheie"
  if (spareKeys === 1) return "Ai 1 cheie rămasă"
  return `Ai ${spareKeys} chei rămase`
}

function KeyGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" aria-hidden>
      <circle cx="8.2" cy="8.2" r="4.6" fill="none" stroke="#E6B325" strokeWidth="2.15" />
      <circle cx="8.2" cy="8.2" r="1.55" fill="#E6B325" />
      <path
        d="M12.1 11.4 19.6 19"
        fill="none"
        stroke="#E6B325"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
      <path
        d="M16.15 15.55 18.35 13.35M18.05 17.45 20.15 15.35"
        fill="none"
        stroke="#E6B325"
        strokeWidth="2.15"
        strokeLinecap="round"
      />
    </svg>
  )
}

function StreakGlyph({ active = false }: { active?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" aria-hidden>
      <path
        d="M13.2 2.4 5.1 13.2h6.1l-1.2 8.4 8.9-12.2h-6.2l.5-7z"
        fill={active ? "#f0b429" : "none"}
        stroke={active ? "#f0b429" : "#C8C8C8"}
        strokeWidth="1.9"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function GoldKeyArt() {
  return (
    <svg viewBox="0 0 72 100" className="h-[4.75rem] w-[3.4rem] shrink-0" aria-hidden>
      <defs>
        <linearGradient id="planckKeyGold" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#FFE9A0" />
          <stop offset="38%" stopColor="#F0C23A" />
          <stop offset="100%" stopColor="#C89214" />
        </linearGradient>
        <linearGradient id="planckKeyShade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E2B34A" />
          <stop offset="100%" stopColor="#8E680E" />
        </linearGradient>
      </defs>
      <g transform="translate(6,2)">
        <circle cx="28" cy="24" r="19" fill="url(#planckKeyShade)" transform="translate(3.5,3.5)" />
        <rect x="23" y="40" width="11" height="50" rx="2.5" fill="url(#planckKeyShade)" transform="translate(3.5,3.5)" />
        <circle cx="28" cy="24" r="19" fill="url(#planckKeyGold)" />
        <circle cx="28" cy="24" r="8.5" fill="#FFF8E8" />
        <circle cx="28" cy="24" r="4.4" fill="url(#planckKeyGold)" />
        <rect x="23" y="40" width="11" height="48" rx="2.5" fill="url(#planckKeyGold)" />
        <path d="M34 62h13v5.2H36.5V72H46v5H34V62z" fill="url(#planckKeyShade)" />
        <path d="M34 80h11v5H34z" fill="url(#planckKeyGold)" />
      </g>
    </svg>
  )
}

function BoltIcon({ active, className }: { active: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M13.2 2.4 5.1 13.2h6.1l-1.2 8.4 8.9-12.2h-6.2l.5-7z"
        fill={active ? "#f2b93b" : "none"}
        stroke={active ? "#f2b93b" : "currentColor"}
        strokeWidth="1.7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function FreezeBattery({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 18 28" className="h-7 w-[1.15rem]" aria-hidden>
      <rect x="5.5" y="1.2" width="7" height="2.4" rx="1" fill={filled ? "#cfcfcf" : "none"} stroke="#d4d4d4" strokeWidth="1.3" />
      <rect
        x="2.2"
        y="4.4"
        width="13.6"
        height="21.2"
        rx="3"
        fill={filled ? "#f3f3f3" : "none"}
        stroke={filled ? "#bdbdbd" : "#d5d5d5"}
        strokeWidth="1.5"
      />
      {filled ? <rect x="4.4" y="14" width="9.2" height="9" rx="1.5" fill="#d0d0d0" /> : null}
    </svg>
  )
}

const POPOVER_CLASS =
  "z-[650] w-[min(92vw,22.5rem)] rounded-[1.75rem] border border-[#f1f1f1] bg-white p-6 text-[#111111] shadow-[0_18px_50px_rgba(17,17,17,0.12)]"

const TRIGGER_CLASS = cn(
  PRESS_SHRINK_CLASS,
  "inline-flex touch-manipulation items-center gap-1.5 rounded-2xl border border-[#ececec] bg-white px-2.5 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 burger:gap-2 burger:px-3.5 burger:py-2",
)

const StatButton = forwardRef<
  HTMLButtonElement,
  { label: string; value: string; glyph: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>
>(function StatButton({ label, value, glyph, className, type = "button", ...props }, ref) {
  return (
    <button ref={ref} type={type} aria-label={label} className={cn(TRIGGER_CLASS, className)} {...props}>
      <span className="text-[1.15rem] font-bold leading-none tabular-nums tracking-tight text-[#111111] burger:text-[1.35rem]">
        {value}
      </span>
      <span className="[&>svg]:h-[1.15rem] [&>svg]:w-[1.15rem] burger:[&>svg]:h-6 burger:[&>svg]:w-6">{glyph}</span>
    </button>
  )
})

function StatSurface({
  label,
  value,
  glyph,
  align = "center",
  desktopClassName,
  children,
}: {
  label: string
  value: string
  glyph: ReactNode
  align?: "center" | "end"
  desktopClassName?: string
  children: ReactNode
}) {
  const compact = useCompactNav()
  const [open, setOpen] = useState(false)
  const trigger = <StatButton label={label} value={value} glyph={glyph} />

  if (compact) {
    return (
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[640] bg-black/35 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
          <DialogPrimitive.Content
            className="fixed inset-x-0 bottom-0 z-[650] max-h-[88vh] overflow-y-auto rounded-t-[1.75rem] border-0 bg-white px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 text-[#111111] shadow-[0_-18px_40px_rgba(17,17,17,0.14)] outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:duration-200 data-[state=open]:duration-300"
          >
            <DialogPrimitive.Title className="sr-only">{label}</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">{label}</DialogPrimitive.Description>
            <PanelCloseContext.Provider value={() => setOpen(false)}>
            <div className="mb-1 flex justify-end">
              <DialogPrimitive.Close
                aria-label="Închide"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#1a1a1a] outline-none focus-visible:ring-2 focus-visible:ring-violet-500/60 active:opacity-60"
              >
                <X className="h-5 w-5" strokeWidth={2.4} />
              </DialogPrimitive.Close>
            </div>
            {children}
            </PanelCloseContext.Provider>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        side="bottom"
        align={align}
        sideOffset={12}
        collisionPadding={12}
        className={cn(POPOVER_CLASS, desktopClassName)}
      >
        <PanelCloseContext.Provider value={() => setOpen(false)}>{children}</PanelCloseContext.Provider>
      </PopoverContent>
    </Popover>
  )
}

function KeysDropdown({
  value,
  label,
  unlimited,
  spareKeys,
  showUpgrade,
}: {
  value: string
  label: string
  unlimited: boolean
  spareKeys: number | null
  showUpgrade: boolean
}) {
  return (
    <StatSurface label={label} value={value} glyph={<KeyGlyph />}>
      <div className="flex items-center justify-center gap-1">
        <span className="text-[4.25rem] font-black leading-none tracking-tight tabular-nums">{value}</span>
        <GoldKeyArt />
      </div>
      <p className="mt-4 text-center text-[1.35rem] font-extrabold leading-tight tracking-tight">
        {keysHeadline(unlimited, spareKeys)}
      </p>
      <p className="mt-1.5 text-center text-base font-medium text-[#4d4d4d]">
        {unlimited
          ? "Poți debloca orice lecție, oricând."
          : "Folosește cheile ca să deblochezi lecțiile"}
      </p>
      {showUpgrade ? (
        <PricingLink
          className={cn(
            PRESS_SHRINK_CLASS,
            "mt-5 flex h-12 w-full items-center justify-center rounded-full bg-[linear-gradient(90deg,#8d8cf6_0%,#e07ad6_50%,#f6c56b_100%)] text-[15px] font-bold text-[#161616] shadow-[0_3px_0_#e4c48a]",
          )}
        >
          Deblochează toate lecțiile acum
        </PricingLink>
      ) : null}
    </StatSurface>
  )
}

function StreakPrompt({ streak, practicedToday }: { streak: number; practicedToday: boolean }) {
  if (streak > 0 && practicedToday) {
    return (
      <>
        Streak-ul tău are <strong className="font-black">{streak}</strong> {streak === 1 ? "zi" : "zile"}. Revino
        mâine ca să-l continui.
      </>
    )
  }
  if (streak > 0) {
    return (
      <>
        Rezolvă <strong className="font-black">o</strong> problemă azi ca să-ți păstrezi streak-ul.
      </>
    )
  }
  return (
    <>
      Rezolvă <strong className="font-black">o</strong> problemă ca să începi un streak.
    </>
  )
}

function StreakDropdown({
  value,
  label,
  streak,
  bestStreak,
  lessonsComplete,
  practicedToday,
  freezeActive,
  activeDates,
}: {
  value: string
  label: string
  streak: number
  bestStreak: number
  lessonsComplete: number
  practicedToday: boolean
  freezeActive: boolean
  activeDates: ReadonlySet<string>
}) {
  const days = upcomingDays(STREAK_WINDOW_DAYS)
  const today = isoDate(days[0] ?? new Date())
  const active = streak > 0

  return (
    <StatSurface label={label} value={value} glyph={<StreakGlyph active={active} />} align="end" desktopClassName="px-5">
        <div className="relative">
          <div
            className="absolute right-0 top-1 flex items-center gap-1.5"
            aria-label={freezeActive ? "Freeze de streak activ" : "Niciun freeze de streak"}
          >
            <FreezeBattery filled={freezeActive} />
            <FreezeBattery filled={false} />
          </div>
          <div className="flex items-center justify-center gap-1 pt-1">
            <span className="text-[3.4rem] font-black leading-none tracking-tight tabular-nums">{streak}</span>
            <BoltIcon active={active} className={cn("h-9 w-9", active ? "text-[#f2b93b]" : "text-[#dedede]")} />
          </div>
        </div>

        <p className="mx-auto mt-4 max-w-[18rem] text-center text-[1.2rem] font-semibold leading-snug tracking-tight">
          <StreakPrompt streak={streak} practicedToday={practicedToday} />
        </p>

        <div className="mt-5 flex items-start justify-between gap-1">
          {days.map((date) => {
            const key = isoDate(date)
            const done = activeDates.has(key)
            const isToday = key === today
            return (
              <div key={key} className="flex w-12 flex-col items-center gap-2">
                <span
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full border",
                    done
                      ? "border-[#f0c14b] bg-[#fff6df] text-[#f2b93b]"
                      : isToday
                        ? "border-[#cfcfcf] text-[#c8c8c8]"
                        : "border-[#ececec] text-[#e4e4e4]",
                  )}
                >
                  <BoltIcon active={done} className="h-5 w-5" />
                </span>
                <span className={cn("text-sm font-bold", isToday ? "text-[#111111]" : "text-[#c4c4c4]")}>
                  {DAY_LABELS[date.getDay()]}
                </span>
              </div>
            )
          })}
        </div>

        <div className="mt-5 grid grid-cols-2 rounded-2xl bg-[#f3f3f4] py-4">
          <div className="px-2 text-center">
            <p className="text-[1.7rem] font-black leading-none tabular-nums">{bestStreak}</p>
            <p className="mt-1.5 text-sm font-medium text-[#8a8a8a]">Streak maxim</p>
          </div>
          <div className="relative px-2 text-center">
            <span className="absolute bottom-1 left-0 top-1 w-px bg-[#e4e4e4]" aria-hidden />
            <p className="text-[1.7rem] font-black leading-none tabular-nums">{lessonsComplete}</p>
            <p className="mt-1.5 text-sm font-medium text-[#8a8a8a]">Lecții completate</p>
          </div>
        </div>
    </StatSurface>
  )
}

export function NavbarKeysStreak() {
  const { user, profileSyncedUserId } = useAuth()
  const { isFree } = useSubscriptionPlan()
  const [spareKeys, setSpareKeys] = useState<number | null>(null)
  const [unlimitedKeys, setUnlimitedKeys] = useState(false)
  const [streak, setStreak] = useState<number | null>(null)
  const [bestStreak, setBestStreak] = useState(0)
  const [practicedToday, setPracticedToday] = useState(false)
  const [freezeActive, setFreezeActive] = useState(false)
  const [activeDates, setActiveDates] = useState<string[]>([])
  const [lessonsComplete, setLessonsComplete] = useState(0)

  const load = useCallback(async () => {
    if (!user?.id) return

    const days = upcomingDays(STREAK_WINDOW_DAYS)
    const rangeStart = isoDate(days[0] ?? new Date())
    const rangeEnd = isoDate(days[days.length - 1] ?? new Date())

    const [keysResult, streakResult, activityResult, lessonsResult] = await Promise.all([
      fetch("/api/learning-path/keys", { credentials: "same-origin" })
        .then(async (response) => {
          if (!response.ok) return null
          return (await response.json()) as { spareKeys?: number | null; unlimitedKeys?: boolean }
        })
        .catch(() => null),
      supabase
        .from("user_stats")
        .select("current_streak,best_streak,last_activity_date,streak_freeze_until")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("daily_activity")
        .select("activity_date,problems_solved")
        .eq("user_id", user.id)
        .gte("activity_date", rangeStart)
        .lte("activity_date", rangeEnd),
      supabase
        .from("user_learning_path_lesson_progress")
        .select("lesson_id", { count: "exact", head: true })
        .eq("user_id", user.id),
    ])

    if (keysResult) {
      setUnlimitedKeys(Boolean(keysResult.unlimitedKeys))
      setSpareKeys(typeof keysResult.spareKeys === "number" ? keysResult.spareKeys : null)
    }
    if (!streakResult.error) {
      const current = Number(streakResult.data?.current_streak ?? 0)
      const lastActivity = streakResult.data?.last_activity_date
        ? String(streakResult.data.last_activity_date).slice(0, 10)
        : null
      const freezeUntil = streakResult.data?.streak_freeze_until
        ? new Date(String(streakResult.data.streak_freeze_until)).getTime()
        : Number.NaN
      setStreak(current)
      setBestStreak(Number(streakResult.data?.best_streak ?? 0))
      setPracticedToday(lastActivity === rangeStart)
      setFreezeActive(Number.isFinite(freezeUntil) && freezeUntil > Date.now())
    }
    if (!activityResult.error) {
      setActiveDates(
        (activityResult.data ?? [])
          .filter((row) => Number(row.problems_solved) > 0)
          .map((row) => String(row.activity_date).slice(0, 10)),
      )
    }
    if (!lessonsResult.error) {
      setLessonsComplete(lessonsResult.count ?? 0)
    }
  }, [user?.id])

  useEffect(() => {
    void load()
    const refresh = () => {
      void load()
    }
    window.addEventListener(PLANCK_PATH_KEYS_CHANGED_EVENT, refresh)
    window.addEventListener(PLANCK_PATH_KEY_EARNED_EVENT, refresh)
    window.addEventListener(PLANCK_STREAK_UPDATED_EVENT, refresh)
    return () => {
      window.removeEventListener(PLANCK_PATH_KEYS_CHANGED_EVENT, refresh)
      window.removeEventListener(PLANCK_PATH_KEY_EARNED_EVENT, refresh)
      window.removeEventListener(PLANCK_STREAK_UPDATED_EVENT, refresh)
    }
  }, [load])

  if (!user) return null

  const keyValue = unlimitedKeys ? "∞" : spareKeys == null ? "–" : String(spareKeys)
  const streakValue = streak == null ? "–" : String(streak)
  const streakCount = streak ?? 0

  return (
    <div className="inline-flex items-center gap-1.5">
      <KeysDropdown
        value={keyValue}
        label={unlimitedKeys ? "Chei nelimitate pentru trasee" : `${keyValue} chei pentru trasee`}
        unlimited={unlimitedKeys}
        spareKeys={spareKeys}
        showUpgrade={profileSyncedUserId === user.id && isFree && !unlimitedKeys}
      />
      <StreakDropdown
        value={streakValue}
        label={streakCount === 1 ? "1 zi de streak" : `${streakValue} zile de streak`}
        streak={streakCount}
        bestStreak={bestStreak}
        lessonsComplete={lessonsComplete}
        practicedToday={practicedToday}
        freezeActive={freezeActive}
        activeDates={new Set(activeDates)}
      />
    </div>
  )
}
