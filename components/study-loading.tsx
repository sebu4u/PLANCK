import practice from "@/components/exerseaza/practice.module.css"
import { Navigation } from "@/components/navigation"
import { TabContentLoading } from "@/components/tab-loading"
import { Skeleton } from "@/components/ui/skeleton"

function Lines() {
  return (
    <div className="min-w-0 flex-1 space-y-2">
      <Skeleton className="h-4 w-4/5 bg-violet-100" />
      <Skeleton className="h-3 w-1/2 bg-slate-100" />
    </div>
  )
}

export function DashboardLoading() {
  return (
    <>
      <Navigation studyLoading />
      <div className="hidden md:block"><TabContentLoading /></div>
      <main role="status" aria-label="Se încarcă planul de studiu"
        className="h-dvh overflow-hidden bg-[#f5f5ff] pt-16 md:hidden">
        <div className="space-y-3 px-4">
          <Skeleton className="h-16 rounded-2xl bg-violet-100" />
          <Skeleton className="h-9 rounded-full bg-white" />
          <Skeleton className="h-20 rounded-[21px] bg-violet-200/70" />
          <div className="space-y-10 pt-3">
            {[0, 1, 2].map(i => (
              <div key={i} className="flex items-center gap-5 even:flex-row-reverse">
                <Skeleton className="size-14 rounded-full bg-violet-100" />
                <Skeleton className="h-28 flex-1 rounded-2xl bg-white" />
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  )
}

export function DailyProblemSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4 rounded-3xl bg-blue-100 px-4 pb-5 pt-4">
      <div className="flex items-center gap-2">
        <div className="flex-1 space-y-3">
          <Skeleton className="h-6 w-2/3 bg-white/80" />
          <Skeleton className="h-6 bg-white/80" />
          <Skeleton className="h-4 w-1/2 bg-white/80" />
        </div>
        <Skeleton className="aspect-square w-[30%] max-w-28 rounded-full bg-white/60" />
      </div>
      <Skeleton className="h-11 rounded-2xl bg-white/80" />
    </div>
  )
}

export function PracticeLoading() {
  return (
    <>
      <Navigation studyLoading />
      <div className="hidden lg:block"><TabContentLoading /></div>
      <main role="status" aria-label="Se încarcă exercițiile"
        className={`${practice.surface} h-dvh overflow-hidden pt-16 lg:hidden`}>
        <div className="mx-auto max-w-xl space-y-4 px-4 tablet:max-w-3xl tablet:px-6 tablet:pt-6 pt-3">
          <Skeleton className="h-8 w-32 bg-violet-100" />
          <DailyProblemSkeleton />
          <div className="grid grid-cols-2 gap-2.5 tablet:grid-cols-4 tablet:gap-4">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="space-y-3 rounded-2xl border border-b-[3px] border-violet-100 bg-white p-3">
                <Skeleton className="size-9 rounded-xl bg-violet-100" />
                <Lines />
              </div>
            ))}
            <Skeleton className="col-span-2 tablet:col-span-4 h-[68px] rounded-2xl bg-white" />
          </div>
          <Skeleton className="h-6 w-52 bg-violet-100" />
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-11 rounded-xl bg-white" />
            <Skeleton className="h-11 rounded-xl bg-white" />
          </div>
        </div>
      </main>
    </>
  )
}
