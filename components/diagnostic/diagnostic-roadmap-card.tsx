"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { useRouter } from "next/navigation"
import { BookOpen, Check, ClipboardList, FileText, ListChecks, Loader2 } from "lucide-react"
import { LatexRichText } from "@/components/classrooms/latex-rich-text"
import { useAuth } from "@/components/auth-provider"
import type { DiagnosticRoadmap, RoadmapCurrentStep, RoadmapNode, RoadmapNodeKind, RoadmapNodeStatus } from "@/lib/diagnostic/roadmap"
import { cn } from "@/lib/utils"

const NODE_SIZE = 72
const NODE_DEPTH = 6
const NODE_RADIUS = NODE_SIZE / 2
const CARD_CLEARANCE = 20
const PATH_STROKE = "#d4d4d4"

function formatLift(value: number): string {
  return value.toFixed(1).replace(".", ",")
}

function edgeMask(top: number, bottom: number): string | undefined {
  if (top <= 0 && bottom <= 0) return undefined
  return `linear-gradient(to bottom, transparent 0px, #000 ${Math.max(top, 0)}px, #000 calc(100% - ${Math.max(bottom, 0)}px), transparent 100%)`
}

export function DiagnosticRoadmapCard({
  className,
  fill = false,
  bare = false,
  onPresenceChange,
  roadmapReady = false,
  preloadedRoadmap = null,
}: {
  className?: string
  /** Fill the parent height and scroll the steps without a click. */
  fill?: boolean
  /** Render the plan directly on the page, without the surrounding card. */
  bare?: boolean
  onPresenceChange?: (present: boolean) => void
  /** Parent already resolved the roadmap, including an explicit empty result. */
  roadmapReady?: boolean
  preloadedRoadmap?: DiagnosticRoadmap | null
}) {
  const { user, profile, isStudent, loading } = useAuth()
  const [roadmap, setRoadmap] = useState<DiagnosticRoadmap | null>(
    roadmapReady ? preloadedRoadmap : null,
  )
  const [resolved, setResolved] = useState(roadmapReady)

  useEffect(() => {
    if (roadmapReady) {
      setRoadmap(preloadedRoadmap)
      setResolved(true)
      return
    }

    if (loading) {
      setResolved(false)
      return
    }

    if (!user?.id || !isStudent || profile?.preferred_materie !== "fizica") {
      setRoadmap(null)
      setResolved(true)
      return
    }

    let cancelled = false
    setResolved(false)
    void fetch("/api/diagnostic/roadmap")
      .then(async (response) => {
        if (!response.ok) return null
        const body = (await response.json()) as { roadmap?: DiagnosticRoadmap | null }
        return body.roadmap ?? null
      })
      .then((next) => {
        if (cancelled) return
        setRoadmap(next)
        setResolved(true)
      })
      .catch(() => {
        if (cancelled) return
        setRoadmap(null)
        setResolved(true)
      })

    return () => {
      cancelled = true
    }
  }, [isStudent, loading, preloadedRoadmap, profile?.preferred_materie, roadmapReady, user?.id])

  useEffect(() => {
    if (!resolved) return
    onPresenceChange?.(Boolean(roadmap && roadmap.nodes.length > 0))
  }, [onPresenceChange, resolved, roadmap])

  if (!roadmap || roadmap.nodes.length === 0) return null

  const percent = Math.round(roadmap.progress * 100)
  const currentIndex = roadmap.nodes.findIndex((node) => node.status === "current")

  return (
    <div className={cn(fill ? "flex h-full min-h-0 flex-col" : "min-w-0", className)} data-roadmap="">
      <section
        className={cn(
          bare
            ? "bg-transparent"
            : "rounded-3xl border-2 border-[#e5e5e5] bg-white p-4 shadow-[0_8px_20px_rgba(0,0,0,0.02)]",
          fill && "flex h-full min-h-0 flex-col overflow-hidden",
        )}
      >
        <div className="flex shrink-0 items-baseline justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9aa0b4]">Planul de studiu</p>
          <p className="text-sm font-bold text-[#111111]">{percent}% din traseu</p>
        </div>
        <p className="mt-1 shrink-0 text-sm text-[#6b7280]">
          {roadmap.doneCount} din {roadmap.totalCount} {roadmap.totalCount === 1 ? "pas" : "pași"}
        </p>

        {currentIndex < 0 || !roadmap.current ? (
          <p className="mt-4 text-sm font-semibold text-[#1f6f3a]">Ai parcurs tot planul din test.</p>
        ) : fill ? (
          <FilledVerticalRoadmap nodes={roadmap.nodes} current={roadmap.current} currentIndex={currentIndex} />
        ) : (
          <VerticalRoadmap nodes={roadmap.nodes} current={roadmap.current} currentIndex={currentIndex} />
        )}
      </section>
    </div>
  )
}

export type MapStep = Pick<RoadmapNode, "id" | "kind" | "title" | "href" | "status" | "locked"> & {
  imageUrl?: string | null
  caption?: string
  action?: ReactNode
}

function RoadmapSteps({
  nodes,
  current,
  currentIndex,
}: {
  nodes: MapStep[]
  current: RoadmapCurrentStep | null
  currentIndex: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  return (
    <div ref={containerRef} className="relative py-1">
      <StudyPlanPath containerRef={containerRef} nodes={nodes} />
      <ol className="relative z-[2] flex flex-col gap-y-14">
        {nodes.map((node, index) => (
          <li key={node.id}>
            <PlanStep
              node={node}
              index={index}
              current={node.status === "current" ? current : null}
              isLeft={index % 2 === 0}
            />
          </li>
        ))}
      </ol>
      <span className="sr-only">Pasul curent: {currentIndex + 1}</span>
    </div>
  )
}

export function FilledVerticalRoadmap({
  nodes,
  current,
  currentIndex,
}: {
  nodes: MapStep[]
  current: RoadmapCurrentStep | null
  currentIndex: number
}) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const didRevealRef = useRef(false)
  const [mask, setMask] = useState<string | undefined>(undefined)

  const syncMask = () => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const atTop = scroller.scrollTop <= 2
    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
    setMask(edgeMask(atTop ? 0 : 36, atBottom ? 0 : 36))
  }

  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    didRevealRef.current = false

    const revealCurrent = () => {
      if (didRevealRef.current || scroller.clientHeight <= 0) return
      const previous = scroller.querySelector<HTMLElement>(`[data-step-index="${currentIndex - 1}"]`)
      const currentCard = scroller.querySelector<HTMLElement>(`[data-step-index="${currentIndex}"]`)
      const target = scroller.clientHeight < 360 ? currentCard : previous ?? currentCard
      if (!target) return
      const top =
        target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
      scroller.scrollTop = Math.max(0, top - 8)
      didRevealRef.current = true
      syncMask()
    }

    revealCurrent()
    const observer = new ResizeObserver(revealCurrent)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [currentIndex, nodes])

  return (
    <div className="mt-4 min-h-0 flex-1 overflow-hidden">
      <div
        ref={scrollerRef}
        tabIndex={0}
        onScroll={syncMask}
        aria-label="Derulează pașii"
        className="h-full overflow-y-auto overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
      >
        <RoadmapSteps nodes={nodes} current={current} currentIndex={currentIndex} />
      </div>
    </div>
  )
}

function VerticalRoadmap({
  nodes,
  current,
  currentIndex,
}: {
  nodes: MapStep[]
  current: RoadmapCurrentStep | null
  currentIndex: number
}) {
  const sectionRef = useRef<HTMLElement | null>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [armed, setArmed] = useState(false)
  const [frame, setFrame] = useState({ height: 0, scroll: 0, fadeTop: 0, fadeBottom: 0 })
  const [mask, setMask] = useState<string | undefined>(undefined)
  const frameRef = useRef(frame)
  frameRef.current = frame

  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return

    const measure = () => {
      if (scroller.offsetWidth === 0) return
      const cardAt = (index: number) =>
        scroller.querySelector<HTMLElement>(`[data-step-index="${index}"]`)
      const previous = cardAt(currentIndex - 1)
      const fourth = cardAt(currentIndex + 3)
      const currentCard = cardAt(currentIndex)
      const last = cardAt(nodes.length - 1)
      const startEl = previous ?? currentCard
      const endEl = fourth ?? last
      if (!startEl || !endEl) return

      const base = scroller.getBoundingClientRect().top - scroller.scrollTop
      const start = startEl.getBoundingClientRect().top - base
      const end = endEl.getBoundingClientRect().bottom - base
      const next = {
        height: Math.max(end - start, 0),
        scroll: start,
        fadeTop: previous ? previous.getBoundingClientRect().height : 0,
        fadeBottom: fourth ? fourth.getBoundingClientRect().height : 0,
      }
      if (next.height <= 0) return
      setFrame((previousFrame) =>
        previousFrame.height === next.height &&
        previousFrame.scroll === next.scroll &&
        previousFrame.fadeTop === next.fadeTop &&
        previousFrame.fadeBottom === next.fadeBottom
          ? previousFrame
          : next,
      )
      setMask(edgeMask(next.fadeTop, next.fadeBottom))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [currentIndex, nodes])

  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller || frame.height <= 0) return
    scroller.scrollTop = frame.scroll
  }, [frame])

  useEffect(() => {
    sectionRef.current = scrollerRef.current?.closest("section") ?? null
  }, [])

  useEffect(() => {
    const section = scrollerRef.current?.closest("section")
    if (!section) return
    sectionRef.current = section
    const onClick = (event: MouseEvent) => {
      if ((event.target as HTMLElement).closest("[data-step-card]")) return
      setArmed(true)
      scrollerRef.current?.focus()
    }
    section.addEventListener("click", onClick)
    return () => section.removeEventListener("click", onClick)
  }, [])

  useEffect(() => {
    if (!armed) return
    const onPointerDown = (event: PointerEvent) => {
      const section = sectionRef.current
      if (!section || !event.target || section.contains(event.target as Node)) return
      setArmed(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [armed])

  useEffect(() => {
    const section = sectionRef.current ?? scrollerRef.current?.closest("section")
    if (section) sectionRef.current = section
    if (!section || !armed) return
    const onWheel = (event: WheelEvent) => {
      const scroller = scrollerRef.current
      if (!scroller) return
      const max = scroller.scrollHeight - scroller.clientHeight
      if (max <= 0) return
      const next = Math.min(max, Math.max(0, scroller.scrollTop + event.deltaY))
      if (next === scroller.scrollTop) return
      scroller.scrollTop = next
      event.preventDefault()
    }
    section.addEventListener("wheel", onWheel, { passive: false })
    return () => section.removeEventListener("wheel", onWheel)
  }, [armed])

  const syncMask = () => {
    const scroller = scrollerRef.current
    const resting = frameRef.current
    if (!scroller || resting.height <= 0) return
    const atRest = Math.abs(scroller.scrollTop - resting.scroll) < 3
    if (atRest) {
      setMask(edgeMask(resting.fadeTop, resting.fadeBottom))
      return
    }
    const atTop = scroller.scrollTop <= 2
    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2
    setMask(edgeMask(atTop ? 0 : 48, atBottom ? 0 : 48))
  }

  return (
    <div className="mt-4">
      <div
        ref={scrollerRef}
        tabIndex={armed ? 0 : -1}
        onScroll={syncMask}
        aria-label={armed ? "Derulează pașii planului" : undefined}
        className={cn(
          "relative outline-none",
          armed ? "overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "overflow-hidden",
        )}
        style={
          frame.height > 0
            ? { height: frame.height, maskImage: mask, WebkitMaskImage: mask }
            : undefined
        }
      >
        <RoadmapSteps nodes={nodes} current={current} currentIndex={currentIndex} />
      </div>
    </div>
  )
}

function kindChip(kind: RoadmapNodeKind): string {
  if (kind === "check") return "Test"
  if (kind === "problems") return "Probleme"
  if (kind === "text") return "Lecție"
  return "Capitol"
}

function KindIcon({ kind, className }: { kind: RoadmapNodeKind; className?: string }) {
  if (kind === "check") return <ClipboardList className={className} aria-hidden />
  if (kind === "problems") return <ListChecks className={className} aria-hidden />
  if (kind === "text") return <FileText className={className} aria-hidden />
  return <BookOpen className={className} aria-hidden />
}

function nodePalette(status: RoadmapNodeStatus) {
  if (status === "done") {
    return {
      face: "bg-emerald-500 text-white",
      depth: "bg-emerald-700",
      faceHighlight: "shadow-[inset_0_2px_0_rgba(255,255,255,0.22)]",
    }
  }
  if (status === "current") {
    return {
      face: "bg-[#ffc800] text-[#3d2800]",
      depth: "bg-[#9a6800]",
      faceHighlight: "shadow-[inset_0_2px_0_rgba(255,255,255,0.28)]",
    }
  }
  return {
    face: "bg-[#f3f3f3] text-[#3a3a3a]",
    depth: "bg-[#bdbdbd]",
    faceHighlight: "shadow-[inset_0_2px_0_rgba(255,255,255,0.7)]",
  }
}

function PlanCircle({ node }: { node: MapStep }) {
  const palette = nodePalette(node.status)
  const isCurrent = node.status === "current"
  const isDone = node.status === "done"

  return (
    <div
      data-map-node={node.id}
      className={cn(
        "relative z-[3] shrink-0 rounded-full",
        isCurrent && "fizica-map-node-glow",
        node.locked && "opacity-55",
      )}
      style={{ width: NODE_SIZE, height: NODE_SIZE }}
    >
      <div className="relative h-full w-full overflow-hidden rounded-full">
        <div className={cn("absolute inset-0 rounded-full", palette.depth)} aria-hidden />
        <div
          className={cn(
            "absolute inset-x-0 top-0 flex items-center justify-center rounded-full",
            palette.face,
            palette.faceHighlight,
          )}
          style={{ height: NODE_SIZE - NODE_DEPTH }}
        >
          {node.imageUrl ? (
            <img src={node.imageUrl} alt="" className="relative h-14 w-14 object-contain" loading="lazy" />
          ) : isDone ? (
            <Check className="relative z-[1] h-7 w-7" strokeWidth={3} aria-hidden />
          ) : (
            <KindIcon kind={node.kind} className="relative z-[1] h-7 w-7" />
          )}
        </div>
      </div>
    </div>
  )
}

export function PlanStep({
  node,
  index,
  current,
  isLeft,
}: {
  node: MapStep
  index: number
  current: RoadmapCurrentStep | null
  isLeft: boolean
}) {
  return (
    <div
      className={cn(
        "relative flex w-full items-start gap-3",
        node.status === "current" ? "z-[4]" : "z-[2]",
        isLeft ? "flex-row justify-start pl-1 pr-2" : "flex-row-reverse justify-start pr-1 pl-2",
      )}
    >
      <PlanCircle node={node} />
      <div className="relative z-[5] min-w-0 flex-1 pt-0.5">
        <PlanCard node={node} current={current} index={index} />
      </div>
    </div>
  )
}

function PlanCard({
  node,
  current,
  index,
}: {
  node: MapStep
  current: RoadmapCurrentStep | null
  index: number
}) {
  const isCurrent = node.status === "current"
  const isDone = node.status === "done"
  const marker = { "data-step-card": "", "data-step-index": index, "data-map-card": node.id }
  const chip = node.caption ?? kindChip(node.kind)

  const shell = cn(
    "relative z-[3] flex flex-col rounded-2xl border-[3px] border-b-[6px] px-3",
    isCurrent ? "py-3" : "py-2.5",
    isCurrent
      ? "border-[#ffc800] border-b-[#c68a00] bg-[#ffc800] text-[#2a1f00]"
      : isDone
        ? "border-[#34d399] border-b-[#059669] bg-[#ecfdf5] text-[#065f46]"
        : "border-[#d4d4d4] border-b-[#bdbdbd] bg-[#f3f3f3] text-[#3a3a3a]",
    node.locked && "opacity-55",
  )

  const body = (
    <>
      <h3
        className={cn(
          "font-bold leading-snug [&_.katex]:text-[1em]",
          isCurrent ? "line-clamp-2 text-sm text-[#2a1f00]" : "line-clamp-2 text-xs",
          isDone && "text-[#065f46]",
          !isCurrent && !isDone && "text-[#3a3a3a]",
        )}
      >
        <LatexRichText content={node.title} />
      </h3>
      <div className={cn("flex flex-wrap items-center gap-2", isCurrent ? "mt-2" : "mt-1.5")}>
        {isDone ? (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
            <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
            Rezolvată
          </span>
        ) : (
          <span
            className={cn(
              "inline-flex items-center rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
              isCurrent ? "bg-[#c68a00] text-white" : "bg-[#e4e4e4] text-[#4a4a4a]",
            )}
          >
            {chip}
          </span>
        )}
      </div>
      {node.action}
      {isCurrent && current ? (
        <div className="mt-2">
          {current.gradeLift > 0 ? (
            <p className="mb-2 text-[11px] font-semibold leading-snug text-[#4a3500]">
              Dacă faci pasul ăsta, nota poate crește cu +{formatLift(current.gradeLift)}.
            </p>
          ) : null}
          <GoButton href={current.href} label={current.buttonLabel} />
        </div>
      ) : null}
    </>
  )

  if (isCurrent || node.locked || !node.href) {
    return (
      <article {...marker} className={shell} aria-disabled={node.locked || undefined}>
        {body}
      </article>
    )
  }

  return (
    <a {...marker} href={node.href} className={cn(shell, "block")} aria-label={`${chip}: ${node.title}`}>
      {body}
    </a>
  )
}

function rectRelativeTo(rect: DOMRect, containerRect: DOMRect) {
  return {
    left: rect.left - containerRect.left,
    right: rect.right - containerRect.left,
    top: rect.top - containerRect.top,
    bottom: rect.bottom - containerRect.top,
  }
}

function zigzagPath(
  fromNode: DOMRect,
  toNode: DOMRect,
  fromCard: DOMRect | null,
  toCard: DOMRect | null,
  containerRect: DOMRect,
): string {
  const ax = fromNode.left + fromNode.width / 2 - containerRect.left
  const ay = fromNode.top + fromNode.height / 2 - containerRect.top
  const bx = toNode.left + toNode.width / 2 - containerRect.left
  const by = toNode.top + toNode.height / 2 - containerRect.top
  const startY = ay + NODE_RADIUS
  const endY = by - NODE_RADIUS
  let midY = (startY + endY) / 2
  const horizontalMinX = Math.min(ax, bx)
  const horizontalMaxX = Math.max(ax, bx)

  for (const card of [fromCard, toCard]) {
    if (!card) continue
    const cardRect = rectRelativeTo(card, containerRect)
    const intersectsBand = midY >= cardRect.top - CARD_CLEARANCE && midY <= cardRect.bottom + CARD_CLEARANCE
    const intersectsSpan =
      horizontalMaxX >= cardRect.left - CARD_CLEARANCE && horizontalMinX <= cardRect.right + CARD_CLEARANCE
    if (intersectsBand && intersectsSpan) midY = Math.max(midY, cardRect.bottom + CARD_CLEARANCE)
  }

  const minMidY = startY + CARD_CLEARANCE
  const maxMidY = endY - CARD_CLEARANCE
  midY = Math.min(Math.max(midY, minMidY), maxMidY)
  return `M ${ax} ${startY} L ${ax} ${midY} L ${bx} ${midY} L ${bx} ${endY}`
}

function readStudyPlanPaths(container: HTMLElement, nodes: MapStep[]): { paths: string[]; width: number; height: number } | null {
  if (nodes.length < 2 || container.clientWidth < 1) return null

  const containerRect = container.getBoundingClientRect()
  if (containerRect.width < 1 || containerRect.height < 1) return null

  const nodeById = new Map<string, HTMLElement>()
  const cardById = new Map<string, HTMLElement>()
  container.querySelectorAll<HTMLElement>("[data-map-node]").forEach((element) => {
    const id = element.getAttribute("data-map-node")
    if (id) nodeById.set(id, element)
  })
  container.querySelectorAll<HTMLElement>("[data-map-card]").forEach((element) => {
    const id = element.getAttribute("data-map-card")
    if (id) cardById.set(id, element)
  })

  const paths: string[] = []
  for (let i = 0; i < nodes.length - 1; i++) {
    const fromNode = nodeById.get(nodes[i].id)
    const toNode = nodeById.get(nodes[i + 1].id)
    if (!fromNode || !toNode) return null
    if (fromNode.offsetWidth < 1 || toNode.offsetWidth < 1) return null
    paths.push(
      zigzagPath(
        fromNode.getBoundingClientRect(),
        toNode.getBoundingClientRect(),
        cardById.get(nodes[i].id)?.getBoundingClientRect() ?? null,
        cardById.get(nodes[i + 1].id)?.getBoundingClientRect() ?? null,
        containerRect,
      ),
    )
  }

  return { paths, width: containerRect.width, height: containerRect.height }
}

function StudyPlanPath({
  containerRef,
  nodes,
}: {
  containerRef: RefObject<HTMLDivElement | null>
  nodes: MapStep[]
}) {
  const [paths, setPaths] = useState<string[]>([])
  const [size, setSize] = useState({ width: 0, height: 0 })
  const nodesRef = useRef(nodes)
  const pathsRef = useRef<string[]>([])
  const sizeRef = useRef({ width: 0, height: 0 })
  nodesRef.current = nodes

  const publish = useCallback(() => {
    const container = containerRef.current
    if (!container) return "missing" as const
    const next = readStudyPlanPaths(container, nodesRef.current)
    if (!next) return "missing" as const

    const sizeChanged = sizeRef.current.width !== next.width || sizeRef.current.height !== next.height
    if (sizeChanged) {
      sizeRef.current = { width: next.width, height: next.height }
      setSize(sizeRef.current)
    }

    const previous = pathsRef.current
    const same =
      previous.length === next.paths.length && previous.every((path, index) => path === next.paths[index])
    if (!same) {
      pathsRef.current = next.paths
      setPaths(next.paths)
    }
    return same && !sizeChanged ? ("same" as const) : ("changed" as const)
  }, [containerRef])

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container || nodes.length < 2) return

    let cancelled = false
    let frame = 0
    let attempts = 0
    let stableFrames = 0
    const timeouts: number[] = []

    const measure = () => {
      if (cancelled) return
      const status = publish()
      attempts += 1
      stableFrames = status === "same" ? stableFrames + 1 : 0
      const stillSettling = status !== "same" || attempts < 8 || stableFrames < 4
      if (stillSettling && attempts < 120) frame = window.requestAnimationFrame(measure)
    }

    const schedule = (delay: number) => {
      timeouts.push(window.setTimeout(measure, delay))
    }

    measure()
    schedule(0)
    schedule(50)
    schedule(150)
    schedule(400)
    schedule(800)
    schedule(1600)

    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(container)
    container.querySelectorAll("[data-map-node], [data-map-card]").forEach((element) => {
      resizeObserver.observe(element)
    })

    const mutationObserver = new MutationObserver(() => {
      container.querySelectorAll("[data-map-node], [data-map-card]").forEach((element) => {
        resizeObserver.observe(element)
      })
      measure()
    })
    mutationObserver.observe(container, { childList: true, subtree: true })

    const intersectionObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) measure()
    })
    intersectionObserver.observe(container)

    const onResize = () => measure()
    window.addEventListener("resize", onResize)
    document.fonts?.ready.then(() => {
      if (!cancelled) measure()
    })

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
      timeouts.forEach((timeout) => window.clearTimeout(timeout))
      resizeObserver.disconnect()
      mutationObserver.disconnect()
      intersectionObserver.disconnect()
      window.removeEventListener("resize", onResize)
    }
  }, [containerRef, nodes, publish])

  if (paths.length === 0 || size.width === 0) return null

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-[1] overflow-visible"
      width={size.width}
      height={size.height}
      aria-hidden
    >
      {paths.map((d, index) => (
        <path
          key={index}
          d={d}
          fill="none"
          stroke={PATH_STROKE}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="fizica-map-path-dashed"
        />
      ))}
    </svg>
  )
}

function GoButton({ href, label }: { href: string; label: string }) {
  const router = useRouter()
  const [navigating, setNavigating] = useState(false)

  return (
    <button
      type="button"
      disabled={navigating}
      onClick={() => {
        setNavigating(true)
        router.push(href)
      }}
      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border-[3px] border-b-[5px] border-[#c68a00] border-b-[#9a6800] bg-[#e5a800] px-3 text-sm font-bold text-white disabled:opacity-70"
    >
      {navigating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {label}
    </button>
  )
}

