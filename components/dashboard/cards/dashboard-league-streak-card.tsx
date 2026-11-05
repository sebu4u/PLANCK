"use client"

import { useMemo, type CSSProperties } from "react"
import Image from "next/image"
import { Zap } from "lucide-react"
import {
  buildInitialFizicaLeaderboard,
  sliceLeaderboardAroundUser,
} from "@/lib/fizica-lesson-leaderboard"
import { getRankIconPath } from "@/lib/rank-icon"
import { cn } from "@/lib/utils"
import { LeaderboardRow } from "@/components/dashboard/leaderboard-row"

const NEIGHBOR_RADIUS = 2

interface DashboardLeagueStreakCardProps {
  rank: string
  elo: number
  streak: number
  studentName: string
  showPremiumCta?: boolean
  onExploreClick?: () => void
  className?: string
}

export function DashboardLeagueStreakCard({
  rank,
  elo,
  streak,
  studentName,
  showPremiumCta = false,
  onExploreClick,
  className,
}: DashboardLeagueStreakCardProps) {
  const rankIconPath = getRankIconPath(rank)
  const { place, visibleEntries } = useMemo(() => {
    const entries = buildInitialFizicaLeaderboard(studentName, elo)
    const slice = sliceLeaderboardAroundUser(entries, NEIGHBOR_RADIUS)
    return {
      place: entries.find((entry) => entry.isUser)?.rank ?? null,
      visibleEntries: slice.visible,
    }
  }, [studentName, elo])
  const activeStreak = streak > 0

  return (
    <section
      className={cn(
        "flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-[#e6e6e6] bg-white shadow-[0_8px_20px_rgba(0,0,0,0.03)]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-4">
        <div className="flex items-center gap-2">
          <p className="text-4xl font-black leading-none tracking-tight text-[#111111] tabular-nums">
            {streak}
          </p>
          <Zap
            className={cn("h-8 w-8", activeStreak ? "fill-[#ffb020] text-[#ffb020]" : "text-[#d4d4d4]")}
            aria-hidden
          />
          <span className="sr-only">
            {streak === 1 ? "1 zi de streak" : `${streak} zile de streak`}
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-2.5">
          <Image
            src={rankIconPath}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 object-contain"
          />
          <div className="min-w-0 text-right">
            <p className="truncate text-[15px] font-extrabold uppercase tracking-wide text-[#111111]">{rank}</p>
            <p className="mt-0.5 text-sm text-[#8a8a8a]">
              {place != null ? `Locul ${place} în clasament` : `${elo} ELO`}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-4 border-t border-[#ececec]" />

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-3">
        {visibleEntries.map((entry) => (
          <LeaderboardRow
            key={entry.id}
            rank={entry.rank}
            name={entry.name}
            elo={entry.elo}
            isUser={entry.isUser}
            className="gap-2 px-2.5 py-1.5"
          />
        ))}
      </div>

      {showPremiumCta ? (
        <div className="mt-auto flex items-center gap-2.5 bg-gradient-to-r from-[#eef1fb] via-[#f6eef8] to-[#fff6e8] px-3 py-3">
          <Image
            src="/streak-icon.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 shrink-0 object-contain"
          />
          <p className="min-w-0 flex-1 text-[13px] font-semibold leading-tight text-[#3f3f3f]">
            Deblochează învățarea cu Premium
          </p>
          <button
            type="button"
            onClick={onExploreClick}
            className="shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold text-[#161616] shadow-[0_2px_0_rgba(0,0,0,0.06)] transition-[transform,filter] hover:brightness-105 active:translate-y-px"
            style={
              {
                backgroundImage: "linear-gradient(to right, #8f91f1, #cd83db, #f2b93d)",
              } as CSSProperties
            }
          >
            Explorează
          </button>
        </div>
      ) : null}
    </section>
  )
}
