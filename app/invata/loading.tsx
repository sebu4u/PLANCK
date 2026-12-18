import { MobileTabLoading } from "@/components/mobile-tab-pages"
import { Navigation } from "@/components/navigation"
import { InvataPageSkeleton } from "@/components/invata/invata-page-skeleton"
import { MOBILE_BOTTOM_NAV_PADDING_CLASS } from "@/lib/mobile-app-nav"

function InvataLoading() {
  return (
    <>
      <Navigation studyLoading />
      <main
        className={`min-h-screen bg-[#ffffff] pt-16 burger:pt-28 burger:pb-10 ${MOBILE_BOTTOM_NAV_PADDING_CLASS}`}
      >
        <InvataPageSkeleton />
      </main>
    </>
  )
}

export default function Loading() {
  return <MobileTabLoading><InvataLoading /></MobileTabLoading>
}
