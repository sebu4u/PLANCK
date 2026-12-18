import { Navigation } from "@/components/navigation"
import { Skeleton } from "@/components/ui/skeleton"

export function TabContentLoading() {
  return (
    <main role="status" aria-label="Se încarcă pagina" className="mobile-bottom-nav-pad mx-auto max-w-4xl space-y-4 px-5 pt-24">
      <Skeleton className="h-7 w-2/5 rounded-xl" />
      <Skeleton className="h-40 rounded-3xl" />
      <Skeleton className="h-20 rounded-2xl" />
      <Skeleton className="h-20 rounded-2xl" />
    </main>
  )
}

export function TabLoading() {
  return (
    <>
      <Navigation />
      <TabContentLoading />
    </>
  )
}
