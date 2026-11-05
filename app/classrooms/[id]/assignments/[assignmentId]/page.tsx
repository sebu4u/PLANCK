import Link from "next/link"
import { redirect } from "next/navigation"
import { AssignmentTeacherToolbar } from "@/components/classrooms/assignment-teacher-toolbar"
import { StudentAssignmentProblems } from "@/components/classrooms/student-assignment-problems"
import { StudentAnalyticsTable } from "@/components/classrooms/student-analytics-table"
import { TeacherAssignmentAttachmentsSection } from "@/components/classrooms/teacher-assignment-attachments"
import { TeacherFeedbackList } from "@/components/classrooms/teacher-feedback-list"
import { ASSIGNMENT_KIND_LABELS, ASSIGNMENT_STATUS_LABELS } from "@/lib/classrooms/constants"
import { getAssignmentStart } from "@/lib/classrooms/extra-server"
import {
  getAssignmentDetails,
  getAssignmentSubmissions,
  getLearningPathChapterCompletionByStudent,
  getClassroomDetailsForUser,
  getClassroomMembers,
  getClassroomsForUser,
  getTeacherAssignmentAttachmentGroups,
  requireAuthenticatedUser,
} from "@/lib/classrooms/server"

const errorMessages: Record<string, string> = {
  invalid_submission: "Selectează un răspuns înainte de trimitere.",
  students_only: "Doar elevii pot trimite răspunsuri.",
  submission_failed: "Nu am putut salva răspunsul.",
  solve_in_catalog_first: "Deschide problema în catalog, rezolv-o acolo, apoi sincronizeaz-o aici.",
  teacher_photos_too_many: "Poți atașa cel mult 5 imagini pentru profesor.",
  teacher_photos_too_large: "Fiecare imagine trebuie să aibă cel mult 5 MB.",
  teacher_photos_bad_type: "Sunt acceptate doar imagini JPG, PNG, WebP sau GIF.",
  teacher_photos_upload_failed: "Răspunsul a fost salvat, dar pozele nu s-au încărcat. Încearcă din nou.",
  assignment_closed: "Tema sau testul este închis. Nu mai poți trimite răspunsuri.",
  assignment_not_open: "Fereastra de lucru încă nu a început.",
  time_expired: "Timpul alocat s-a terminat.",
  catalog_sync_disabled: "Sincronizarea din catalog nu este permisă la acest test.",
}

export default async function AssignmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; assignmentId: string }>
  searchParams: Promise<{ error?: string; saved?: string; reminded?: string }>
}) {
  const { user } = await requireAuthenticatedUser()
  if (!user) {
    redirect("/")
  }

  const { id: classroomId, assignmentId } = await params
  const classroom = await getClassroomDetailsForUser(classroomId, user.id)
  if (!classroom) {
    redirect("/classrooms")
  }

  const assignment = await getAssignmentDetails(classroomId, assignmentId)
  if (!assignment) {
    redirect(`/classrooms/${classroomId}/assignments`)
  }

  const [submissions, members, query, classrooms, start] = await Promise.all([
    getAssignmentSubmissions(classroomId, assignmentId),
    classroom.role === "teacher" ? getClassroomMembers(classroomId) : Promise.resolve([]),
    searchParams,
    classroom.role === "teacher" ? getClassroomsForUser(user.id) : Promise.resolve([]),
    classroom.role === "student" ? getAssignmentStart(assignmentId, user.id) : Promise.resolve(null),
  ])

  const teacherAttachmentGroups =
    classroom.role === "teacher"
      ? await getTeacherAssignmentAttachmentGroups(classroomId, assignmentId, assignment.problems, members)
      : []

  const errorMessage = query.error ? errorMessages[query.error] ?? query.error : undefined
  const showSaved = query.saved === "1"

  const totalProblems = assignment.learningPathChapter?.itemCount ?? assignment.problems.length
  const students = members.filter((member) => member.role === "student")
  const chapterCompletion =
    classroom.role === "teacher" && assignment.learningPathChapter
      ? await getLearningPathChapterCompletionByStudent(
          assignment.learningPathChapter.id,
          students.map((student) => student.user_id),
        )
      : null
  const submittedStudentIds = chapterCompletion
    ? new Set(
        students
          .filter((student) => (chapterCompletion.get(student.user_id) ?? 0) >= totalProblems && totalProblems > 0)
          .map((student) => student.user_id),
      )
    : new Set(submissions.map((entry) => entry.student_id))
  const partialCount = students.filter((student) => {
    const count = chapterCompletion
      ? (chapterCompletion.get(student.user_id) ?? 0)
      : submissions.filter((entry) => entry.student_id === student.user_id).length
    return count > 0 && count < totalProblems
  }).length
  const unreviewedPhotoCount = teacherAttachmentGroups.reduce((sum, group) => sum + group.signed_urls.length, 0)

  const teacherRows =
    classroom.role === "teacher"
      ? students.map((student) => {
          const studentSubmissions = submissions.filter((entry) => entry.student_id === student.user_id)
          const correct = chapterCompletion
            ? (chapterCompletion.get(student.user_id) ?? 0)
            : studentSubmissions.filter((entry) => entry.is_correct).length
          const score = totalProblems > 0 ? Math.round((correct / totalProblems) * 100) : 0
          return {
            user_id: student.user_id,
            name: student.name,
            email: student.email,
            correct,
            total: totalProblems,
            score,
          }
        })
      : []

  const problemStats =
    classroom.role === "teacher"
      ? assignment.problems.map((problem) => {
          const problemSubmissions = submissions.filter((entry) => entry.problem_id === problem.id)
          const correct = problemSubmissions.filter((entry) => entry.is_correct).length
          const studentCount = students.length
          const correctRate = studentCount > 0 ? Math.round((correct / studentCount) * 100) : 0
          return {
            problem_id: problem.id,
            title: problem.title,
            correctRate,
          }
        })
      : []

  const studentSubmissions = submissions.filter((entry) => entry.student_id === user.id)
  const canSubmit = assignment.status === "published"
  const hideResults = assignment.kind === "test" && assignment.status !== "closed"
  const deadlineText = assignment.deadline
    ? new Date(assignment.deadline).toLocaleString("ro-RO", { dateStyle: "short", timeStyle: "short" })
    : "Fără termen limită"
  const problemCountLabel = assignment.learningPathChapter
    ? assignment.learningPathChapter.title
    : `${assignment.problems.length} ${assignment.problems.length === 1 ? "problemă" : "probleme"}`

  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <h1 className="min-w-0 flex-1 text-2xl font-semibold leading-tight tracking-tight text-[#111827] md:text-3xl lg:text-4xl">
            {assignment.title}
          </h1>
          <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#6b7280]">
            <span>{ASSIGNMENT_KIND_LABELS[assignment.kind]} · {ASSIGNMENT_STATUS_LABELS[assignment.status]}</span>
            <span className="whitespace-nowrap">Termen: {deadlineText}</span>
            <span className="whitespace-nowrap">{problemCountLabel}</span>
          </div>
        </div>
        {assignment.description ? (
          <p className="max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-[#4b5563]">
            {assignment.description}
          </p>
        ) : null}
      </header>

      {errorMessage ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</div>
      ) : null}
      {showSaved ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Salvarea a reușit.
        </div>
      ) : null}
      {query.reminded === "1" ? (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
          Restanțierii au primit o notificare.
        </div>
      ) : null}

      {classroom.role === "teacher" ? (
        <>
          <AssignmentTeacherToolbar
            classroomId={classroomId}
            assignmentId={assignmentId}
            title={assignment.title}
            description={assignment.description}
            deadline={assignment.deadline}
            status={assignment.status}
            kind={assignment.kind}
            latePolicy={assignment.late_policy}
            submittedCount={submittedStudentIds.size}
            studentCount={students.length}
            partialCount={partialCount}
            unreviewedPhotoCount={unreviewedPhotoCount}
            classrooms={classrooms}
          />
          <TeacherAssignmentAttachmentsSection groups={teacherAttachmentGroups} />
          <TeacherFeedbackList
            classroomId={classroomId}
            assignmentId={assignmentId}
            members={members}
            submissions={submissions}
          />
          <StudentAnalyticsTable rows={teacherRows} problemStats={problemStats} />
        </>
      ) : assignment.learningPathChapter ? (
        <div className="space-y-3 rounded-2xl border border-[#e5e7eb] bg-white p-5">
          <p className="text-sm text-[#4b5563]">
            Capitol din traseu: <span className="font-semibold text-[#111827]">{assignment.learningPathChapter.title}</span>
          </p>
          <p className="text-sm text-[#6b7280]">
            {assignment.learningPathChapter.completedCount}/{assignment.learningPathChapter.itemCount} itemi parcurși.
            Pe planul gratuit, capitolul acesta nu consumă itemii gratuiți.
          </p>
          <Link
            href={assignment.learningPathChapter.href}
            className="inline-flex rounded-full bg-[#111827] px-4 py-2 text-sm font-semibold text-white"
          >
            Deschide capitolul
          </Link>
        </div>
      ) : (
        <StudentAssignmentProblems
          classroomId={classroomId}
          assignmentId={assignmentId}
          problems={assignment.problems}
          submissions={studentSubmissions}
          canSubmit={canSubmit}
          hideResults={hideResults}
          shuffleOptions={assignment.shuffle_options}
          allowCatalogSync={assignment.allow_catalog_sync && assignment.kind !== "test"}
          kind={assignment.kind}
          timeLimitMinutes={assignment.time_limit_minutes}
          startedAt={start?.started_at ?? null}
          windowEnd={assignment.window_end}
        />
      )}
    </div>
  )
}
