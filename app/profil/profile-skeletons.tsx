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
