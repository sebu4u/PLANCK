"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type UIEvent } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination"
import { useAuth } from "@/components/auth-provider"
import { PROBLEMS_BG_AVATAR_SRC } from "@/lib/planck-catalog-avatar"
import { cn } from "@/lib/utils"
import { SubjectCatalogLayout } from "@/components/catalog/subject-catalog-layout"
import { type FilterState } from "@/components/problems/problems-catalog-sidebar"
import { mapNumericClassToLabel } from "@/lib/catalog-class-labels"
import {
  MATEMATICA_CATALOG_CHAPTER_OPTIONS,
  MATEMATICA_CATALOG_CLASS_OPTIONS,
  mergeMatematicaChaptersByClass,
} from "@/lib/matematica-catalog-chapters"
import {
  buildProgressByClass,
  DIFFICULTY_ORDER,
  filterSubjectCatalogProblems,
  PROBLEMS_PER_PAGE,
} from "@/lib/catalog-subject-utils"
import { MathProblem } from "@/components/math-problems/types"
import {
  MatematicaCatalogCard,
  MatematicaCatalogCardSkeleton,
} from "@/components/math-problems/matematica-catalog-card"
import { PracticeSubjectSwitcher } from "@/components/exerseaza/practice-subject-switcher"
import { CatalogMobileTopBanner } from "@/components/catalog/catalog-mobile-top-banner"

const STORAGE_PREFIX = "matematicaCatalog"
const VALID_PROGRESS: FilterState["progress"][] = ["Toate", "Nerezolvate", "Rezolvate"]

const MATEMATICA_CLASS_CARD_COPY: Record<(typeof MATEMATICA_CATALOG_CLASS_OPTIONS)[number], { title: string; subtitle: string }> = {
  "a 9-a": { title: "Clasa a IX-a", subtitle: "Algebră și geometrie de bază" },
  "a 10-a": { title: "Clasa a X-a", subtitle: "Funcții, ecuații și geometrie" },
  "a 11-a": { title: "Clasa a XI-a", subtitle: "Analiză, trigonometrie și combinatorică" },
}

function getStorageKey(key: string, namespace = "") {
  return `${STORAGE_PREFIX}${namespace ? `:${namespace}` : ""}:${key}`
}

function loadStoredFilters(storageKey: string): FilterState | null {
  try {
    const raw = sessionStorage.getItem(storageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object") return null
    const o = parsed as Record<string, unknown>
    if (
      typeof o.search !== "string" ||
      typeof o.category !== "string" ||
      typeof o.difficulty !== "string" ||
      typeof o.chapter !== "string" ||
      typeof o.class !== "string" ||
      !VALID_PROGRESS.includes(o.progress as FilterState["progress"])
    ) {
      return null
    }
    return {
      search: o.search,
      category: o.category,
      difficulty: o.difficulty,
      progress: o.progress as FilterState["progress"],
      class: o.class,
      chapter: o.chapter,
    }
  } catch {
    return null
  }
}

function loadStoredPage(storageKey: string): number | null {
  try {
    const raw = sessionStorage.getItem(storageKey)
    if (raw == null) return null
    const n = parseInt(raw, 10)
    if (!Number.isFinite(n) || n < 1) return null
    return n
  } catch {
    return null
  }
}

function loadStoredSelectedClass(storageKey: string): string | null {
  try {
    const storedClass = sessionStorage.getItem(storageKey)
    if (storedClass && MATEMATICA_CATALOG_CLASS_OPTIONS.includes(storedClass as (typeof MATEMATICA_CATALOG_CLASS_OPTIONS)[number])) {
      return storedClass
    }
  } catch {
    // ignore
  }
  return null
}

function saveStoredFilters(storageKey: string, filters: FilterState) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(filters))
  } catch {
    // ignore
  }
}

function saveStoredPage(storageKey: string, page: number) {
  try {
    sessionStorage.setItem(storageKey, String(page))
  } catch {
    // ignore
  }
}

interface MatematicaCatalogClientProps {
  initialProblems: MathProblem[]
  initialChapter?: string
  assignmentPicker?: {
    selectedProblemIds: string[]
    onAddProblem: (problemId: string) => void
  }
}

export function MatematicaCatalogClient({ initialProblems, initialChapter, assignmentPicker }: MatematicaCatalogClientProps) {
  const { isAdmin } = useAuth()

  const storageNamespace = assignmentPicker ? "assignment" : ""
  const filtersStorageKey = getStorageKey("filters", storageNamespace)
  const pageStorageKey = getStorageKey("page", storageNamespace)
  const selectedClassStorageKey = getStorageKey("selectedClass", storageNamespace)
  const selectedProblemIds = useMemo(
    () => new Set(assignmentPicker?.selectedProblemIds ?? []),
    [assignmentPicker?.selectedProblemIds],
  )

  const normalizedInitialChapter = typeof initialChapter === "string" ? initialChapter.trim() : ""
  const defaultFilters: FilterState = {
    search: "",
    category: "Toate",
    difficulty: "Toate",
    progress: "Toate",
    class: "Toate",
    chapter: normalizedInitialChapter || "Toate",
  }

  const restoredFiltersRef = useRef<FilterState | null | undefined>(undefined)
  if (restoredFiltersRef.current === undefined) {
    restoredFiltersRef.current = loadStoredFilters(filtersStorageKey)
  }
  const restoredFilters = restoredFiltersRef.current

  const restoredSelectedClassRef = useRef<string | null | undefined>(undefined)
  if (restoredSelectedClassRef.current === undefined) {
    restoredSelectedClassRef.current = loadStoredSelectedClass(selectedClassStorageKey)
  }

  const restoredPageRef = useRef<number | null | undefined>(undefined)
  if (restoredPageRef.current === undefined) {
    restoredPageRef.current = loadStoredPage(pageStorageKey)
  }

  const initialFilters =
    restoredFilters && normalizedInitialChapter && restoredFilters.chapter === "Toate"
      ? { ...restoredFilters, chapter: normalizedInitialChapter }
      : (restoredFilters ?? defaultFilters)

  const [filters, setFilters] = useState<FilterState>(initialFilters)
  const [currentPage, setCurrentPage] = useState(restoredPageRef.current ?? 1)
  const hasRestoredFiltersRef = useRef(Boolean(restoredFilters))
  const [problems, setProblems] = useState<MathProblem[]>(initialProblems)
  const [loading, setLoading] = useState(initialProblems.length === 0)
  const [solvedProblems, setSolvedProblems] = useState<string[]>([])
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [selectedClassGate, setSelectedClassGate] = useState<string | null>(restoredSelectedClassRef.current)
  const [sidebarScrolling, setSidebarScrolling] = useState(false)
  const sidebarScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Route loading.tsx already painted the catalog skeleton — skip repeating it on first fetch.
  const suppressInitialGridSkeletonRef = useRef(true)

  // Always ask for class on first visit; restore from sessionStorage within the same tab session.
  const requiresClassSelection = true
  const catalogReady = Boolean(selectedClassGate)
  const effectiveUserClass = selectedClassGate ?? MATEMATICA_CATALOG_CLASS_OPTIONS[0]

  const chapterOptions = useMemo(() => {
    const fromDb: Record<string, string[]> = {}
    for (const problem of problems) {
      const classLabel = mapNumericClassToLabel(problem.class)
      const chapter = problem.chapter?.trim()
      if (!classLabel || !chapter) continue
      if (!fromDb[classLabel]) fromDb[classLabel] = []
      if (!fromDb[classLabel].includes(chapter)) fromDb[classLabel].push(chapter)
    }
    return {
      ...MATEMATICA_CATALOG_CHAPTER_OPTIONS,
      ...mergeMatematicaChaptersByClass(fromDb),
    }
  }, [problems])

  const sidebarConfig = useMemo(
    () => ({
      classOptions: MATEMATICA_CATALOG_CLASS_OPTIONS,
      chapterOptions,
      difficultyOptions: ["Ușor", "Mediu", "Avansat"] as const,
      showProgress: true,
    }),
    [chapterOptions],
  )

  const fetchProblems = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from("math_problems")
        .select("id, title, description, statement, tags, class, difficulty, chapter, image_url, youtube_url, created_at, updated_at")
        .eq("is_active", true)
        .order("created_at", { ascending: false })

      if (!error && data) {
        setProblems(
          data.map((item) => ({
            ...item,
            tags: Array.isArray(item.tags) ? item.tags : [],
            chapter: typeof item.chapter === "string" ? item.chapter : "",
          })) as MathProblem[],
        )
      }
    } catch (error) {
      console.error("[matematica-catalog] Failed to fetch problems:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialProblems.length === 0) {
      void fetchProblems()
    }
  }, [fetchProblems, initialProblems.length])

  useEffect(() => {
    if (!loading) {
      suppressInitialGridSkeletonRef.current = false
    }
  }, [loading])

  useEffect(() => {
    if (hasRestoredFiltersRef.current) return
    if (!selectedClassGate) return
    if (filters.class !== "Toate") return

    setFilters((prev) => ({
      ...prev,
      class: selectedClassGate,
      chapter: "Toate",
    }))
  }, [filters.class, selectedClassGate])

  useEffect(() => {
    saveStoredFilters(filtersStorageKey, filters)
  }, [filters, filtersStorageKey])

  useEffect(() => {
    saveStoredPage(pageStorageKey, currentPage)
  }, [currentPage, pageStorageKey])

  const filteredProblems = useMemo(
    () =>
      filterSubjectCatalogProblems({
        problems,
        filters,
        solvedIds: solvedProblems,
        getClassLabel: (problem) => mapNumericClassToLabel(problem.class),
        getChapter: (problem) => problem.chapter?.trim() || null,
        getId: (problem) => problem.id,
        getSearchText: (problem) => [
          problem.title,
          problem.statement ?? "",
          problem.description ?? "",
          problem.id,
          ...(Array.isArray(problem.tags) ? problem.tags : []),
        ],
      }),
    [filters, problems, solvedProblems],
  )

  const sortedProblems = useMemo(() => {
    return [...filteredProblems].sort((a, b) => {
      const aRank = DIFFICULTY_ORDER[a.difficulty] ?? 99
      const bRank = DIFFICULTY_ORDER[b.difficulty] ?? 99
      if (aRank !== bRank) return aRank - bRank

      const aSolved = solvedProblems.includes(a.id)
      const bSolved = solvedProblems.includes(b.id)
      if (aSolved !== bSolved) return aSolved ? 1 : -1

      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }, [filteredProblems, solvedProblems])

  const paginationData = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(sortedProblems.length / PROBLEMS_PER_PAGE))
    const startIndex = (currentPage - 1) * PROBLEMS_PER_PAGE
    return {
      totalPages,
      paginatedProblems: sortedProblems.slice(startIndex, startIndex + PROBLEMS_PER_PAGE),
    }
  }, [currentPage, sortedProblems])

  const progressByClass = useMemo(
    () =>
      buildProgressByClass({
        problems,
        solvedIds: solvedProblems,
        chapterOptions,
        getClassLabel: (problem) => mapNumericClassToLabel(problem.class),
        getChapter: (problem) => problem.chapter?.trim() || null,
        getId: (problem) => problem.id,
      }),
    [chapterOptions, problems, solvedProblems],
  )

  const handleProblemUpdated = useCallback((updated: MathProblem) => {
    setProblems((prev) => prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)))
  }, [])

  const handleFilterChange = useCallback((nextFilters: FilterState) => {
    setFilters(nextFilters)
    setCurrentPage(1)
    setMobileSidebarOpen(false)
  }, [])

  const selectClassAndOpenCatalog = (classValue: (typeof MATEMATICA_CATALOG_CLASS_OPTIONS)[number]) => {
    const nextFilters = { ...filters, class: classValue, chapter: "Toate" as const }
    setSelectedClassGate(classValue)
    setFilters(nextFilters)
    setCurrentPage(1)
    try {
      sessionStorage.setItem(selectedClassStorageKey, classValue)
      saveStoredFilters(filtersStorageKey, nextFilters)
      saveStoredPage(pageStorageKey, 1)
    } catch {
      // ignore
    }
  }

  const handleSidebarScroll = useCallback((_event: UIEvent<HTMLDivElement>) => {
    setSidebarScrolling(true)
    if (sidebarScrollTimeoutRef.current) clearTimeout(sidebarScrollTimeoutRef.current)
    sidebarScrollTimeoutRef.current = setTimeout(() => {
      setSidebarScrolling(false)
      sidebarScrollTimeoutRef.current = null
    }, 600)
  }, [])

  useEffect(() => {
    return () => {
      if (sidebarScrollTimeoutRef.current) clearTimeout(sidebarScrollTimeoutRef.current)
    }
  }, [])

  return (
    <SubjectCatalogLayout
      catalogReady={catalogReady}
      onSelectClass={(cls) => selectClassAndOpenCatalog(cls as (typeof MATEMATICA_CATALOG_CLASS_OPTIONS)[number])}
      classOptions={MATEMATICA_CATALOG_CLASS_OPTIONS}
      classCardCopy={MATEMATICA_CLASS_CARD_COPY}
      embedded={Boolean(assignmentPicker)}
      title={assignmentPicker ? "Alege exercițiile" : "Probleme de matematica"}
      subtitle={
        assignmentPicker
          ? "Catalog de matematică. Adaugă problemele potrivite pentru tema clasei."
          : "Exerseaza pe capitole, urmareste progresul si deschide rapid orice problema."
      }
      filters={filters}
      onFilterChange={handleFilterChange}
      progressByClass={progressByClass}
      totalProblems={problems.length}
      filteredCount={filteredProblems.length}
      effectiveUserClass={effectiveUserClass}
      sidebarConfig={sidebarConfig}
      mobileSidebarOpen={mobileSidebarOpen}
      setMobileSidebarOpen={setMobileSidebarOpen}
      sidebarScrolling={sidebarScrolling}
      onSidebarScroll={handleSidebarScroll}
      onProblemsScroll={() => {}}
      topSlot={<CatalogMobileTopBanner />}
      headerPrefix={
        assignmentPicker ? null : (
        <div className="hidden burger:block">
          <PracticeSubjectSwitcher currentSubject="matematica" />
        </div>
        )
      }
    >
      <div className="relative pt-2">
        <div
          aria-hidden
          className="pointer-events-none absolute right-2 top-0 z-0 -translate-y-[65%] sm:right-4 sm:-translate-y-[68%] lg:right-[8%] lg:-translate-y-[72%] xl:right-[11%]"
        >
          <img
            src={PROBLEMS_BG_AVATAR_SRC}
            alt=""
            className="h-auto w-[110px] select-none sm:w-[120px] lg:w-[145px]"
          />
        </div>

        <div className="relative z-10 animate-fade-in-up">
          {loading && !suppressInitialGridSkeletonRef.current ? (
            <div className="grid gap-4 pt-1 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 8 }).map((_, index) => (
                <MatematicaCatalogCardSkeleton key={index} />
              ))}
            </div>
          ) : loading ? (
            <div className="min-h-[16rem]" aria-busy="true" aria-label="Se încarcă problemele" />
          ) : paginationData.paginatedProblems.length > 0 ? (
            <>
              <div className="grid gap-4 pt-1 sm:grid-cols-2 lg:grid-cols-3">
                {paginationData.paginatedProblems.map((problem) => (
                  <MatematicaCatalogCard
                    key={problem.id}
                    problem={problem}
                    solved={solvedProblems.includes(problem.id)}
                    isAdmin={isAdmin}
                    onUpdated={handleProblemUpdated}
                    assignmentActions={
                      assignmentPicker
                        ? {
                            selected: selectedProblemIds.has(problem.id),
                            onAdd: () => assignmentPicker.onAddProblem(problem.id),
                          }
                        : undefined
                    }
                  />
                ))}
              </div>

              <div className="mt-6 flex justify-center">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                        disabled={currentPage === 1}
                        className="rounded-full border-[#0b0c0f]/20 bg-white text-[#2c2f33] hover:bg-[#f5f4f2] disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                    </PaginationItem>

                    {Array.from({ length: paginationData.totalPages }, (_, i) => i + 1).map((page) => (
                      <PaginationItem key={page}>
                        <Button
                          variant={page === currentPage ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          className={cn(
                            "rounded-full border-[#0b0c0f]/20 bg-white text-[#2c2f33] hover:bg-[#f5f4f2]",
                            page === currentPage && "border-[#0b0c0f] bg-[#0b0c0f] text-white hover:bg-[#0b0c0f]",
                          )}
                        >
                          {page}
                        </Button>
                      </PaginationItem>
                    ))}

                    <PaginationItem>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage((page) => Math.min(paginationData.totalPages, page + 1))}
                        disabled={currentPage === paginationData.totalPages}
                        className="rounded-full border-[#0b0c0f]/20 bg-white text-[#2c2f33] hover:bg-[#f5f4f2] disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-[#0b0c0f]/10 bg-white px-8 py-12 text-center shadow-sm">
              <p className="text-lg text-[#0b0c0f]">Nu s-au gasit probleme pentru filtrele selectate.</p>
              <Button
                onClick={() =>
                  handleFilterChange({
                    search: "",
                    category: "Toate",
                    difficulty: "Toate",
                    progress: "Toate",
                    class: effectiveUserClass,
                    chapter: "Toate",
                  })
                }
                className="mt-6 rounded-full bg-[#0b0c0f] px-6 py-2 text-sm font-semibold text-white hover:bg-[#222428]"
              >
                Reseteaza filtrele
              </Button>
            </div>
          )}
        </div>
      </div>
    </SubjectCatalogLayout>
  )
}
