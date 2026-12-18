import practice from "@/components/exerseaza/practice.module.css"
import { ProfileSkeleton, StatsSkeleton } from "@/app/profil/profile-skeletons"
import { InvataHubLectiiPanel } from "@/components/invata/invata-hub-lectii-panel"
import { InvataHubTabBar } from "@/components/invata/invata-hub-tab-bar"
import { MobilePracticeOptions } from "@/components/exerseaza/mobile-practice-options"
import { readStoredInvataHubTab } from "@/lib/invata-hub-tab"
import type { MobileBottomNavItem } from "@/lib/mobile-app-nav"
import { Skeleton } from "@/components/ui/skeleton"
import { DailyProblemCard } from "@/components/exerseaza/daily-problem-card"

// Only mounted during a drag to a tab we haven't seen yet. Keep server data
// as placeholders instead of starting another authenticated page/session.
export function MobileTabPreview({ item }: { item: MobileBottomNavItem }) {
  if (item.href === "/invata") {
    const tab = readStoredInvataHubTab()
    return (
      <div className="px-5 pt-[84px]">
        <InvataHubTabBar value={tab} onChange={() => {}} className="mb-4" />
        {tab === "lectii" ? <InvataHubLectiiPanel compact /> : (
          <div className="space-y-5">
            <Skeleton className="h-20 rounded-xl" />
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        )}
      </div>
    )
  }
  if (item.href === "/exerseaza") {
    return (
      <div className={`${practice.surface} min-h-full pt-16`}>
        <div className="mx-auto max-w-xl space-y-4 px-4 pt-3 text-[#312d47]">
          <h1 className="text-2xl font-bold tracking-tight">Exersează</h1>
          <DailyProblemCard />
          <MobilePracticeOptions />
        </div>
      </div>
    )
  }
  if (item.href === "/dashboard") {
    return (
      <div className="min-h-full space-y-3 bg-[#f5f5ff] px-4 pt-16">
        <Skeleton className="h-16 rounded-2xl bg-violet-100" />
        <div className="flex justify-around rounded-full bg-white py-2 text-sm font-bold text-violet-700">
          <span>Învață</span><span>Evaluare</span><span>Recapitulare</span>
        </div>
        <Skeleton className="h-20 rounded-[21px] bg-violet-200/70" />
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-2xl bg-white" />)}
      </div>
    )
  }
  if (item.href === "/profil") {
    return (
      <div className="space-y-4 px-4 pt-16">
        <h1 className="text-2xl font-bold">Profil</h1>
        <ProfileSkeleton />
        <StatsSkeleton />
      </div>
    )
  }
  const Icon = item.icon
  return (
    <div className="min-h-full space-y-4 bg-[#f5f4f2] px-4 pt-20">
      <div className="flex items-center gap-2 text-xl font-bold">
        {Icon && <Icon className="text-violet-600" />} {item.label}
      </div>
      <Skeleton className="h-40 rounded-3xl bg-white" />
      <Skeleton className="h-64 rounded-2xl bg-white" />
    </div>
  )
}
