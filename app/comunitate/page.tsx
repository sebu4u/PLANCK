import { MobileTabPage } from "@/components/mobile-tab-pages"
import { identity, roster } from "./meditatii/data"
import type { Metadata } from "next"
import { Navigation } from "@/components/navigation"
import { getAssignmentsForUser, getClassroomsForUser } from "@/lib/classrooms/server"
import { pageTitle } from "@/lib/metadata"
import { MOBILE_BOTTOM_NAV_PADDING_CLASS } from "@/lib/mobile-app-nav"
import { cn } from "@/lib/utils"
import { CommunityHub } from "./community-hub"

export const metadata: Metadata = {
  title: pageTitle("Comunitate"),
  robots: { index: false, follow: false },
}

export default async function CommunityPage() {
  const ctx = await identity("/comunitate")
  const { user } = ctx
  const [classrooms, assignments, students] = await Promise.all([
    getClassroomsForUser(user.id, { includeArchived: true }),
    getAssignmentsForUser(user.id),
    ctx.admin ? [] : roster(ctx).catch(() => []),
  ])
  const tutoringLabel = ctx.admin ? "Elevii mei" : students.length ? "Pregătirea mea" : null
  const classroomIds = new Set(classrooms.filter(({ archived_at }) => !archived_at).map(({ id }) => id))

  return (
    <MobileTabPage href="/comunitate">
      <Navigation />
      <main className={cn("min-h-dvh bg-[#f5f4f2] pt-14 burger:h-dvh burger:min-h-0 burger:overflow-hidden burger:pt-16", MOBILE_BOTTOM_NAV_PADDING_CLASS)}>
        <CommunityHub
          tutoringLabel={tutoringLabel}
          userId={user.id}
          classrooms={classrooms}
          assignments={assignments
            .filter(({ classroom_id }) => classroomIds.has(classroom_id))
            .map(({ id, title, classroom_id, classroom_name, deadline, kind }) => ({
              id, title, classroom_id, classroom_name, deadline, kind,
            }))}
        />
      </main>
    </MobileTabPage>
  )
}
