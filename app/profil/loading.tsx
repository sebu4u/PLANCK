import { MobileTabLoading } from "@/components/mobile-tab-pages"
import { Navigation } from "@/components/navigation"
import { Skeleton } from "@/components/ui/skeleton"
import { ProfileSkeleton, StatsSkeleton } from "./profile-skeletons"
import { MOBILE_BOTTOM_NAV_PADDING_CLASS } from "@/lib/mobile-app-nav"
import { cn } from "@/lib/utils"

function LoadingProfile() {
  return (
    <div className="min-h-screen bg-[linear-gradient(135deg,#ffffff_0%,#fafafa_38%,#fefefe_72%,#ffffff_100%)]">
      <Navigation />
      <main className={cn("pt-16 px-4 md:px-6 lg:px-8 md:pt-24 lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden", MOBILE_BOTTOM_NAV_PADDING_CLASS, "burger:pb-12 lg:pb-4")}>
        <div className="mx-auto w-full max-w-7xl lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
          <Skeleton className="mb-3 h-8 w-20 shrink-0 bg-zinc-100" />
          <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
            <ProfileSkeleton />
            <StatsSkeleton />
          </div>
        </div>
      </main>
    </div>
  )
}

export default function Loading() {
  return <MobileTabLoading><LoadingProfile /></MobileTabLoading>
}
