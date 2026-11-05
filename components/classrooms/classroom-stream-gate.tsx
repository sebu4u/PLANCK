"use client"

import type { ReactNode } from "react"
import { useClassroomAssignmentDraft } from "@/components/classrooms/classroom-assignment-draft-context"
import { InformaticaCatalogClient } from "@/components/catalog/informatica-catalog-client"
import { MatematicaCatalogClient } from "@/components/catalog/matematica-catalog-client"
import ProblemsCatalogClient from "@/components/problems/problems-catalog-client"
import { CLASSROOM_SUBJECT_LABELS, classroomHasProblemCatalog, isClassroomSubject } from "@/lib/classrooms/constants"
import type { Problem } from "@/data/problems"

interface ClassroomStreamGateProps {
  children: ReactNode
  classroomId: string
  isTeacher: boolean
  subject: string | null
  initialProblems: Problem[]
  initialMonthlyFreeSet: string[]
}

export function ClassroomStreamGate({
  children,
  classroomId,
  isTeacher,
  subject,
  initialProblems,
  initialMonthlyFreeSet,
}: ClassroomStreamGateProps) {
  const { addProblem, isPickingForClassroom, selectedProblemIds } = useClassroomAssignmentDraft()

  if (!isTeacher || !isPickingForClassroom(classroomId)) {
    return <>{children}</>
  }

  const picker = {
    selectedProblemIds,
    onAddProblem: addProblem,
  }

  if (subject === "matematica") {
    return <MatematicaCatalogClient initialProblems={[]} assignmentPicker={picker} />
  }

  if (subject === "informatica") {
    return <InformaticaCatalogClient initialProblems={[]} assignmentPicker={picker} />
  }

  if (!classroomHasProblemCatalog(subject)) {
    const label = isClassroomSubject(subject) ? CLASSROOM_SUBJECT_LABELS[subject] : "această materie"
    return (
      <div className="rounded-2xl border border-[#e8eaed] bg-white px-5 py-6 text-sm text-[#374151]">
        Pentru {label} poți da lecții și capitole din traseele de învățare. Nu există încă un catalog de probleme.
      </div>
    )
  }

  return (
    <ProblemsCatalogClient
      initialProblems={initialProblems}
      initialMonthlyFreeSet={initialMonthlyFreeSet}
      layoutVariant="embedded"
      storageKeyPrefix={`classroom-assignment-${classroomId}`}
      assignmentPicker={{
        selectedProblemIds,
        onAddProblem: addProblem,
        classroomId,
      }}
    />
  )
}
