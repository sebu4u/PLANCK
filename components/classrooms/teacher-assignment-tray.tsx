"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { useFormStatus } from "react-dom"
import { Check, Loader2, X } from "lucide-react"
import { createAssignmentAction } from "@/app/classrooms/actions"
import { AssignmentDraftFields } from "@/components/classrooms/assignment-draft-fields"
import { useAuth } from "@/components/auth-provider"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MOBILE_BOTTOM_NAV_FAB_OFFSET_CLASS } from "@/lib/mobile-app-nav"
import { supabase } from "@/lib/supabaseClient"
import { cn } from "@/lib/utils"

export interface TrayProblem {
  id: string
  title: string
}

interface TrayContextValue {
  items: TrayProblem[]
  isSelected: (problemId: string) => boolean
  toggle: (problem: TrayProblem) => void
  remove: (problemId: string) => void
  clear: () => void
}

const TrayContext = createContext<TrayContextValue | null>(null)
const STORAGE_KEY = "planck-teacher-assignment-tray"

function readStoredItems(): TrayProblem[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (row): row is TrayProblem =>
        Boolean(row) &&
        typeof row === "object" &&
        typeof (row as TrayProblem).id === "string" &&
        (row as TrayProblem).id.length > 0 &&
        typeof (row as TrayProblem).title === "string",
    )
  } catch {
    return []
  }
}

export function TeacherAssignmentTrayProvider({ children }: { children: ReactNode }) {
  const { isTeacher } = useAuth()
  const [items, setItems] = useState<TrayProblem[]>([])
  const [ready, setReady] = useState(false)
  const [composerOpen, setComposerOpen] = useState(false)

  useEffect(() => {
    setItems(readStoredItems())
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      if (items.length === 0) sessionStorage.removeItem(STORAGE_KEY)
      else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // ignore storage errors
    }
  }, [items, ready])

  const toggle = useCallback((problem: TrayProblem) => {
    setItems((prev) =>
      prev.some((item) => item.id === problem.id)
        ? prev.filter((item) => item.id !== problem.id)
        : [...prev, { id: problem.id, title: problem.title.trim() || "Exercițiu" }],
    )
  }, [])

  const remove = useCallback((problemId: string) => {
    setItems((prev) => prev.filter((item) => item.id !== problemId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<TrayContextValue>(
    () => ({
      items,
      isSelected: (problemId) => items.some((item) => item.id === problemId),
      toggle,
      remove,
      clear,
    }),
    [clear, items, remove, toggle],
  )

  return (
    <TrayContext.Provider value={value}>
      {children}
      {isTeacher && items.length > 0 ? (
        <div
          className={cn(
            "pointer-events-none fixed inset-x-0 bottom-4 z-[220] flex justify-center px-4",
            MOBILE_BOTTOM_NAV_FAB_OFFSET_CLASS,
          )}
        >
          <div className="pointer-events-auto flex max-w-xl items-center gap-2 rounded-full border border-[#dbe5f0] bg-white py-2 pl-4 pr-2 shadow-[0_12px_40px_rgba(15,23,42,0.18)]">
            <span className="min-w-0 truncate text-sm font-semibold text-[#111827]">
              {items.length === 1 ? "1 exercițiu în temă" : `${items.length} exerciții în temă`}
            </span>
            <button
              type="button"
              onClick={clear}
              className="rounded-full px-2 py-1 text-xs font-medium text-[#5f6368] hover:bg-[#f3f4f6]"
            >
              Golește
            </button>
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="rounded-full bg-[#1a73e8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1557b0]"
            >
              Creează tema
            </button>
          </div>
        </div>
      ) : null}
      {isTeacher ? (
        <AssignmentComposer
          open={composerOpen}
          onOpenChange={setComposerOpen}
          items={items}
          onRemove={remove}
          onCreated={clear}
        />
      ) : null}
    </TrayContext.Provider>
  )
}

export function AddToAssignmentButton({ problemId, title }: { problemId: string; title: string }) {
  const { isTeacher, profileSyncedUserId, user } = useAuth()
  const tray = useContext(TrayContext)
  if (!tray || !user || profileSyncedUserId !== user.id || !isTeacher || !problemId) return null

  const selected = tray.isSelected(problemId)

  return (
    <button
      type="button"
      onClick={() => tray.toggle({ id: problemId, title })}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition",
        selected
          ? "border-emerald-600/30 bg-emerald-50 text-emerald-800"
          : "border-[#1a73e8]/30 bg-white text-[#1a73e8] hover:bg-[#e8f0fe]",
      )}
    >
      {selected ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
      {selected ? "În temă" : "Adaugă la o temă"}
    </button>
  )
}

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className={cn(
        "inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_0_#5b21b6]",
        (disabled || pending) && "cursor-not-allowed opacity-60",
      )}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {pending ? "Se creează…" : "Creează tema"}
    </button>
  )
}

function AssignmentComposer({
  open,
  onOpenChange,
  items,
  onRemove,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: TrayProblem[]
  onRemove: (id: string) => void
  onCreated: () => void
}) {
  const { user } = useAuth()
  const [classrooms, setClassrooms] = useState<{ id: string; name: string }[]>([])
  const [classroomId, setClassroomId] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [deadline, setDeadline] = useState("")
  const [kind, setKind] = useState<"homework" | "test">("homework")
  const [status, setStatus] = useState<"draft" | "published">("published")
  const [latePolicy, setLatePolicy] = useState<"accept" | "mark_late" | "block">("accept")
  const [windowStart, setWindowStart] = useState("")
  const [windowEnd, setWindowEnd] = useState("")
  const [timeLimitMinutes, setTimeLimitMinutes] = useState("")
  const [shuffleOptions, setShuffleOptions] = useState(false)

  useEffect(() => {
    if (!open || !user) return
    let cancelled = false
    void supabase
      .from("classrooms")
      .select("id, name")
      .eq("teacher_id", user.id)
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (cancelled) return
        const rows = (data ?? []).filter((row) => row.id && row.name)
        setClassrooms(rows.map((row) => ({ id: row.id, name: row.name })))
        setClassroomId((current) => current || rows[0]?.id || "")
      })
    return () => {
      cancelled = true
    }
  }, [open, user])

  const canSubmit = title.trim().length > 0 && classroomId.length > 0 && items.length > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideClose
        overlayClassName="z-[300] bg-black/35 backdrop-blur-[2px]"
        className="fixed left-1/2 top-1/2 z-[300] flex h-[min(82vh,54rem)] w-[min(94vw,56rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col gap-0 overflow-hidden rounded-[28px] border border-[#dbe5f0] bg-white p-0 shadow-[0_28px_90px_rgba(15,23,42,0.24)]"
      >
        <div className="relative flex shrink-0 items-start border-b border-[#e8eaed] px-4 py-3 pr-14 md:px-5">
          <div>
            <DialogTitle className="text-left text-lg font-semibold text-[#111827]">Temă nouă</DialogTitle>
            <p className="mt-1 text-sm text-[#5f6368]">Alege clasa și detaliile. Exercițiile de mai jos intră în temă.</p>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="absolute right-3 top-3 rounded-full p-2 text-[#5f6368] hover:bg-[#eef1f6]"
            aria-label="Închide"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          action={createAssignmentAction}
          onSubmit={() => onCreated()}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-6">
            <input type="hidden" name="classroom_id" value={classroomId} />
            <input type="hidden" name="title" value={title.trim()} />
            <input type="hidden" name="description" value={description.trim()} />
            <input type="hidden" name="deadline" value={deadline} />
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="status" value={status} />
            <input type="hidden" name="late_policy" value={latePolicy} />
            <input type="hidden" name="window_start" value={windowStart} />
            <input type="hidden" name="window_end" value={windowEnd} />
            <input type="hidden" name="time_limit_minutes" value={timeLimitMinutes} />
            {shuffleOptions ? <input type="hidden" name="shuffle_options" value="true" /> : null}
            {items.map((item) => (
              <input key={item.id} type="hidden" name="problem_ids" value={item.id} />
            ))}

            <div className="space-y-2">
              <p className="text-sm font-medium text-[#111827]">Exerciții ({items.length})</p>
              <ul className="space-y-2">
                {items.map((item, index) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#e8eaed] px-3 py-2"
                  >
                    <span className="min-w-0 truncate text-sm text-[#111827]">
                      {index + 1}. {item.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemove(item.id)}
                      className="shrink-0 text-xs font-medium text-[#5f6368] hover:text-[#111827]"
                    >
                      Scoate
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <label htmlFor="tray-classroom" className="text-sm font-medium text-[#111827]">
                Clasă
              </label>
              {classrooms.length === 0 ? (
                <p className="text-sm text-[#5f6368]">Nu ai încă o clasă. Creează una, apoi revino aici.</p>
              ) : (
                <Select value={classroomId} onValueChange={setClassroomId}>
                  <SelectTrigger id="tray-classroom">
                    <SelectValue placeholder="Selectează clasa" />
                  </SelectTrigger>
                  <SelectContent>
                    {classrooms.map((classroom) => (
                      <SelectItem key={classroom.id} value={classroom.id}>
                        {classroom.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="tray-title" className="text-sm font-medium text-[#111827]">
                Titlu
              </label>
              <Input id="tray-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} />
            </div>
            <div className="space-y-2">
              <label htmlFor="tray-description" className="text-sm font-medium text-[#111827]">
                Descriere
              </label>
              <Textarea
                id="tray-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="tray-deadline" className="text-sm font-medium text-[#111827]">
                Termen limită
              </label>
              <Input
                id="tray-deadline"
                type="datetime-local"
                value={deadline}
                onChange={(event) => setDeadline(event.target.value)}
              />
            </div>
            <AssignmentDraftFields
              kind={kind}
              status={status}
              latePolicy={latePolicy}
              windowStart={windowStart}
              windowEnd={windowEnd}
              timeLimitMinutes={timeLimitMinutes}
              shuffleOptions={shuffleOptions}
              onKind={setKind}
              onStatus={setStatus}
              onLatePolicy={setLatePolicy}
              onWindowStart={setWindowStart}
              onWindowEnd={setWindowEnd}
              onTimeLimit={setTimeLimitMinutes}
              onShuffle={setShuffleOptions}
            />
          </div>
          <div className="border-t border-[#e8eaed] p-4" style={{ "--start-glow-tint": "rgba(221, 211, 255, 0.84)" } as CSSProperties}>
            <SubmitButton disabled={!canSubmit} />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
