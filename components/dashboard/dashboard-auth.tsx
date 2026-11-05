"use client"

import { useCallback, useEffect, useRef, useState, useMemo } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { useSubscriptionPlan } from "@/hooks/use-subscription-plan"
import { supabase } from "@/lib/supabaseClient"
import { Navigation } from "@/components/navigation"
import { LoadingVideoOverlay } from "@/components/loading-video-overlay"
import { DashboardClientWrapper } from "@/components/dashboard/dashboard-client-wrapper"
import { DashboardSidebarProvider } from "@/components/dashboard/dashboard-sidebar-context"
import type { RecommendedLesson } from "@/components/dashboard/cards/learn-physics-card"
import type {
  UserStats,
  DailyChallenge,
  RoadmapStep,
  Recommendation,
  ContinueLearningItem,
  Achievement,
  LearningInsights,
  UserTask,
  DashboardUpdate,
  Project,
} from "@/lib/dashboard-data"
import { withDashboardItemReturn } from "@/lib/learning-path-item-return"
import {
  getLearningPathChapters,
  getLearningPathLessonsByChapterId,
  getLastWorkedLearningPathChapterIdForUser,
  getLearningPathChapterDashboardSnapshot,
  getLearningPathResumeHrefForUser,
  type LearningPathChapter,
  type LearningPathLesson,
} from "@/lib/supabase-learning-paths"
import { DashboardGradeChart } from "@/components/dashboard/cards/dashboard-grade-chart"
import { DashboardLearningPathsCarousel } from "@/components/dashboard/cards/dashboard-learning-paths-carousel"
import { DashboardStudyPlanColumn } from "@/components/dashboard/cards/dashboard-study-plan-column"
import { FreeMobileDashboard } from "@/components/dashboard/free-mobile/free-mobile-dashboard"
import { PlanckPassDesktopShell } from "@/components/dashboard/free-mobile/planckpass-desktop-shell"
import { PlanckPassMobileShell } from "@/components/dashboard/free-mobile/planckpass-sheet"
import { DashboardRankCard } from "@/components/dashboard/cards/dashboard-rank-card"
import { WelcomeBackOverlay } from "@/components/dashboard/welcome-back-overlay"
import { PrizeWheelDashboardOverlay } from "@/components/prize-wheel/prize-wheel-dashboard-overlay"
import { DashboardUnusedPrizeNudge } from "@/components/prize-wheel/dashboard-unused-prize-nudge"
import { DashboardOpenWheelNudge } from "@/components/prize-wheel/dashboard-open-wheel-nudge"
import { PremiumUpgradeBanner } from "@/components/premium-upgrade-banner"
import { DiagnosticStartCard } from "@/components/diagnostic/diagnostic-start-card"
import { DiagnosticNextStepCard } from "@/components/diagnostic/diagnostic-next-step-card"
import { FreePlanComparisonOverlay } from "@/components/invata/free-plan-comparison-overlay"
import { FirstPathUnlockOverlay } from "@/components/dashboard/first-path-unlock-overlay"
import type { FirstPathChoice } from "@/lib/learning-path-keys"
import { MOBILE_BOTTOM_NAV_OFFSET_CLASS } from "@/lib/mobile-app-nav"
import { useSocialProofTrigger } from "@/hooks/engagement/use-social-proof-trigger"
import { PracticeSubjectSwitcher } from "@/components/exerseaza/practice-subject-switcher"
import { useProductGuideBlocking } from "@/components/product-guide/product-guide-blocking"
import { usePlanckPassIntro } from "@/components/planckpass/planckpass-season-intro-gate"
import { getDashboardPrimaryLearningPathSlug, practiceSubjectFromProfile } from "@/lib/practice-subject"
import type { DiagnosticRoadmap } from "@/lib/diagnostic/roadmap"
import {
  SUBJECT_CHANGE_CELEBRATION_COMPLETE_EVENT,
  type SubjectChangeCelebrationCompleteDetail,
} from "@/lib/subject-change-celebration"
import {
  clearLearningPathUnlocksStaleToken,
  PLANCK_PATH_KEYS_CHANGED_EVENT,
  readLearningPathUnlockEpoch,
  readLearningPathUnlocksStaleToken,
} from "@/lib/learning-path-key-events"
import {
  getPrizeWheelLiveRefreshDelay,
  getPrizeWheelOpenDismissedStorageKey,
  PRIZE_WHEEL_CAMPAIGN_START_AT,
} from "@/lib/prize-wheel/campaign"

export function DashboardAuth() {
  const router = useRouter()
  const { user, loading: authLoading, profile, isStudent, isAdmin, isDev, profileSyncedUserId } = useAuth()
  const { isPaid } = useSubscriptionPlan()
  const { setBlocked: setProductGuideBlocked } = useProductGuideBlocking()
  const { isOpen: showPlanckPassIntro, isPending: planckPassIntroPending } = usePlanckPassIntro()
  const [firstPathGate, setFirstPathGate] = useState<"loading" | "open" | "closed">("loading")
  const holdDashboardOverlays = showPlanckPassIntro || planckPassIntroPending || firstPathGate !== "closed"
  const [loading, setLoading] = useState(true)
  const isInitialLoadRef = useRef(true)
  const isFetchingRef = useRef(false)
  const realtimeUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const [showWelcomeBack, setShowWelcomeBack] = useState(false)
  const [welcomeCtaLoading, setWelcomeCtaLoading] = useState(false)
  const [premiumUpgradeOpen, setPremiumUpgradeOpen] = useState(false)
  const [studyRoadmap, setStudyRoadmap] = useState<DiagnosticRoadmap | null | undefined>(undefined)
  const hasStudyPlan = Boolean(studyRoadmap && studyRoadmap.nodes.length > 0)
  const [showPrizeWheel, setShowPrizeWheel] = useState(false)
  const [showOpenWheelNudge, setShowOpenWheelNudge] = useState(false)
  const [firstPathChoices, setFirstPathChoices] = useState<FirstPathChoice[]>([])
  const [dashboardData, setDashboardData] = useState<{
    stats: UserStats
    recommendedLessons: RecommendedLesson[]
    challenge: DailyChallenge | null
    roadmap: RoadmapStep[]
    recommendations: Recommendation[]
    continueItems: ContinueLearningItem[]
    achievements: Achievement[]
    insights: LearningInsights
    tasks: UserTask[]
    updates: DashboardUpdate[]
    eloTodayGain: number
    eloWeekGain: number
    eloHistory: number[]
    lastProject: Project | null
    dashboardLearningPaths: LearningPathChapter[]
    dashboardLessonsByChapter: Record<string, LearningPathLesson[]>
    dashboardStartHrefByChapter: Record<string, string>
    dashboardLevelByChapter: Record<string, number>
    dashboardHasStartedByChapter: Record<string, boolean>
  dashboardLessonProgressByChapter: Record<string, { completed: number; total: number }>
  dashboardCurrentLessonTitleByChapter: Record<string, string | null>
  dashboardUnlockedChapterIds: string[]
} | null>(null)

  useSocialProofTrigger({
    enabled:
      Boolean(user?.id) &&
      !authLoading &&
      !loading &&
      !showWelcomeBack &&
      !showPrizeWheel &&
      !holdDashboardOverlays,
    solvedTotal: dashboardData?.stats.problems_solved_total,
  })

  useEffect(() => {
    if (authLoading) return
    if (!user || !isStudent) {
      setFirstPathGate("closed")
      return
    }

    let cancelled = false
    setFirstPathGate("loading")
    void fetch("/api/learning-path/keys", { credentials: "same-origin" })
      .then(async (response) => {
        if (!response.ok) return null
        return (await response.json()) as { needsFirstPathPick?: boolean; paths?: FirstPathChoice[] }
      })
      .then((data) => {
        if (cancelled) return
        if (data?.needsFirstPathPick && data.paths && data.paths.length > 0) {
          setFirstPathChoices(data.paths)
          setFirstPathGate("open")
          return
        }
        setFirstPathGate("closed")
      })
      .catch(() => {
        if (!cancelled) setFirstPathGate("closed")
      })

    return () => {
      cancelled = true
    }
  }, [authLoading, isStudent, user?.id])

  useEffect(() => {
    setProductGuideBlocked("welcome-back", showWelcomeBack)
    setProductGuideBlocked("premium-upgrade", premiumUpgradeOpen)
    setProductGuideBlocked("prize-wheel", showPrizeWheel)
    setProductGuideBlocked("first-path", firstPathGate === "open")
    return () => {
      setProductGuideBlocked("welcome-back", false)
      setProductGuideBlocked("premium-upgrade", false)
      setProductGuideBlocked("prize-wheel", false)
      setProductGuideBlocked("first-path", false)
    }
  }, [
    setProductGuideBlocked,
    showWelcomeBack,
    premiumUpgradeOpen,
    showPrizeWheel,
    firstPathGate,
  ])

  const refreshDashboardLearningPaths = useCallback(
    async (preferredMaterie: string | null | undefined) => {
      if (!user?.id) return

      const staleToken = readLearningPathUnlocksStaleToken()
      const unlockEpoch = readLearningPathUnlockEpoch()
      try {
        const learningPathsData = await fetchDashboardLearningPaths(user.id, preferredMaterie)
        if (
          readLearningPathUnlocksStaleToken() !== staleToken ||
          readLearningPathUnlockEpoch() !== unlockEpoch
        ) {
          return
        }
        const pathPatch = dashboardLearningPathPatch(learningPathsData)
        setDashboardData((prev) => {
          if (!prev) return prev
          return { ...prev, ...pathPatch }
        })
        patchDashboardLearningPathSessionCache(user.id, pathPatch)
        clearLearningPathUnlocksStaleToken(staleToken)
      } catch (error) {
        console.error("[dashboard] Failed to refresh learning paths after subject change:", error)
      }
    },
    [user?.id],
  )

  useEffect(() => {
    if (authLoading || !user?.id) return

    const refreshPaths = () => {
      void refreshDashboardLearningPaths(profile?.preferred_materie)
    }
    const refreshPathsIfUnlocksChanged = () => {
      if (document.hidden) return
      if (readLearningPathUnlocksStaleToken()) refreshPaths()
    }

    window.addEventListener(PLANCK_PATH_KEYS_CHANGED_EVENT, refreshPaths)
    window.addEventListener("pageshow", refreshPathsIfUnlocksChanged)
    document.addEventListener("visibilitychange", refreshPathsIfUnlocksChanged)

    return () => {
      window.removeEventListener(PLANCK_PATH_KEYS_CHANGED_EVENT, refreshPaths)
      window.removeEventListener("pageshow", refreshPathsIfUnlocksChanged)
      document.removeEventListener("visibilitychange", refreshPathsIfUnlocksChanged)
    }
  }, [authLoading, profile?.preferred_materie, refreshDashboardLearningPaths, user?.id])

  useEffect(() => {
    const handleSubjectChangeCelebrationComplete = (event: Event) => {
      const detail = (event as CustomEvent<SubjectChangeCelebrationCompleteDetail>).detail
      if (!detail?.to) return
      void refreshDashboardLearningPaths(detail.to)
    }

    window.addEventListener(
      SUBJECT_CHANGE_CELEBRATION_COMPLETE_EVENT,
      handleSubjectChangeCelebrationComplete,
    )

    return () => {
      window.removeEventListener(
        SUBJECT_CHANGE_CELEBRATION_COMPLETE_EVENT,
        handleSubjectChangeCelebrationComplete,
      )
    }
  }, [refreshDashboardLearningPaths])

  useEffect(() => {
    if (authLoading) return

    if (!user) {
      router.push('/')
      return
    }

    const fetchDashboardData = async () => {
      // Prevent multiple simultaneous fetches
      if (isFetchingRef.current) return
      isFetchingRef.current = true

      try {
        // Check cache in dev mode
        const cacheKey = `dashboard_cache_v3_${user.id}`
        const cacheExpiry = 5 * 60 * 1000 // 5 minutes
        const isDev = process.env.NODE_ENV === 'development'

        const staleTokenAtStart = readLearningPathUnlocksStaleToken()
        const unlockEpochAtStart = readLearningPathUnlockEpoch()
        const unlocksChanged = Boolean(staleTokenAtStart)
        if (isDev && !unlocksChanged && typeof window !== 'undefined') {
          const cached = sessionStorage.getItem(cacheKey)
          if (cached) {
            const { data, timestamp } = JSON.parse(cached)
            if (Date.now() - timestamp < cacheExpiry) {
              setDashboardData(data)
              setLoading(false)
              isInitialLoadRef.current = false
              isFetchingRef.current = false
              // Cache can predate a path unlock. Refresh the cards, and keep the
              // rest of the snapshot updating quietly.
              void refreshDashboardLearningPaths(profile?.preferred_materie)
              fetchDashboardDataBackground(user.id, cacheKey, true, profile?.preferred_materie)
              return
            }
          }
        }

        // Fetch ALL data before showing the dashboard
        const [
          statsData,
          recommendedLessonsData,
          challengeData,
          roadmapData,
          recommendationsData,
          achievementsData,
          tasksData,
          updatesData,
          eloQuickStats,
          eloHistoryData,
          learningPathsData,
        ] = await Promise.all([
          fetchUserStats(user.id),
          fetchRandomLessons(),
          fetchDailyChallenge(user.id),
          fetchUserRoadmap(user.id),
          fetchRecommendations(user.id),
          fetchAchievements(user.id),
          fetchUserTasks(user.id),
          fetchDashboardUpdates(),
          fetchEloQuickStats(user.id),
          fetchEloHistory(user.id),
          fetchDashboardLearningPaths(user.id, profile?.preferred_materie),
        ])

        const continueLearningData = await fetchContinueLearning()
        const lastProjectData = await fetchLastProject(user.id)

        let freshLearningPaths = learningPathsData
        let staleToken = staleTokenAtStart
        let unlockEpoch = unlockEpochAtStart
        if (readLearningPathUnlockEpoch() !== unlockEpoch) {
          unlockEpoch = readLearningPathUnlockEpoch()
          staleToken = readLearningPathUnlocksStaleToken()
          freshLearningPaths = await fetchDashboardLearningPaths(user.id, profile?.preferred_materie)
        }
        const unlocksStillMatch =
          readLearningPathUnlockEpoch() === unlockEpoch &&
          readLearningPathUnlocksStaleToken() === staleToken

        // Set complete data all at once
        const completeData = {
          stats: statsData,
          recommendedLessons: recommendedLessonsData,
          challenge: challengeData,
          roadmap: roadmapData,
          recommendations: recommendationsData,
          continueItems: continueLearningData,
          achievements: achievementsData,
          insights: getLearningInsightsPlaceholder(),
          tasks: tasksData,
          updates: updatesData,
          eloTodayGain: eloQuickStats.todayGain,
          eloWeekGain: eloQuickStats.weekGain,
          eloHistory: eloHistoryData,
          lastProject: lastProjectData,
          ...dashboardLearningPathPatch(freshLearningPaths),
        }

        setDashboardData(completeData)
        if (unlocksStillMatch) {
          clearLearningPathUnlocksStaleToken(staleToken)
        } else {
          void refreshDashboardLearningPaths(profile?.preferred_materie)
        }

        // Cache in dev mode. Skip a snapshot that started before the latest unlock.
        if (isDev && unlocksStillMatch && typeof window !== 'undefined') {
          sessionStorage.setItem(cacheKey, JSON.stringify({
            data: completeData,
            timestamp: Date.now(),
          }))
        }

        // Only set loading to false after ALL data is loaded
        setLoading(false)
        isInitialLoadRef.current = false
        isFetchingRef.current = false
      } catch (error) {
        console.error('Error fetching dashboard data:', error)
        setLoading(false)
        isInitialLoadRef.current = false
        isFetchingRef.current = false
      }
    }

    const fetchDashboardDataBackground = async (
      userId: string,
      cacheKey: string,
      silent: boolean = false,
      preferredMaterie?: string | null,
    ) => {
      const staleTokenAtStart = readLearningPathUnlocksStaleToken()
      const unlockEpochAtStart = readLearningPathUnlockEpoch()
      try {
        // Fetch all data in parallel for cache update
        const [
          statsData,
          recommendedLessonsData,
          challengeData,
          roadmapData,
          recommendationsData,
          achievementsData,
          tasksData,
          updatesData,
          eloQuickStats,
          eloHistoryData,
          learningPathsData,
        ] = await Promise.all([
          fetchUserStats(userId),
          fetchRandomLessons(),
          fetchDailyChallenge(userId),
          fetchUserRoadmap(userId),
          fetchRecommendations(userId),
          fetchAchievements(userId),
          fetchUserTasks(userId),
          fetchDashboardUpdates(),
          fetchEloQuickStats(userId),
          fetchEloHistory(userId),
          fetchDashboardLearningPaths(userId, preferredMaterie),
        ])

        const continueLearningData = await fetchContinueLearning()
        const lastProjectData = await fetchLastProject(userId)
        if (
          readLearningPathUnlocksStaleToken() !== staleTokenAtStart ||
          readLearningPathUnlockEpoch() !== unlockEpochAtStart
        ) {
          return
        }

        const fullData = {
          stats: statsData,
          recommendedLessons: recommendedLessonsData,
          challenge: challengeData,
          roadmap: roadmapData,
          recommendations: recommendationsData,
          continueItems: continueLearningData,
          achievements: achievementsData,
          insights: getLearningInsightsPlaceholder(),
          tasks: tasksData,
          updates: updatesData,
          eloTodayGain: eloQuickStats.todayGain,
          eloWeekGain: eloQuickStats.weekGain,
          eloHistory: eloHistoryData,
          lastProject: lastProjectData,
          dashboardLearningPaths: learningPathsData.chapters,
          dashboardLessonsByChapter: learningPathsData.lessonsByChapter,
          dashboardStartHrefByChapter: learningPathsData.startHrefByChapterId,
          dashboardLevelByChapter: learningPathsData.levelByChapterId,
          dashboardHasStartedByChapter: learningPathsData.hasStartedByChapterId,
          dashboardLessonProgressByChapter: learningPathsData.lessonProgressByChapterId,
          dashboardCurrentLessonTitleByChapter: learningPathsData.currentLessonTitleByChapterId,
          dashboardUnlockedChapterIds: learningPathsData.unlockedChapterIds,
        }

        // Silent mode still refreshes path cards. The old snapshot stayed on screen
        // until a full reload because only sessionStorage was updated.
        if (silent) {
          const pathPatch = dashboardLearningPathPatch(learningPathsData)
          setDashboardData((prev) => (prev ? { ...prev, ...pathPatch } : prev))
          if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
            sessionStorage.setItem(cacheKey, JSON.stringify({
              data: fullData,
              timestamp: Date.now(),
            }))
          }
        } else {
          // Update UI only if not in silent mode (for realtime updates)
          setDashboardData(fullData)

          // Cache in dev mode
          if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
            sessionStorage.setItem(cacheKey, JSON.stringify({
              data: fullData,
              timestamp: Date.now(),
            }))
          }
        }
      } catch (error) {
        console.error('Error fetching background dashboard data:', error)
      }
    }

    fetchDashboardData()

    // Subscribe to realtime updates for user_stats
    const statsChannel = supabase
      .channel(`user_stats_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'user_stats',
          filter: `user_id=eq.${user.id}`,
        },
        async (payload) => {
          // Ignore updates during initial load to prevent flickering
          if (isInitialLoadRef.current || isFetchingRef.current) return

          // Clear any pending timeout
          if (realtimeUpdateTimeoutRef.current) {
            clearTimeout(realtimeUpdateTimeoutRef.current)
          }

          // Debounce realtime updates to prevent rapid flickering
          realtimeUpdateTimeoutRef.current = setTimeout(async () => {
            try {
              const [updatedStats, eloQuickStats] = await Promise.all([
                fetchUserStats(user.id),
                fetchEloQuickStats(user.id),
              ])

              const updatedEloHistory = await fetchEloHistory(user.id)
              setDashboardData((prev) => {
                if (!prev) return null
                return {
                  ...prev,
                  stats: updatedStats,
                  eloTodayGain: eloQuickStats.todayGain,
                  eloWeekGain: eloQuickStats.weekGain,
                  eloHistory: updatedEloHistory,
                  lastProject: prev.lastProject, // Preserve existing
                }
              })
            } catch (error) {
              // Silently handle errors in realtime updates to prevent unhandled errors
              console.warn('Error updating dashboard stats from realtime:', error)
              // Don't throw - allow dashboard to continue functioning
            }
          }, 500) // 500ms debounce
        }
      )
      .subscribe()

    // Cleanup subscriptions on unmount
    return () => {
      if (realtimeUpdateTimeoutRef.current) {
        clearTimeout(realtimeUpdateTimeoutRef.current)
      }
      supabase.removeChannel(statsChannel)
      isFetchingRef.current = false
      isInitialLoadRef.current = true
      isInitialLoadRef.current = true
    }
  }, [user?.id, authLoading, router, profile?.grade])

  useEffect(() => {
    setStudyRoadmap(undefined)
  }, [user?.id])

  useEffect(() => {
    if (authLoading) return
    if (!user || profileSyncedUserId !== user.id) return

    let cancelled = false
    void fetchStudyRoadmap(isStudent, profile?.preferred_materie).then((roadmap) => {
      if (!cancelled) setStudyRoadmap(roadmap)
    })

    return () => {
      cancelled = true
    }
  }, [authLoading, isStudent, profile?.preferred_materie, profileSyncedUserId, user?.id])

  useEffect(() => {
    if (authLoading || loading || !dashboardData || !user || holdDashboardOverlays) return

    if (!isPaid) {
      setShowWelcomeBack(false)
      return
    }

    try {
      const lastVisitKey = `planck_last_dashboard_visit_${user.id}`
      const activityAckKey = `welcome_back_ack_activity_${user.id}`
      const today = new Date()
      const lastVisitRaw = localStorage.getItem(lastVisitKey)

      if (!lastVisitRaw) {
        localStorage.setItem(lastVisitKey, String(Date.now()))
        setShowWelcomeBack(false)
        return
      }

      const lastVisitDate = parseStoredDate(lastVisitRaw)
      const visitInactive = lastVisitDate ? getCalendarDayDiff(lastVisitDate, today) > 3 : false

      const lastActivityRaw = dashboardData.stats.last_activity_date
      const activityDate = parseIsoDateOnly(lastActivityRaw)
      const activityInactive = activityDate ? getCalendarDayDiff(activityDate, today) > 3 : false

      const acknowledgedActivity = localStorage.getItem(activityAckKey)
      const activitySuppressed =
        Boolean(lastActivityRaw) &&
        Boolean(acknowledgedActivity) &&
        lastActivityRaw === acknowledgedActivity

      setShowWelcomeBack(visitInactive || (activityInactive && !activitySuppressed))
    } catch {
      setShowWelcomeBack(false)
    }
  }, [authLoading, loading, dashboardData, user?.id, holdDashboardOverlays, isPaid])

  useEffect(() => {
    if (authLoading || loading || !dashboardData || !user || holdDashboardOverlays) return

    if (!isStudent) {
      return
    }

    let cancelled = false
    let timeoutId: number | undefined
    const userId = user.id

    const applyOpenState = (payload: {
      campaign?: { isLive?: boolean; endsAt?: string | null }
      user?: { isStudent?: boolean; prize?: unknown }
    }) => {
      const canPlay = Boolean(
        payload?.campaign?.isLive && payload?.user?.isStudent && !payload?.user?.prize,
      )
      if (!canPlay) return Boolean(payload?.campaign?.isLive)
      let dismissed = false
      try {
        dismissed = localStorage.getItem(getPrizeWheelOpenDismissedStorageKey(userId)) === "1"
      } catch {
        dismissed = false
      }
      if (dismissed) {
        setShowOpenWheelNudge(true)
      } else {
        setShowPrizeWheel(true)
      }
      return true
    }

    const loadPrizeWheel = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        const accessToken = sessionData.session?.access_token
        if (!accessToken) return null
        const response = await fetch("/api/prize-wheel", {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        if (!response.ok) return null
        return await response.json()
      } catch {
        return null
      }
    }

    const scheduleUntilLive = async () => {
      if (timeoutId != null) {
        window.clearTimeout(timeoutId)
        timeoutId = undefined
      }
      const payload = await loadPrizeWheel()
      if (cancelled) return
      if (payload && applyOpenState(payload)) return
      const delay = getPrizeWheelLiveRefreshDelay(payload?.campaign ?? null)
      if (delay == null) return
      timeoutId = window.setTimeout(() => {
        void scheduleUntilLive()
      }, delay)
    }

    void scheduleUntilLive()

    const onVisibility = () => {
      if (document.hidden) return
      if (Date.now() < PRIZE_WHEEL_CAMPAIGN_START_AT.getTime()) return
      void scheduleUntilLive()
    }
    document.addEventListener("visibilitychange", onVisibility)

    return () => {
      cancelled = true
      if (timeoutId != null) window.clearTimeout(timeoutId)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [authLoading, loading, dashboardData, user?.id, isStudent, holdDashboardOverlays])

  const persistWelcomeBackDismissState = () => {
    if (!user) return

    try {
      const lastVisitKey = `planck_last_dashboard_visit_${user.id}`
      const activityAckKey = `welcome_back_ack_activity_${user.id}`
      localStorage.setItem(lastVisitKey, String(Date.now()))

      const lastActivityDate = dashboardData?.stats.last_activity_date
      if (lastActivityDate) {
        localStorage.setItem(activityAckKey, lastActivityDate)
      } else {
        localStorage.removeItem(activityAckKey)
      }
    } catch {
      // Ignore storage errors silently
    }
  }

  const dismissWelcomeBack = () => {
    if (!user) {
      setShowWelcomeBack(false)
      return
    }

    persistWelcomeBackDismissState()
    setShowWelcomeBack(false)
  }

  const handleWelcomeCtaClick = async () => {
    if (welcomeCtaLoading || !user) return

    setWelcomeCtaLoading(true)
    try {
      const targetHref = withDashboardItemReturn(await getLearningPathResumeHrefForUser(user.id, supabase))
      persistWelcomeBackDismissState()
      router.prefetch(targetHref)
      router.push(targetHref)
      // Nu resetăm loading: overlay-ul rămâne până la navigare (unmount); la succes nu mai e nevoie de setState
    } catch {
      setWelcomeCtaLoading(false)
    }
  }

  // Memoize userData to prevent recreation on every render
  // Must be called before any conditional returns to follow Rules of Hooks
  const userData = useMemo(() => {
    if (!user) {
      return {
        id: '',
        email: '',
        avatar_url: undefined,
        username: undefined,
      }
    }
    return {
      id: user.id,
      email: user.email!,
      avatar_url: profile?.user_icon,
      username: profile?.nickname || profile?.name,
    }
  }, [user?.id, user?.email, profile?.user_icon, profile?.nickname, profile?.name])

  const profilePending = Boolean(user) && profileSyncedUserId !== user?.id
  const studyPlanPending = isStudent && studyRoadmap === undefined

  // Keep the overlay up until we know which dashboard to show, so a study plan
  // does not flash the default layout first.
  if (authLoading || profilePending || loading || !dashboardData || studyPlanPending) {
    return <LoadingVideoOverlay zIndex={600} />
  }

  if (!user) return null

  return (
    <DashboardSidebarProvider>
      <Navigation />

      {/* Main Container - Fixed Height matching viewport minus header */}
      <div className="h-[100dvh] pt-16 overflow-hidden bg-[#ffffff] relative flex flex-row">
        <DashboardClientWrapper user={userData} />

        {/* Content Wrapper - takes remaining width */}
        <div className="flex-1 h-full transition-all duration-300 bg-[#ffffff] flex flex-col min-w-0">
          {/* Mobile — same FreeMobileDashboard hub for free + plus/premium */}
          <div className="m-0 flex flex-1 min-h-0 flex-col overflow-hidden bg-white md:hidden">
            <div className="flex-1 min-h-0 overflow-hidden overscroll-none bg-white">
              <main className="flex h-full min-h-0 flex-col overflow-hidden p-0 animate-fade-in-up">
                <div className="mx-auto flex h-full min-h-0 w-full flex-col">
                  <PlanckPassMobileShell>
                    <FreeMobileDashboard
                      primaryChapter={dashboardData.dashboardLearningPaths[0] ?? null}
                      level={
                        dashboardData.dashboardLearningPaths[0]
                          ? dashboardData.dashboardLevelByChapter[dashboardData.dashboardLearningPaths[0].id]
                          : 1
                      }
                      hasStarted={
                        dashboardData.dashboardLearningPaths[0]
                          ? Boolean(
                              dashboardData.dashboardHasStartedByChapter[
                                dashboardData.dashboardLearningPaths[0].id
                              ],
                            )
                          : false
                      }
                      resumeHref={
                        dashboardData.dashboardLearningPaths[0]
                          ? dashboardData.dashboardStartHrefByChapter[
                              dashboardData.dashboardLearningPaths[0].id
                            ]
                          : "/invata"
                      }
                      lessonProgress={
                        dashboardData.dashboardLearningPaths[0]
                          ? dashboardData.dashboardLessonProgressByChapter[
                              dashboardData.dashboardLearningPaths[0].id
                            ]
                          : undefined
                      }
                      currentLessonTitle={
                        dashboardData.dashboardLearningPaths[0]
                          ? dashboardData.dashboardCurrentLessonTitleByChapter[
                              dashboardData.dashboardLearningPaths[0].id
                            ]
                          : null
                      }
                      rank={dashboardData.stats.rank}
                      problemsSolvedTotal={dashboardData.stats.problems_solved_total}
                      hideDiagnosticStart={
                        firstPathGate !== "closed" || showPrizeWheel || showWelcomeBack || showOpenWheelNudge
                      }
                      studyRoadmap={studyRoadmap ?? null}
                      studyRoadmapReady={studyRoadmap !== undefined}
                    />
                  </PlanckPassMobileShell>
                </div>
              </main>
            </div>
          </div>

          {/* Desktop — PlanckPass right panel (free + paid) */}
          <PlanckPassDesktopShell className="hidden md:flex flex-1 min-h-0 w-full">
            <div
              className={
                hasStudyPlan
                  ? "flex min-h-0 flex-1 flex-col overflow-hidden bg-white"
                  : "flex-1 min-h-0 overflow-y-auto overscroll-none dashboard-scrollbar bg-white"
              }
            >
              {!isPaid ? (
                <PremiumUpgradeBanner className="flex shrink-0 burger:flex" />
              ) : null}
              <main
                className={
                  hasStudyPlan
                    ? "flex min-h-0 flex-1 flex-col overflow-hidden px-8 py-5 animate-fade-in-up lg:px-14 lg:py-6"
                    : "block h-auto overflow-visible p-8 lg:p-10 animate-fade-in-up"
                }
              >
                <div
                  className={
                    hasStudyPlan
                      ? "grid h-full min-h-0 w-full flex-1 grid-cols-1 gap-4 overflow-hidden md:grid-cols-[minmax(280px,7fr)_minmax(0,13fr)]"
                      : `mx-auto grid w-full max-w-[1000px] grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)] ${isPaid ? "xl:grid-rows-[auto_1fr]" : ""}`
                  }
                >
                  <div className={hasStudyPlan ? "h-full min-h-0" : "hidden"}>
                    <DiagnosticNextStepCard
                      fill={hasStudyPlan}
                      className="h-full"
                      roadmapReady={studyRoadmap !== undefined}
                      preloadedRoadmap={studyRoadmap ?? null}
                    />
                  </div>

                  {hasStudyPlan ? (
                    <DashboardStudyPlanColumn
                      userId={user.id}
                      profileGrade={profile?.grade}
                      preferredSubject={practiceSubjectFromProfile(profile)}
                      rank={dashboardData.stats.rank}
                      elo={dashboardData.stats.elo}
                      streak={dashboardData.stats.current_streak}
                      studentName={profile?.nickname || profile?.name || "Tu"}
                      showPremiumCta={!isPaid}
                      onExploreClick={() => setPremiumUpgradeOpen(true)}
                      chapters={dashboardData.dashboardLearningPaths}
                      lessonsByChapter={dashboardData.dashboardLessonsByChapter}
                      startHrefByChapter={dashboardData.dashboardStartHrefByChapter}
                      levelByChapter={dashboardData.dashboardLevelByChapter}
                      hasStartedByChapter={dashboardData.dashboardHasStartedByChapter}
                      lessonProgressByChapter={dashboardData.dashboardLessonProgressByChapter}
                    />
                  ) : (
                    <div className="xl:col-start-1 xl:row-start-1">
                      {isStudent ? (
                        <div className="mb-4">
                          <PracticeSubjectSwitcher
                            currentSubject={practiceSubjectFromProfile(profile)}
                            className="flex justify-start"
                            navigateOnChange={false}
                          />
                        </div>
                      ) : null}
                      <DashboardGradeChart />
                    </div>
                  )}

                  {hasStudyPlan ? null : (
                    <div className="flex min-h-0 min-w-0 flex-col overflow-visible xl:col-start-2 xl:row-span-2">
                      <DashboardLearningPathsCarousel
                        key={dashboardData.dashboardLearningPaths[0]?.id ?? "default"}
                        chapters={dashboardData.dashboardLearningPaths}
                        lessonsByChapter={dashboardData.dashboardLessonsByChapter}
                        startHrefByChapter={dashboardData.dashboardStartHrefByChapter}
                        levelByChapter={dashboardData.dashboardLevelByChapter}
                        hasStartedByChapter={dashboardData.dashboardHasStartedByChapter}
                        lessonProgressByChapter={dashboardData.dashboardLessonProgressByChapter}
                        unlockedChapterIds={dashboardData.dashboardUnlockedChapterIds}
                        lockPaths={!isPaid && !isAdmin && !isDev}
                      />
                    </div>
                  )}

                  {hasStudyPlan ? null : (
                    <div className="xl:col-start-1 xl:row-start-2">
                      <DashboardRankCard
                        rank={dashboardData.stats.rank}
                        elo={dashboardData.stats.elo}
                        studentName={profile?.nickname || profile?.name || "Tu"}
                        userId={user.id}
                      />
                    </div>
                  )}
                </div>
              </main>
            </div>
          </PlanckPassDesktopShell>
        </div>
      </div>

      {firstPathGate === "open" && firstPathChoices.length > 0 ? (
        <FirstPathUnlockOverlay paths={firstPathChoices} />
      ) : null}

      {premiumUpgradeOpen && firstPathGate === "closed" ? (
        <FreePlanComparisonOverlay onClose={() => setPremiumUpgradeOpen(false)} />
      ) : null}

      {showPrizeWheel ? (
        <PrizeWheelDashboardOverlay
          onClose={() => {
            setShowPrizeWheel(false)
            setShowOpenWheelNudge(true)
            if (user?.id) {
              try {
                localStorage.setItem(getPrizeWheelOpenDismissedStorageKey(user.id), "1")
              } catch {
                // ignore
              }
            }
          }}
        />
      ) : null}

      {showOpenWheelNudge && !showPrizeWheel ? <DashboardOpenWheelNudge /> : null}

      <DashboardUnusedPrizeNudge
        key={showPrizeWheel ? "hidden" : "visible"}
        hidden={showPrizeWheel || showOpenWheelNudge}
      />

      {showWelcomeBack && isPaid ? (
        <WelcomeBackOverlay
          username={userData.username}
          onBackdropClick={dismissWelcomeBack}
          onCtaClick={handleWelcomeCtaClick}
          ctaLoading={welcomeCtaLoading}
        />
      ) : null}

      <DiagnosticStartCard
        hidden={firstPathGate !== "closed" || showPrizeWheel || showWelcomeBack || showOpenWheelNudge}
      />

      {!isPaid ? (
        <div className={`fixed inset-x-0 z-[299] md:hidden ${MOBILE_BOTTOM_NAV_OFFSET_CLASS}`}>
          <PremiumUpgradeBanner compact />
        </div>
      ) : null}

    </DashboardSidebarProvider>
  )
}

async function fetchStudyRoadmap(
  student: boolean,
  preferredMaterie: string | null | undefined,
): Promise<DiagnosticRoadmap | null> {
  if (!student || preferredMaterie !== "fizica") return null

  try {
    const response = await fetch("/api/diagnostic/roadmap", { credentials: "same-origin" })
    if (!response.ok) return null
    const body = (await response.json()) as { roadmap?: DiagnosticRoadmap | null }
    const roadmap = body.roadmap ?? null
    if (!roadmap || roadmap.nodes.length === 0) return null
    return roadmap
  } catch {
    return null
  }
}

function parseStoredDate(value: string | null): Date | null {
  if (!value) return null

  const numeric = Number(value)
  if (Number.isFinite(numeric)) {
    const date = new Date(numeric)
    return Number.isNaN(date.getTime()) ? null : date
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number)
    if (!year || !month || !day) return null
    return new Date(year, month - 1, day)
  }

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function parseIsoDateOnly(value: string | null): Date | null {
  if (!value) return null
  return parseStoredDate(value)
}

function getCalendarDayDiff(from: Date, to: Date): number {
  const fromMidnight = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const toMidnight = new Date(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.floor((toMidnight.getTime() - fromMidnight.getTime()) / 86400000)
}

// Helper functions for client-side data fetching
async function fetchUserStats(userId: string): Promise<UserStats> {
  const { data, error } = await supabase
    .from('user_stats')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !data) {
    return {
      elo: 520,
      rank: 'Bronze II',
      current_streak: 4,
      best_streak: 7,
      total_time_minutes: 12,
      problems_solved_today: 0,
      problems_solved_total: 0,
      last_activity_date: null,
    }
  }

  return data as UserStats
}

interface EloQuickStats {
  todayGain: number
  weekGain: number
}

async function fetchEloQuickStats(userId: string): Promise<EloQuickStats> {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const weekAgo = new Date(today)
  weekAgo.setDate(weekAgo.getDate() - 6)

  const { data: solvedProblems, error } = await supabase
    .from('solved_problems')
    .select('problem_id, solved_at')
    .eq('user_id', userId)
    .gte('solved_at', weekAgo.toISOString())

  if (error || !solvedProblems || solvedProblems.length === 0) {
    return { todayGain: 0, weekGain: 0 }
  }

  const problemIds = Array.from(new Set(solvedProblems.map(sp => sp.problem_id)))

  if (problemIds.length === 0) {
    return { todayGain: 0, weekGain: 0 }
  }

  const { data: problems } = await supabase
    .from('problems')
    .select('id, difficulty')
    .in('id', problemIds)

  const difficultyToElo: Record<string, number> = {
    'Ușor': 200,
    'Mediu': 300,
    'Avansat': 450,
    Easy: 200,
    Medium: 300,
    Hard: 450,
    Difficult: 450,
  }

  const eloByProblemId = new Map<string, number>()
  problems?.forEach((p: any) => {
    const elo = difficultyToElo[p.difficulty] ?? 200
    eloByProblemId.set(p.id, elo)
  })

  let todayGain = 0
  let weekGain = 0

  for (const sp of solvedProblems as any[]) {
    const solvedAt = new Date(sp.solved_at)
    const elo = eloByProblemId.get(sp.problem_id) ?? 200

    if (solvedAt >= weekAgo) {
      weekGain += elo
    }
    if (solvedAt >= today) {
      todayGain += elo
    }
  }

  return { todayGain, weekGain }
}

async function fetchEloHistory(userId: string): Promise<number[]> {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Get current ELO
  const { data: userStats } = await supabase
    .from('user_stats')
    .select('elo')
    .eq('user_id', userId)
    .single()

  const currentElo = userStats?.elo || 500

  // Get all solved problems from the last 7 days
  const sevenDaysAgo = new Date(today)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6) // 6 days ago + today = 7 days

  const { data: solvedProblems } = await supabase
    .from('solved_problems')
    .select('problem_id, solved_at')
    .eq('user_id', userId)
    .gte('solved_at', sevenDaysAgo.toISOString())
    .order('solved_at', { ascending: true })

  if (!solvedProblems || solvedProblems.length === 0) {
    // If no problems solved, return array with current ELO for all days
    return Array(7).fill(currentElo)
  }

  // Get problem difficulties
  const problemIds = Array.from(new Set(solvedProblems.map(sp => sp.problem_id)))
  const { data: problems } = await supabase
    .from('problems')
    .select('id, difficulty')
    .in('id', problemIds)

  const difficultyToElo: Record<string, number> = {
    'Ușor': 200,
    'Mediu': 300,
    'Avansat': 450,
    Easy: 200,
    Medium: 300,
    Hard: 450,
    Difficult: 450,
  }

  const eloByProblemId = new Map<string, number>()
  problems?.forEach((p: any) => {
    const elo = difficultyToElo[p.difficulty] ?? 200
    eloByProblemId.set(p.id, elo)
  })

  // Group solved problems by day (ELO gained per day)
  const eloByDay = new Map<string, number>()

  for (const sp of solvedProblems as any[]) {
    const solvedAt = new Date(sp.solved_at)
    const dayKey = solvedAt.toISOString().split('T')[0]
    const elo = eloByProblemId.get(sp.problem_id) ?? 200
    eloByDay.set(dayKey, (eloByDay.get(dayKey) || 0) + elo)
  }

  // Calculate ELO at the end of each day for the last 7 days
  // Start from 7 days ago and work forward to today
  const eloHistory: number[] = []

  // Calculate total ELO gained in the last 7 days
  let totalGained = 0
  for (let i = 0; i < 7; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - (6 - i))
    const dayKey = date.toISOString().split('T')[0]
    totalGained += eloByDay.get(dayKey) || 0
  }

  // ELO 7 days ago = current ELO - total gains
  // Ensure it's at least 500 (minimum starting ELO)
  let eloAtStartOfPeriod = Math.max(500, currentElo - totalGained)

  // Build history by adding gains day by day
  for (let i = 0; i < 7; i++) {
    const date = new Date(today)
    date.setDate(date.getDate() - (6 - i))
    const dayKey = date.toISOString().split('T')[0]
    const eloGained = eloByDay.get(dayKey) || 0

    // ELO at end of this day = ELO at start + gains
    eloAtStartOfPeriod += eloGained
    eloHistory.push(eloAtStartOfPeriod)
  }

  return eloHistory
}

async function fetchRandomLessons(): Promise<RecommendedLesson[]> {
  const { getRandomLessonsForDashboard } = await import('@/lib/supabase-physics')
  const { slugify } = await import('@/lib/slug')

  const lessons = await getRandomLessonsForDashboard(2)

  return lessons.map(lesson => ({
    ...lesson,
    slug: slugify(lesson.title),
  }))
}

async function fetchDailyChallenge(userId: string): Promise<DailyChallenge | null> {
  const today = formatLocalDate(new Date())

  // Ensure challenge exists for today
  await supabase.rpc('ensure_daily_challenge_for_today')

  const { data: challenge, error } = await supabase
    .from('daily_challenges')
    .select('*')
    .eq('active_date', today)
    .single()

  if (error || !challenge) {
    return {
      id: 'placeholder',
      title: 'Rezolvă problema de cinematică',
      description: 'O problemă clasică de mișcare rectilinie uniform variată.',
      difficulty: 'Medium',
      bonus_elo: 10,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      is_completed: false,
    }
  }

  const { data: userChallenge } = await supabase
    .from('user_challenges')
    .select('completed')
    .eq('user_id', userId)
    .eq('challenge_id', challenge.id)
    .maybeSingle()

  // Check if user already solved this problem in the past
  const { data: solved } = await supabase
    .from('solved_problems')
    .select('id')
    .eq('user_id', userId)
    .eq('problem_id', challenge.problem_id)
    .maybeSingle()

  // Load problem details for display (ID, class, difficulty, snippet)
  const { data: problem } = await supabase
    .from('problems')
    .select('id, class, difficulty, statement, title')
    .eq('id', challenge.problem_id)
    .single()

  const isCompleted = userChallenge?.completed || !!solved

  const classLabel =
    problem?.class != null
      ? `Clasa a ${problem.class}-a`
      : null

  const baseText = (problem?.statement || problem?.title || challenge.description || '').trim()
  const snippet = baseText.length > 140 ? `${baseText.slice(0, 140)}…` : baseText

  return {
    id: challenge.id,
    title: `Problema ${problem?.id || challenge.problem_id}${classLabel ? ` • ${classLabel}` : ''}`,
    description: snippet,
    difficulty: challenge.difficulty,
    bonus_elo: challenge.bonus_elo,
    expires_at: challenge.expires_at,
    is_completed: isCompleted,
    // pentru cardul DailyChallenge (Solve Now)
    problem_id: problem?.id || challenge.problem_id,
  }
}

async function fetchUserRoadmap(userId: string): Promise<RoadmapStep[]> {
  const { data, error } = await supabase
    .from('learning_roadmap')
    .select('*')
    .eq('user_id', userId)
    .order('step_number', { ascending: true })

  if (error || !data || data.length === 0) {
    return [
      {
        id: '1',
        step_number: 1,
        title: 'Bazele Mecanicii',
        description: 'Începe cu conceptele fundamentale',
        category: 'Mecanică',
        total_items: 10,
        completed_items: 3,
        is_locked: false,
        is_completed: false,
      },
      {
        id: '2',
        step_number: 2,
        title: 'Cinematica',
        description: 'Studiază mișcarea corpurilor',
        category: 'Mecanică',
        total_items: 15,
        completed_items: 0,
        is_locked: false,
        is_completed: false,
      },
    ]
  }

  return data.map((step: any) => ({
    id: step.id,
    step_number: step.step_number,
    title: step.title,
    description: step.description,
    category: step.category,
    total_items: step.total_items,
    completed_items: 0,
    is_locked: step.is_locked,
    is_completed: false,
  }))
}

async function fetchRecommendations(userId: string): Promise<Recommendation[]> {
  const { data, error } = await supabase
    .from('recommendations')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('priority', { ascending: true })
    .limit(3)

  if (error || !data || data.length === 0) {
    return [
      {
        id: '1',
        type: 'lesson',
        title: 'Lecția 10.2 – Legea gazelor',
        description: 'Continuă cu teoria gazelor perfecte',
        target_url: '/invata/cursuri',
        reason: 'Bazat pe progresul tău recent',
        priority: 1,
      },
    ]
  }

  return data as Recommendation[]
}

async function fetchAchievements(userId: string): Promise<Achievement[]> {
  const { data, error } = await supabase
    .from('user_badges')
    .select(`
      id,
      earned_at,
      badges:badge_id (
        name,
        description,
        icon,
        color
      )
    `)
    .eq('user_id', userId)
    .order('earned_at', { ascending: false })
    .limit(5)

  if (error || !data || data.length === 0) {
    return [
      {
        id: '1',
        name: 'First 10 problems solved',
        description: 'Ai rezolvat primele 10 probleme',
        icon: '⭐',
        color: 'bg-yellow-500',
        earned_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ]
  }

  return data.map((item: any) => ({
    id: item.id,
    name: item.badges.name,
    description: item.badges.description,
    icon: item.badges.icon,
    color: item.badges.color,
    earned_at: item.earned_at,
  }))
}

async function fetchUserTasks(userId: string): Promise<UserTask[]> {
  const today = formatLocalDate(new Date())

  const { data, error } = await supabase
    .from('user_tasks')
    .select('*')
    .eq('user_id', userId)
    .eq('task_date', today)

  if (error || !data || data.length === 0) {
    return [
      { id: '1', task_type: 'solve_problem', task_description: 'Rezolvă 1 problemă', is_completed: false },
      { id: '2', task_type: 'learn_minutes', task_description: 'Învață 10 minute', is_completed: false },
      { id: '3', task_type: 'open_sketch', task_description: 'Deschide Sketch', is_completed: false },
    ]
  }

  return data as UserTask[]
}

async function fetchDashboardUpdates(): Promise<DashboardUpdate[]> {
  const { data, error } = await supabase
    .from('dashboard_updates')
    .select('*')
    .eq('is_global', true)
    .order('created_at', { ascending: false })
    .limit(3)

  if (error || !data || data.length === 0) {
    return [
      { id: '1', title: 'New challenge available', description: null, type: 'challenge' },
      { id: '2', title: 'New lesson: Termodinamica 11.1', description: null, type: 'lesson' },
    ]
  }

  return data as DashboardUpdate[]
}

async function fetchContinueLearning(): Promise<ContinueLearningItem[]> {
  try {
    // Import functions dynamically to avoid server-side issues
    const { getAllGrades, getChaptersByGradeId, getLessonSummariesByChapterId } = await import('@/lib/supabase-physics')
    const { slugify } = await import('@/lib/slug')

    // Get all grades
    const grades = await getAllGrades()

    if (!grades || grades.length === 0) {
      return getContinueLearningPlaceholder()
    }

    const items: ContinueLearningItem[] = []

    // Get lessons from first 2 grades, first 2 chapters each
    for (const grade of grades.slice(0, 2)) {
      const chapters = await getChaptersByGradeId(grade.id)

      if (!chapters || chapters.length === 0) continue

      // Get lessons from first 2 chapters of this grade
      for (const chapter of chapters.slice(0, 2)) {
        const lessons = await getLessonSummariesByChapterId(chapter.id)

        if (!lessons || lessons.length === 0) continue

        // Get first 2 lessons from this chapter
        const lessonsToAdd = lessons.slice(0, 2)

        for (const lesson of lessonsToAdd) {
          if (items.length >= 4) break // Limit to 4 items total

          const slug = slugify(lesson.title)
          items.push({
            type: 'lesson' as const,
            title: lesson.title,
            description: `${grade.name} - ${chapter.title}`,
            url: `/invata/cursuri/${grade.subject || 'fizica'}/${slug}`,
          })
        }

        if (items.length >= 4) break
      }

      if (items.length >= 4) break
    }

    // If we have items, return them
    if (items.length > 0) {
      return items
    }

    // Fallback to placeholder
    return getContinueLearningPlaceholder()
  } catch (error) {
    console.error('Error fetching continue learning items:', error)
    return getContinueLearningPlaceholder()
  }
}

interface DashboardLearningPathsData {
  chapters: LearningPathChapter[]
  lessonsByChapter: Record<string, LearningPathLesson[]>
  startHrefByChapterId: Record<string, string>
  levelByChapterId: Record<string, number>
  hasStartedByChapterId: Record<string, boolean>
  lessonProgressByChapterId: Record<string, { completed: number; total: number }>
  currentLessonTitleByChapterId: Record<string, string | null>
  unlockedChapterIds: string[]
}

function dashboardLearningPathPatch(learningPathsData: DashboardLearningPathsData) {
  return {
    dashboardLearningPaths: learningPathsData.chapters,
    dashboardLessonsByChapter: learningPathsData.lessonsByChapter,
    dashboardStartHrefByChapter: learningPathsData.startHrefByChapterId,
    dashboardLevelByChapter: learningPathsData.levelByChapterId,
    dashboardHasStartedByChapter: learningPathsData.hasStartedByChapterId,
    dashboardLessonProgressByChapter: learningPathsData.lessonProgressByChapterId,
    dashboardCurrentLessonTitleByChapter: learningPathsData.currentLessonTitleByChapterId,
    dashboardUnlockedChapterIds: learningPathsData.unlockedChapterIds,
  }
}

function patchDashboardLearningPathSessionCache(
  userId: string,
  pathPatch: ReturnType<typeof dashboardLearningPathPatch>,
) {
  if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return
  const cacheKey = `dashboard_cache_v3_${userId}`
  try {
    const raw = sessionStorage.getItem(cacheKey)
    if (!raw) return
    const parsed = JSON.parse(raw) as { data?: Record<string, unknown>; timestamp?: number }
    if (!parsed?.data) return
    sessionStorage.setItem(
      cacheKey,
      JSON.stringify({
        data: { ...parsed.data, ...pathPatch },
        timestamp: parsed.timestamp ?? Date.now(),
      }),
    )
  } catch {
    // Ignore storage errors.
  }
}

function findDashboardChapterBySlug(
  chapters: LearningPathChapter[],
  slug: string,
): LearningPathChapter | undefined {
  return (
    chapters.find((chapter) => chapter.slug === slug) ??
    chapters.find((chapter) => chapter.slug?.toLowerCase() === slug.toLowerCase())
  )
}

function selectDashboardLearningPathChapters(
  chapters: LearningPathChapter[],
  primarySlug: string | null,
): LearningPathChapter[] {
  const physicsSlugs = ["cinematica-punctului-material", "dinamica", "optica-geometrica"]
  const preferredSlugs = primarySlug ? [primarySlug, ...physicsSlugs] : physicsSlugs
  const picked: LearningPathChapter[] = []
  const pickedIds = new Set<string>()

  for (const slug of preferredSlugs) {
    const chapter = findDashboardChapterBySlug(chapters, slug)
    if (!chapter || pickedIds.has(chapter.id)) continue
    picked.push(chapter)
    pickedIds.add(chapter.id)
  }

  const titleMatchers = [
    /(cinematica|punctului material)/i,
    /dinamica/i,
    /optica/i,
  ]

  for (const matcher of titleMatchers) {
    if (picked.length >= 3) break
    const chapter = chapters.find(
      (item) => !pickedIds.has(item.id) && matcher.test(item.title)
    )
    if (!chapter) continue
    picked.push(chapter)
    pickedIds.add(chapter.id)
  }

  if (picked.length < 3) {
    for (const chapter of chapters) {
      if (pickedIds.has(chapter.id)) continue
      picked.push(chapter)
      pickedIds.add(chapter.id)
      if (picked.length >= 3) break
    }
  }

  return picked.slice(0, 3)
}

function orderDashboardLearningPathChapters(
  selectedChapters: LearningPathChapter[],
  allChapters: LearningPathChapter[],
  lastWorkedChapterId: string | null,
  primarySlug: string | null,
): LearningPathChapter[] {
  if (selectedChapters.length === 0) return selectedChapters

  const ordered: LearningPathChapter[] = []
  const usedIds = new Set<string>()

  const pushChapter = (chapter: LearningPathChapter | null | undefined) => {
    if (!chapter || usedIds.has(chapter.id)) return
    ordered.push(chapter)
    usedIds.add(chapter.id)
  }

  if (primarySlug) {
    pushChapter(
      findDashboardChapterBySlug(selectedChapters, primarySlug) ??
        findDashboardChapterBySlug(allChapters, primarySlug),
    )
  }

  if (lastWorkedChapterId) {
    pushChapter(
      selectedChapters.find((chapter) => chapter.id === lastWorkedChapterId) ??
        allChapters.find((chapter) => chapter.id === lastWorkedChapterId),
    )
  }

  for (const chapter of selectedChapters) {
    pushChapter(chapter)
    if (ordered.length >= 3) break
  }

  return ordered.slice(0, 3)
}

/** Unlocked paths stay first. A path the user already opened is included even if it was outside the preferred three. */
function prioritizeUnlockedDashboardChapters(
  selectedChapters: LearningPathChapter[],
  allChapters: LearningPathChapter[],
  unlockedIds: Set<string>,
): LearningPathChapter[] {
  if (unlockedIds.size === 0) return selectedChapters
  const unlocked = [
    ...selectedChapters.filter((chapter) => unlockedIds.has(chapter.id)),
    ...allChapters.filter(
      (chapter) =>
        unlockedIds.has(chapter.id) && !selectedChapters.some((selected) => selected.id === chapter.id),
    ),
  ]
  if (unlocked.length === 0) return selectedChapters
  const locked = selectedChapters.filter((chapter) => !unlockedIds.has(chapter.id))
  return [...unlocked, ...locked].slice(0, 3)
}

async function fetchDashboardLearningPaths(
  userId: string,
  preferredMaterie?: string | null,
): Promise<DashboardLearningPathsData> {
  const primarySlug = getDashboardPrimaryLearningPathSlug(preferredMaterie)
  const [chapters, lastWorkedChapterId, unlockRows] = await Promise.all([
    getLearningPathChapters(),
    getLastWorkedLearningPathChapterIdForUser(supabase, userId),
    supabase.from("user_learning_path_unlocks").select("chapter_id").eq("user_id", userId),
  ])
  const unlockedChapterIds = (unlockRows.data ?? [])
    .map((row) => (typeof row.chapter_id === "string" ? row.chapter_id : ""))
    .filter(Boolean)
  const selectedChapters = prioritizeUnlockedDashboardChapters(
    orderDashboardLearningPathChapters(
      selectDashboardLearningPathChapters(chapters, primarySlug),
      chapters,
      lastWorkedChapterId,
      primarySlug,
    ),
    chapters,
    new Set(unlockedChapterIds),
  )
  const lessonsByChapter: Record<string, LearningPathLesson[]> = {}
  const startHrefByChapterId: Record<string, string> = {}
  const levelByChapterId: Record<string, number> = {}
  const hasStartedByChapterId: Record<string, boolean> = {}
  const lessonProgressByChapterId: Record<string, { completed: number; total: number }> = {}
  const currentLessonTitleByChapterId: Record<string, string | null> = {}

  await Promise.all(
    selectedChapters.map(async (chapter) => {
      const lessons = await getLearningPathLessonsByChapterId(chapter.id)
      const snapshot = await getLearningPathChapterDashboardSnapshot(
        supabase,
        userId,
        chapter,
        lessons
      )
      lessonsByChapter[chapter.id] = snapshot.previewLessons
      startHrefByChapterId[chapter.id] = snapshot.resumeHref
      levelByChapterId[chapter.id] = snapshot.currentLevel
      hasStartedByChapterId[chapter.id] = snapshot.hasStarted
      lessonProgressByChapterId[chapter.id] = snapshot.currentLessonProgress
      currentLessonTitleByChapterId[chapter.id] = snapshot.currentLessonTitle
    })
  )

  return {
    chapters: selectedChapters,
    lessonsByChapter,
    startHrefByChapterId,
    levelByChapterId,
    hasStartedByChapterId,
    lessonProgressByChapterId,
    currentLessonTitleByChapterId,
    unlockedChapterIds,
  }
}

function formatLocalDate(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getContinueLearningPlaceholder(): ContinueLearningItem[] {
  return [
    {
      type: 'lesson',
      title: 'Vezi toate lecțiile',
      description: 'Explorează cursurile disponibile',
      url: '/invata/cursuri',
    },
  ]
}

function getLearningInsightsPlaceholder(): LearningInsights {
  return {
    total_time_minutes: 12,
    problems_solved_week: 8,
    average_difficulty: 2.3,
    weekly_activity: [0, 1, 2, 1, 3, 2, 1],
  }
}

// Local function to fetch last project using shared supabase client
// This avoids creating multiple GoTrueClient instances
async function fetchLastProject(userId: string): Promise<Project | null> {
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('id, name, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) {
      // It's normal to have no projects, so don't log error if it's just no rows
      if (error.code !== 'PGRST116') {
        console.error('Error fetching last project:', error)
      }
      return null
    }

    return data as Project
  } catch (error) {
    console.error('Error in fetchLastProject:', error)
    return null
  }
}
