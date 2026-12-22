import { MobileTabLoading } from "@/components/mobile-tab-pages"
import { Navigation } from "@/components/navigation"
import { ProfileSkeleton, TrackerSkeleton } from "./profile-skeletons"
import { MOBILE_BOTTOM_NAV_PADDING_CLASS } from "@/lib/mobile-app-nav"
import { cn } from "@/lib/utils"

function LoadingProfile() {
  return (
    <div className="min-h-screen bg-white">
      <div className="hidden burger:block"><Navigation /></div>
      <main className={cn("burger:px-6 burger:pt-24", MOBILE_BOTTOM_NAV_PADDING_CLASS)}>
        <div className="mx-auto grid max-w-6xl items-start gap-5 lg:grid-cols-[19rem_minmax(0,1fr)]">
          <div className="hidden lg:block"><ProfileSkeleton /></div>
          <TrackerSkeleton />
        </div>
      </main>
    </div>
  )
}

export default function Loading() {
  return <MobileTabLoading><LoadingProfile /></MobileTabLoading>
}
