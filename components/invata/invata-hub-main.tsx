import { MOBILE_BOTTOM_NAV_PADDING_CLASS } from "@/lib/mobile-app-nav"
import { cn } from "@/lib/utils"

/** Hub main for /invata. Offset clears the fixed top bar. */
export function InvataHubMain({ children }: { children: React.ReactNode }) {
  return (
    <main
      className={cn(
        "relative min-h-screen bg-[#ffffff] pt-16 burger:pt-28 burger:pb-10",
        MOBILE_BOTTOM_NAV_PADDING_CLASS,
      )}
    >
      {children}
    </main>
  )
}
