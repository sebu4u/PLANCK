import { Skeleton } from "@/components/ui/skeleton"

export function ProfileSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-4">
        <Skeleton className="size-16 rounded-full bg-zinc-100" />
        <Skeleton className="h-5 w-28 bg-zinc-100" />
      </div>
      <Skeleton className="h-36 w-full rounded-xl bg-zinc-100" />
    </div>
  )
}

export function StatsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-52 w-full rounded-2xl bg-[#f1f1f1]" />
      <Skeleton className="h-52 w-full rounded-2xl bg-[#f1f1f1]" />
    </div>
  )
}

export function TrackerSkeleton() {
  return (
    <div>
      <Skeleton className="h-52 bg-violet-50 burger:rounded-t-[2rem]" />
      <div className="grid grid-cols-2 gap-3 p-4">
        <Skeleton className="h-36 rounded-3xl bg-violet-100" />
        <Skeleton className="h-36 rounded-3xl bg-amber-100" />
        <Skeleton className="col-span-2 mt-4 h-56 rounded-3xl bg-zinc-50" />
      </div>
    </div>
  )
}
