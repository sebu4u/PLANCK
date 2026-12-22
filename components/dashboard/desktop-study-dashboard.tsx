"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { TextReview } from "@/components/physics-text/review"
import { useRouter } from "next/navigation"
import {
  ArrowRight, Award, BookOpen, Check, ChevronDown, ChevronsRight, ClipboardCheck,
  Orbit, Play, Flame, ListChecks, Loader2, RotateCcw, Route, Shuffle,
} from "lucide-react"
import type { UserStats } from "@/lib/dashboard-data"
import type { DiagnosticRoadmap, RoadmapNodeStatus } from "@/lib/diagnostic/roadmap"
import type { PracticeSubjectId } from "@/lib/practice-subject"
import { getLearningPathLessonHref } from "@/lib/learning-path-routes"
import { withDashboardItemReturn } from "@/lib/learning-path-item-return"
import { LatexRichText } from "@/components/classrooms/latex-rich-text"
import { DiagnosticStartCard } from "@/components/diagnostic/diagnostic-start-card"
import { InvataPersonalizedCourseEntry } from "@/components/invata/invata-personalized-course-entry"
import { PremiumUpgradeBanner } from "@/components/premium-upgrade-banner"
import { dashboardPathHref, pathErrorMessage, type DashboardPath } from "./free-mobile/student-current-path-card"
import { DashboardGradeChart } from "./cards/dashboard-grade-chart"
import { DashboardRankCard } from "./cards/dashboard-rank-card"
import { StudyPlanProblemsPanel } from "./cards/dashboard-study-plan-column"
import { MobilePathMenu } from "./free-mobile/mobile-path-menu"
import { DailyLessonBanner } from "./daily-lesson-banner"
import styles from "./desktop-study.module.css"

interface Props {
  dailyLessonUsed: boolean
  pathMenu: React.ComponentProps<typeof MobilePathMenu>
  path: DashboardPath | null
  plan: DiagnosticRoadmap | null
  userId: string
  profileGrade?: string | number | null
  subject: PracticeSubjectId
  stats: UserStats
  studentName: string
  showPremium: boolean
  hideDiagnostic: boolean
}

type Step = {
  id: string
  title: string
  status: RoadmapNodeStatus
  href: string
  label: string
  image?: string | null
  exercise?: boolean
  detail?: string
}

function studySteps(plan: DiagnosticRoadmap | null, path: DashboardPath | null): Step[] {
  if (plan?.nodes.length) {
    return plan.nodes.map(node => ({
      ...node,
      href: node.locked ? "" : node.href,
      label: { chapter: "Învață", problems: "Exerciții", check: "Evaluare", text: "Lectură" }[node.kind],
      exercise: node.kind === "problems" || node.kind === "check",
      detail: node.status === "current" && plan.current?.gradeLift
        ? `+${plan.current.gradeLift.toLocaleString("ro-RO")} puncte estimate` : undefined,
    }))
  }
  if (!path) return []
  const { snapshot, chapter, lessons, locked } = path
  const index = lessons.findIndex(lesson => lesson.id === snapshot.currentLessonId)
  const { completed, total } = snapshot.currentLessonProgress
  return lessons.map((lesson, i) => ({
    ...lesson,
    image: lesson.image_url || chapter.icon_url,
    status: snapshot.finished || i < index ? "done" : i === index ? "current" : "upcoming",
    href: locked || i > index ? "" : withDashboardItemReturn(getLearningPathLessonHref(chapter, lesson)),
    label: "Învață",
    detail: i === index && total ? `${completed} din ${total} pași` : undefined,
  }))
}

const tabs = [
  { title: "Învață", icon: BookOpen },
  { title: "Evaluare", icon: ClipboardCheck },
  { title: "Recapitulare", icon: RotateCcw },
]

export function DesktopStudyDashboard(props: Props) {
  const { stats, userId, studentName, showPremium } = props
  return (
    <main className={styles.layout}>
      <StudyPanel {...props} />
      <aside className={styles.side} aria-label="Progresul tău">
        <section className={styles.grade}>
          <div className={styles.medal} aria-hidden="true"><Award /><Award /><Award /></div>
          <DashboardGradeChart compact={false} className={styles.chart} />
          <p>Graficul arată cum ar putea evolua nota ta până la examen, pornind de la nivelul estimat acum.</p>
        </section>
        <dl className={styles.stats}>
          <div><dt><ListChecks />Probleme rezolvate</dt><dd>{stats.problems_solved_total}</dd></div>
          <div><dt><Flame />Zile consecutive</dt><dd>{stats.current_streak}</dd></div>
        </dl>
        <ProjectileLab />
        <DashboardRankCard rank={stats.rank} elo={stats.elo} studentName={studentName} userId={userId} />
        {showPremium && <PremiumUpgradeBanner compact className="rounded-2xl" />}
      </aside>
    </main>
  )
}

type PanelProps = Pick<Props, "dailyLessonUsed" | "path" | "plan" | "userId" | "profileGrade" | "subject" | "hideDiagnostic"> & { mobile?: boolean; pathMenu?: Props["pathMenu"] }

export function StudyPanel({ dailyLessonUsed, pathMenu, path, plan, userId, profileGrade, subject, hideDiagnostic, mobile = false }: PanelProps) {
  const [tab, setTab] = useState(0)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "recapitulare") setTab(2)
  }, [])
  const [expanded, setExpanded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  const jumpIndex = useRef<number | null>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const steps = studySteps(plan, path)
  const [firstStep, setFirstStep] = useState<number | null>(null)
  const visible = mobile ? steps.slice(firstStep ?? Math.max(0, steps.findIndex(step => step.status === "current"))) : steps
  const current = steps.find(step => step.status === "current")
  const done = steps.filter(step => step.status === "done")
  const review = done.filter(step => step.href)
  const hasPlan = Boolean(plan?.nodes.length)
  const showTrial = dailyLessonUsed && !hasPlan && Boolean(path)
  const title = hasPlan ? plan?.current?.chapterTitle || "Planul de studiu" : path?.chapter.title
  const progress = path?.snapshot.currentLessonProgress
  const partial = current && progress?.total ? progress.completed / progress.total : 0
  const percent = Math.floor(100 * (hasPlan && plan ? plan.progress : (done.length + partial) / (steps.length || 1)))
  const cta = hasPlan ? plan?.current?.buttonLabel : path?.locked ? "Deblochează" : path?.snapshot.hasStarted ? "Continuă" : "Începe"

  useLayoutEffect(() => {
    const root = viewport.current
    if (!root || tab !== 0) return
    if (mobile) {
      if (jumpIndex.current !== null) {
        root.previousElementSibling?.scrollIntoView({ block: "start" })
        jumpIndex.current = null
      }
      return
    }
    if (expanded) {
      root.scrollTop = 0
      return
    }
    const index = jumpIndex.current
    jumpIndex.current = null
    const reveal = () => {
      const row = index === null
        ? root.querySelector<HTMLElement>('[aria-current="step"]')
        : root.querySelectorAll("article")[index]
      if (row && root.clientHeight) {
        root.scrollTop += row.getBoundingClientRect().top - root.getBoundingClientRect().top - 24
      }
    }
    reveal()
    const observer = new ResizeObserver(reveal)
    observer.observe(root)
    return () => observer.disconnect()
  }, [tab, current?.id, expanded, mobile])

  async function resume() {
    if (!current || busy) return
    setBusy(true)
    setError("")
    try {
      router.push(!hasPlan && path ? await dashboardPathHref(path) : current.href)
    } catch (cause) {
      setBusy(false)
      setError(pathErrorMessage(cause))
    }
  }

  return (
    <section className={mobile ? `${styles.study} ${styles.mobile}` : styles.study}>
        <nav className={styles.tabs} aria-label="Activități de studiu">
          {tabs.map(({ title, icon: Icon }, i) => (
            <button type="button" key={title} aria-pressed={tab === i} onClick={() => setTab(i)}>
              <Icon size={16} />{title}
            </button>
          ))}
        </nav>

        {tab === 0 && (
          <>
            {showTrial ? <DailyLessonBanner /> : (
              <header className={styles.header}>
                <div className={styles.ring} style={{ background: `conic-gradient(#7044ef ${percent}%, #d7ceff 0)` }}>
                  <span>{percent}%</span>
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="font-bold leading-tight">{title || "Alege primul traseu"}</h1>
                  <p className="mt-1 text-sm">{hasPlan ? "Planul tău de studiu" : "Traseul tău"} · {done.length}/{steps.length} {hasPlan ? "pași" : "lecții"}</p>
                </div>
                {mobile ? (
                  steps.length ? (
                    <button type="button" className={styles.toggle} aria-label={expanded ? "Închide lista" : "Vezi toți pașii"}
                      aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                      <ChevronDown size={20} className={expanded ? "rotate-180" : ""} />
                    </button>
                  ) : <a className={styles.toggle} href="/invata?tab=trasee" aria-label="Alege un traseu"><ArrowRight /></a>
                ) : <div className={styles.tools}>
                  {!!steps.length && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                    <Route size={16} />{expanded ? "Închide lista" : hasPlan ? "Vezi planul de studiu" : "Vezi lecțiile"}
                    <ChevronDown size={16} className={expanded ? "rotate-180" : ""} />
                  </button>}
                  {pathMenu && <MobilePathMenu {...pathMenu} desktopTrigger={<><Shuffle size={16} />Schimbă traseul</>} />}
                </div>}
              </header>
            )}
            <div className={styles.scroll} ref={viewport}>
              {done.length === steps.length && steps.length > 0 && (
                <button className={styles.notice} type="button" onClick={() => setTab(2)}>
                  <Check /> Ai terminat toți pașii. Recapitulează <ArrowRight />
                </button>
              )}
              {expanded ? (
                <ol className={styles.list}>
                  {steps.map((step, i) => (
                    <li key={step.id}>
                      <button type="button" onClick={() => {
                        if (mobile) setFirstStep(i)
                        jumpIndex.current = i
                        setExpanded(false)
                      }}>
                        {i + 1}. <LatexRichText content={step.title} />
                        {step.status === "done" && <Check size={18} />}
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <ol className={styles.map}>
                  {Array.from({ length: Math.ceil(visible.length / 2) }, (_, row) => (
                    <li key={row} className={styles.pair}>
                      {visible[row * 2 + 1] && (
                        <svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
                          <path d="M0 0 H180 Q200 0 200 20 V180 Q200 200 220 200 H400" vectorEffect="non-scaling-stroke" />
                        </svg>
                      )}
                      {visible.slice(row * 2, row * 2 + 2).map(step => (
                        <article key={step.id} data-status={step.status} aria-current={step.status === "current" ? "step" : undefined}>
                          <div className={styles.node}>
                            {step.image ? <img src={step.image} alt="" /> : step.exercise ? <ListChecks /> : <BookOpen />}
                          </div>
                          <div className={styles.card}>
                            <h2><LatexRichText content={step.title} /></h2>
                            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                              <strong>{step.status === "done" ? "Finalizat" : step.label}</strong>
                              {step.status === "current" && (step.detail || "Citește și exersează")}
                            </div>
                            {step.status === "current" && (
                              <>
                                <button type="button" className="relative" disabled={busy} onClick={resume}>
                                  {cta === "Începe" && !busy && (
                                    <span aria-hidden="true" className="dashboard-start-glow pointer-events-none !absolute inset-0 rounded-[inherit] motion-reduce:hidden" />
                                  )}
                                  {busy ? <Loader2 className="animate-spin" /> : <ChevronsRight />}{cta || "Continuă"}
                                </button>
                                {error && <p role="alert" className="mt-2 text-sm">{error}</p>}
                              </>
                            )}
                            {step.status !== "current" && step.href && (
                              <a href={step.href}>{step.status === "done" ? "Recapitulează" : "Deschide"} <ArrowRight size={16} /></a>
                            )}
                          </div>
                        </article>
                      ))}
                    </li>
                  ))}
                </ol>
              )}
              {mobile && <a className={styles.notice} href="/invata?tab=trasee"><Shuffle size={17} />Schimbă traseul <ArrowRight size={18} /></a>}
              <InvataPersonalizedCourseEntry className="mx-auto my-6 w-full max-w-2xl" />
            </div>
          </>
        )}

        {tab === 1 && (
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto py-4">
            <DiagnosticStartCard variant="panel" hidden={hideDiagnostic} />
            <a href="/teste" className={styles.notice}><ClipboardCheck />Vezi testele disponibile <ArrowRight /></a>
            <div className={mobile ? "h-[65dvh] min-h-80" : "min-h-72 flex-1"}>
              <StudyPlanProblemsPanel userId={userId} profileGrade={profileGrade} preferredSubject={subject} />
            </div>
          </div>
        )}
        {tab === 2 && (
          <div className={styles.scroll}>
            <h2 className="my-5 text-xl font-bold">Recapitulare</h2>
            <TextReview empty={
              <button type="button" className={styles.notice} onClick={() => setTab(0)}>
                Lecțiile finalizate și întrebările greșite vor apărea aici. Înapoi la traseu <ArrowRight />
              </button>
            }>
              {review.length > 0 && (
                <ol className={styles.list}>
                  {review.map(step => <li key={step.id}><a href={step.href}><RotateCcw size={17} /><LatexRichText content={step.title} /><ArrowRight size={18} /></a></li>)}
                </ol>
              )}
            </TextReview>
          </div>
        )}
      </section>
  )
}

// Same scale on both axes. With a fixed speed, the range peaks at 45°.
function ProjectileLab() {
  const [angle, setAngle] = useState(45)
  const [launch, setLaunch] = useState(0)
  const ball = useRef<SVGGElement>(null)
  const radians = angle * Math.PI / 180
  const speed = 15
  const gravity = 9.81
  const flight = 2 * speed * Math.sin(radians) / gravity
  const range = speed * Math.cos(radians) * flight
  const height = gravity * flight ** 2 / 8
  const scale = 12
  const dx = range * scale
  const dy = height * scale

  useEffect(() => {
    const node = ball.current
    if (!node) return
    node.setAttribute("transform", "translate(0 0)")
    if (!launch) return
    let frame: number
    const start = performance.now()
    const draw = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / (flight * 1000)))
      node.setAttribute("transform", `translate(${dx * t} ${-4 * dy * t * (1 - t)})`)
      if (t < 1) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [dx, dy, flight, launch])

  return (
    <section className={styles.lab} aria-label="Simulare de aruncare oblică">
      <h2><Orbit size={19} aria-hidden /> Aruncare oblică</h2>
      <p>Viteză inițială de 15 m/s · Fără aer</p>
      <svg viewBox="0 0 310 154" role="img" aria-label={`Traiectorie la ${angle} de grade`}>
        <g transform="translate(16 139)">
          <path d="M-8 0 H286" stroke="#b6adff" strokeWidth="2" />
          <path d={`M0 0 Q${dx / 2} ${-2 * dy} ${dx} 0`} fill="none" stroke="#58efde" strokeWidth="2.5" strokeDasharray="3 6" strokeLinecap="round" />
          <circle cx={dx} r="5" fill="#58efde" />
          <g ref={ball}>
            <circle r="12" fill="#ffb143" opacity=".24" />
            <circle r="7" fill="#ffb143" />
            <circle cx="-2" cy="-2" r="2" fill="#fff5c3" />
          </g>
        </g>
      </svg>
      <div className={styles.readout}>
        <span>Unghi <b>{angle}°</b></span>
        <span>Bătaie <b>{range.toFixed(1).replace(".", ",")} m</b></span>
      </div>
      <div className={styles.controls}>
        <input type="range" min="10" max="70" value={angle} aria-label="Unghi de lansare" aria-valuetext={`${angle} de grade`}
          onChange={event => {
            setLaunch(0)
            setAngle(event.currentTarget.valueAsNumber)
          }}
        />
        <button type="button" onClick={() => setLaunch(n => n + 1)}>
          <Play size={14} fill="currentColor" /> Lansează
        </button>
      </div>
    </section>
  )
}
