"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
} from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { Menu, Home, BookOpen, Calculator, Rocket, Search as SearchIcon, Loader2, ArrowUpRight, ArrowRight, ArrowLeft, Github, Chrome, Trophy, Users, NotebookPen, Library, KeyRound, User, Sparkles, MessageSquare, LogOut, UserPlus, ShoppingBag, Code, ChevronDown, Route, Brain, Layers, Atom, Sigma, ListChecks, type LucideIcon } from "lucide-react"
import { AnimatePresence, motion } from "framer-motion"
import { BlogNotificationsDropdown } from "@/components/blog/blog-notifications-dropdown"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/components/auth-provider"
import { useToast } from "@/hooks/use-toast"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { NavbarKeysStreak } from "@/components/navbar-keys-streak"

import { NavbarEloDisplay } from "@/components/navbar-elo-display"
import { MobileBottomNav } from "@/components/mobile-bottom-nav"
import { GoogleSignInButton } from "@/components/google-sign-in-button"
import type { OAuthPopupResult } from "@/lib/oauth-popup"
import { tiktokPixel } from "@/lib/tiktok-pixel"
import {
  getMobileTopBarContent,
  getPracticeProblemCatalogHref,
  isClassroomsRoute,
  isExerseazaRoute,
  isFlashcardRoute,
  isGrileRoute as matchGrileRoute,
  isTesteRoute as matchTesteRoute,
  isMobileAppShellRoute,
  isMobileLessonItemsShellRoute,
  isPracticeProblemDetailRoute,
  isPregatireRoute,
  isProfesorResurseRoute,
  isProfesorTemeRoute,
  isParentCatalogRoute,
  isParentDashboardRoute,
  isParentTemeRoute,
  isCastigaRoute,
  shouldShowMobileBottomNav,
} from "@/lib/mobile-app-nav"
import { isInformaticaProblemDetailRoute, isPlanckCodeShellRoute } from "@/lib/planckcode-shell-routes"
import { PracticeSubjectSwitcher } from "@/components/exerseaza/practice-subject-switcher"
import { isStudentDashboardRoute, practiceSubjectFromProfile, type PracticeSubjectId } from "@/lib/practice-subject"
import { getPregatireBackTarget } from "@/lib/pregatire/back-target"
import { PRESS_SHRINK_CLASS } from "@/lib/press-shrink"

function isInsideMonacoEditor(element: EventTarget | null): boolean {
  if (!(element instanceof HTMLElement)) return false
  return !!element.closest(".monaco-editor") || element.classList.contains("inputarea")
}

type SearchResultItem = { type: 'problem' | 'lesson'; id: string; title: string; url: string }

const MOBILE_BACK_BUTTON_CLASS = `${PRESS_SHRINK_CLASS} inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-900 transition-colors hover:bg-gray-100`
const MOBILE_FALLBACK_NAV_ICON_CLASS = `${PRESS_SHRINK_CLASS} relative inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none`

/** Desktop: ca butonul „Start” din dashboard (gradient + glow). */
const GUEST_REGISTER_CTA_CLASS =
  "dashboard-start-glow inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] px-2 py-1.5 text-[11px] font-semibold leading-tight text-white shadow-[0_3px_0_#5b21b6] transition-[transform,box-shadow] hover:translate-y-0.5 hover:shadow-[0_1px_0_#5b21b6] active:translate-y-0.5 active:shadow-[0_1px_0_#5b21b6] sm:px-2.5 sm:py-2 sm:text-xs"
const GUEST_REGISTER_GLOW_STYLE = { "--start-glow-tint": "rgba(221, 211, 255, 0.84)" } as CSSProperties
const NAV_DROPDOWN_ICON_CLASS = "h-4 w-4 shrink-0 stroke-[1.75] text-current opacity-70"

type DesktopNavCard = {
  href: string
  label: string
  description: string
  icon: LucideIcon
}

const INVATA_NAV_ITEMS: DesktopNavCard[] = [
  {
    href: "/invata?tab=trasee",
    label: "Trasee",
    description: "Parcurge materia pas cu pas, de la clasa a IX-a până la a XII-a.",
    icon: Route,
  },
  {
    href: "/invata?tab=lectii",
    label: "Lecții",
    description: "Explicații scurte, pe capitole, ca să înțelegi înainte să exersezi.",
    icon: BookOpen,
  },
  {
    href: "/space",
    label: "Memorator",
    description: "Formule și concepte esențiale, mereu la îndemână.",
    icon: Brain,
  },
  {
    href: "/invata/flashcard-uri",
    label: "Flashcards",
    description: "Repetă ideile grele cu carduri scurte, generate din lecții.",
    icon: Layers,
  },
]

const EXERSEAZA_NAV_ITEMS: DesktopNavCard[] = [
  {
    href: "/probleme",
    label: "Probleme de Fizică",
    description: "Enunțuri rezolvate, de la mecanică până la electricitate.",
    icon: Atom,
  },
  {
    href: "/informatica/probleme",
    label: "Probleme de Info",
    description: "Exerciții de programare, direct în editorul de cod.",
    icon: Code,
  },
  {
    href: "/matematica/probleme",
    label: "Probleme de Mate",
    description: "Algebră, analiză și geometrie, cu rezolvări pas cu pas.",
    icon: Sigma,
  },
  {
    href: "/grile",
    label: "Grile",
    description: "Teste grilă scurte, ca să verifici ce ai reținut.",
    icon: ListChecks,
  },
]

const NAV_MENU_SPRING = { type: "spring" as const, stiffness: 460, damping: 32, mass: 0.7 }

function desktopNavItemClass(active: boolean, useLightNav: boolean, navPrimaryText: string, padding = "px-3") {
  return `relative h-full ${padding} py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${active ? (useLightNav ? "after:bg-gray-900" : "after:bg-white") : `after:bg-transparent ${useLightNav ? "hover:after:bg-gray-400" : "hover:after:bg-gray-500"}`} ${useLightNav ? "hover:text-gray-700" : "hover:text-gray-300"}`
}

function DesktopNavHoverLink({
  href,
  label,
  icon: Icon,
  active,
  items,
  useLightNav,
  navPrimaryText,
  padding,
  menuId,
  open,
  onOpen,
  onClose,
}: {
  href: string
  label: string
  icon: LucideIcon
  active: boolean
  items: DesktopNavCard[]
  useLightNav: boolean
  navPrimaryText: string
  padding?: string
  menuId: "invata" | "exerseaza"
  open: boolean
  onOpen: (menuId: "invata" | "exerseaza") => void
  onClose: (menuId: "invata" | "exerseaza") => void
}) {
  const closeTimer = useRef<number | null>(null)

  const show = () => {
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current)
    onOpen(menuId)
  }

  const hide = () => {
    if (closeTimer.current != null) window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => onClose(menuId), 90)
  }

  return (
    <div className="relative flex h-full items-stretch" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      <Link
        href={href}
        className={desktopNavItemClass(active, useLightNav, navPrimaryText, padding)}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Icon size={16} />
        {label}
        <motion.span
          className="inline-flex opacity-60"
          animate={{ rotate: open ? 180 : 0 }}
          transition={NAV_MENU_SPRING}
        >
          <ChevronDown size={14} aria-hidden />
        </motion.span>
      </Link>
      <AnimatePresence>
        {open ? (
          <motion.div
            key="menu"
            className="absolute left-0 top-full z-[600] origin-top-left pt-2"
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={NAV_MENU_SPRING}
          >
            <div className="grid w-[760px] grid-cols-4 gap-2 rounded-2xl border border-gray-200 bg-[#f3f4f6] p-2 shadow-[0_16px_40px_rgba(15,23,42,0.12)]">
              {items.map((item, index) => {
                const ItemIcon = item.icon
                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...NAV_MENU_SPRING, delay: index * 0.035 }}
                  >
                    <Link
                      href={item.href}
                      className="group/card flex h-full min-h-[158px] flex-col rounded-xl border border-gray-200 bg-white p-3.5 text-left shadow-sm transition-colors hover:border-gray-300"
                    >
                      <span className="text-[15px] font-semibold leading-tight text-gray-950">{item.label}</span>
                      <span className="mt-1.5 text-xs leading-snug text-gray-500">{item.description}</span>
                      <span className="mt-auto flex items-end justify-between pt-4">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
                          <ItemIcon className="h-4 w-4" aria-hidden />
                        </span>
                        <ArrowRight className="h-4 w-4 text-gray-400 transition-transform group-hover/card:translate-x-0.5 group-hover/card:text-gray-700" aria-hidden />
                      </span>
                    </Link>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export function Navigation() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [openDesktopMenu, setOpenDesktopMenu] = useState<"invata" | "exerseaza" | null>(null)
  const openDesktopNavMenu = useCallback((menuId: "invata" | "exerseaza") => {
    setOpenDesktopMenu(menuId)
  }, [])
  const closeDesktopNavMenu = useCallback((menuId: "invata" | "exerseaza") => {
    setOpenDesktopMenu((current) => (current === menuId ? null : current))
  }, [])
  const [isMobile, setIsMobile] = useState(false)
  const [isNavbarHidden, setIsNavbarHidden] = useState(false)
  const lastScrollY = useRef(0)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [loginLoading, setLoginLoading] = useState<"google" | "github" | null>(null)
  const { user, logout, loading, profile, loginWithGitHub, subscriptionPlan, userElo, isTeacher, isParent, isStudent } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const pathname = usePathname()

  // Dashboard, /invata, /grile, /probleme catalog, /matematica|informatica/probleme, /classrooms, /profil, and /castiga share the same white navbar theme.
  const isDashboard =
    pathname === "/dashboard" ||
    pathname?.startsWith("/dashboard/") === true ||
    pathname?.startsWith("/invata") === true
  const isProfileRoute = pathname?.startsWith("/profil") ?? false
  const isGrileRoute = matchGrileRoute(pathname)
  const isTesteRoute = matchTesteRoute(pathname)
  const isDashboardPage = pathname === "/dashboard" || pathname?.startsWith("/dashboard/")
  const isMatematicaProblemsCatalog = pathname === "/matematica/probleme"
  const isMatematicaProblemDetail = Boolean(pathname?.match(/^\/matematica\/probleme\/[^/]+$/))
  const isInformaticaProblemsCatalog = pathname === "/informatica/probleme"
  // Desktop search state
  const [query, setQuery] = useState("")
  const [isSearchDialogOpen, setIsSearchDialogOpen] = useState(false)
  const [results, setResults] = useState<SearchResultItem[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [nextOffset, setNextOffset] = useState(0)
  const [highlightIndex, setHighlightIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const resultsRef = useRef<HTMLDivElement | null>(null)
  const cacheRef = useRef<Map<string, { results: SearchResultItem[]; hasMore: boolean }>>(new Map())
  const [, startTransition] = useTransition()

  // Track scroll position for transparent navbar on homepage
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }

    handleScroll() // Check initial scroll position
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Homepage navbar show/hide based on scroll direction
  const isHomepageForScroll = pathname === '/'
  useEffect(() => {
    if (!isHomepageForScroll) {
      setIsNavbarHidden(false)
      return
    }

    const handleScrollDirection = () => {
      const currentScrollY = window.scrollY

      // Always show navbar when at the top
      if (currentScrollY < 50) {
        setIsNavbarHidden(false)
        lastScrollY.current = currentScrollY
        return
      }

      // Determine scroll direction
      if (currentScrollY > lastScrollY.current + 10) {
        // Scrolling down - hide navbar
        setIsNavbarHidden(true)
      } else if (currentScrollY < lastScrollY.current - 10) {
        // Scrolling up - show navbar
        setIsNavbarHidden(false)
      }

      lastScrollY.current = currentScrollY
    }

    window.addEventListener('scroll', handleScrollDirection, { passive: true })
    return () => window.removeEventListener('scroll', handleScrollDirection)
  }, [isHomepageForScroll])

  // Track mobile screen size (burger breakpoint is 948px)
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 948)
    }

    checkMobile() // Check initial size
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Listen for custom event to open login modal
  useEffect(() => {
    const handleOpenLoginModal = () => {
      setIsLoginModalOpen(true)
    }

    window.addEventListener('openLoginModal', handleOpenLoginModal)
    return () => window.removeEventListener('openLoginModal', handleOpenLoginModal)
  }, [])

  useEffect(() => {
    if (user && isLoginModalOpen) {
      setIsLoginModalOpen(false)
    }
  }, [user, isLoginModalOpen])

  // Open search modal with '/' when not typing in an input/textarea/contentEditable
  // Disable on IDE page and inside Monaco so '/' is typed in the code editor
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.key !== '/') return

      const isOnIDEPage = pathname?.startsWith('/planckcode/ide') ?? false
      if (isOnIDEPage) return

      const target = e.target
      const activeElement = document.activeElement
      const isInCodeEditor =
        isInsideMonacoEditor(target) || isInsideMonacoEditor(activeElement)
      if (isInCodeEditor) return

      const targetEl = target instanceof HTMLElement ? target : null
      const isTyping =
        !!targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.isContentEditable)
      if (!isTyping) {
        e.preventDefault()
        setIsSearchDialogOpen(true)
        setTimeout(() => inputRef.current?.focus(), 0)
      }
    }
    window.addEventListener('keydown', onGlobalKey)
    return () => window.removeEventListener('keydown', onGlobalKey)
  }, [pathname])

  const performSearch = useCallback(async (searchQuery: string, options?: { offset?: number; append?: boolean }) => {
    const q = searchQuery.trim()
    const offset = options?.offset ?? 0
    const append = options?.append ?? false

    if (!append) {
      setHighlightIndex(-1)
    }

    if (!q || q.length < 2) {
      if (!append) {
        setResults([])
        setIsSearching(false)
        setIsLoadingMore(false)
        setHasMore(false)
        setNextOffset(0)
      }
      return
    }

    if (append) {
      setIsLoadingMore(true)
    } else {
      setIsSearching(true)
      setIsLoadingMore(false)
    }

    try {
      const cacheKey = `${q.toLowerCase()}::${offset}`
      const applyPayload = (payload: { results: SearchResultItem[]; hasMore: boolean }) => {
        if (append) {
          startTransition(() => {
            setResults((prev) => [...prev, ...payload.results])
          })
        } else {
          startTransition(() => {
            setResults(payload.results)
          })
        }
        setHasMore(payload.hasMore && payload.results.length > 0)
        setNextOffset(offset + payload.results.length)
        setIsSearchDialogOpen(true)
        if (!append) {
          tiktokPixel.trackSearchDebounced({
            contents: [
              {
                content_id: "search",
                content_type: "product_group",
                content_name: "Căutare PLANCK",
              },
            ],
            value: 0,
            currency: "RON",
            search_string: q,
          })
        }
      }

      if (cacheRef.current.has(cacheKey)) {
        applyPayload(cacheRef.current.get(cacheKey)!)
      } else {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=8&offset=${offset}`)
        if (!res.ok) throw new Error('search failed')
        const json = await res.json()
        const payload = {
          results: (json.results || []) as SearchResultItem[],
          hasMore: Boolean(json.hasMore),
        }
        cacheRef.current.set(cacheKey, payload)
        applyPayload(payload)
      }
    } catch (_) {
      setHasMore(false)
    } finally {
      if (append) {
        setIsLoadingMore(false)
      } else {
        setIsSearching(false)
      }
    }
  }, [results.length, startTransition])

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    const run = async () => {
      const nextQuery = query.trim()
      setHighlightIndex(-1)
      if (!nextQuery) {
        setResults([])
        setIsSearching(false)
        setIsLoadingMore(false)
        setHasMore(false)
        setNextOffset(0)
        return
      }
      if (nextQuery.length < 2) {
        setResults([])
        setIsSearching(false)
        setIsLoadingMore(false)
        setHasMore(false)
        setNextOffset(0)
        return
      }
      try {
        const res = await fetch(`/api/search/q-preview?q=${encodeURIComponent(nextQuery)}`, { signal: controller.signal })
        if (!res.ok) throw new Error('preview failed')
        const json = await res.json()
        if (!cancelled && Array.isArray(json.results)) {
          cacheRef.current.set(`${nextQuery.toLowerCase()}::0`, { results: json.results, hasMore: true })
        }
      } catch (_) {
        // ignore preview errors
      }
    }

    run()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [query])

  const loadMoreResults = useCallback(async () => {
    const currentQuery = query.trim()
    if (!hasMore || isLoadingMore || isSearching || currentQuery.length < 2) return
    await performSearch(currentQuery, { offset: nextOffset, append: true })
  }, [query, hasMore, isLoadingMore, isSearching, nextOffset, performSearch])

  useEffect(() => {
    if (!isSearchDialogOpen) return
    const container = resultsRef.current
    if (!container) return

    const onScroll = () => {
      if (!hasMore || isLoadingMore) return
      const remaining = container.scrollHeight - container.scrollTop - container.clientHeight
      if (remaining < 40) {
        loadMoreResults()
      }
    }

    container.addEventListener('scroll', onScroll)
    return () => {
      container.removeEventListener('scroll', onScroll)
    }
  }, [isSearchDialogOpen, hasMore, isLoadingMore, loadMoreResults])

  const handleSelect = (url: string) => {
    setIsSearchDialogOpen(false)
    setQuery("")
    setResults([])
    setHasMore(false)
    setNextOffset(0)
    setIsLoadingMore(false)
    setHighlightIndex(-1)
    router.push(url)
  }

  const handleClear = useCallback(() => {
    setQuery("")
    setResults([])
    setIsSearchDialogOpen(false)
    setHasMore(false)
    setNextOffset(0)
    setIsLoadingMore(false)
    setIsSearching(false)
    setHighlightIndex(-1)
    inputRef.current?.focus()
  }, [])

  const handleGoogleLoginStart = () => {
    setLoginLoading("google")
  }

  const handleGoogleLoginResult = (result: OAuthPopupResult) => {
    setLoginLoading(null)

    if (result.cancelled) return

    if (result.error) {
      toast({
        title: "Eroare la autentificare cu Google",
        description: result.popupBlocked
          ? "Permite ferestrele pop-up pentru acest site, apoi încearcă din nou."
          : result.error.message,
        variant: "destructive",
      })
    }
  }

  const handleGitHubLogin = async () => {
    setLoginLoading("github")
    const { error, popupBlocked } = await loginWithGitHub()
    setLoginLoading(null)

    if (error) {
      toast({
        title: "Eroare la autentificare cu GitHub",
        description: popupBlocked
          ? "Permite ferestrele pop-up pentru acest site, apoi încearcă din nou."
          : error.message,
        variant: "destructive",
      })
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isSearchDialogOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      if (query.trim().length >= 2) {
        setIsSearchDialogOpen(true)
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightIndex((prev) => Math.min(prev + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      if (highlightIndex >= 0 && results[highlightIndex]) {
        handleSelect(results[highlightIndex].url)
      } else if (query.trim()) {
        // fallback: go to problems page with search? For now, open catalog
        router.push('/exerseaza')
      }
    } else if (e.key === 'Escape') {
      setIsSearchDialogOpen(false)
    }
  }

  // Don't render anything during initial auth loading - the DashboardRedirect overlay
  // will cover everything anyway. This prevents navbar flash during redirect.
  if (loading) {
    return null
  }

  const isHomepage = pathname === '/'
  const isInsightRoute = pathname?.startsWith('/insight') ?? false
  const isSketchRoute = pathname?.startsWith('/sketch') ?? false
  const isRegisterRoute = pathname === '/register'
  const isTransparentRoute = isHomepage || isRegisterRoute
  const isPlanckCodeRoute = isPlanckCodeShellRoute(pathname)
  const isInformaticaProblemDetail = isInformaticaProblemDetailRoute(pathname)
  const isBlogRoute = pathname?.startsWith("/blog") ?? false
  const isProblemsCatalog = pathname === "/probleme" || pathname?.startsWith("/probleme/pagina/") === true
  const isExerseazaHub = pathname === "/exerseaza" || pathname?.startsWith("/exerseaza/") === true
  const isInvataSubjectHub =
    pathname === "/invata/fizica" ||
    pathname === "/invata/mate" ||
    pathname === "/invata/info"
  const isExerseazaActive = isExerseazaRoute(pathname) && !isInformaticaProblemDetailRoute(pathname)
  const isProblemPage = Boolean(pathname?.match(/^\/probleme\/[^/]+$/)) || isProblemsCatalog
  const isProfesorTemeActive = isProfesorTemeRoute(pathname)
  const isProfesorResurseActive = isProfesorResurseRoute(pathname)
  const isParentTemeActive = isParentTemeRoute(pathname)
  const isParentCatalogActive = isParentCatalogRoute(pathname)
  const isParentAbonamentActive = Boolean(
    pathname?.startsWith("/abonament") || pathname?.startsWith("/pricing")
  )
  const isParentHomeActive = isParentDashboardRoute(pathname)
  const isCoursePage = pathname?.startsWith('/invata/cursuri') || pathname?.startsWith('/cursuri') || false
  const useLightNav =
    isDashboard ||
    isExerseazaHub ||
    isInvataSubjectHub ||
    isCoursePage ||
    isProblemsCatalog ||
    isProblemPage ||
    isMatematicaProblemsCatalog ||
    isMatematicaProblemDetail ||
    isInformaticaProblemsCatalog ||
    isClassroomsRoute(pathname) ||
    isProfesorTemeRoute(pathname) ||
    isProfesorResurseRoute(pathname) ||
    isGrileRoute ||
    isTesteRoute ||
    isProfileRoute ||
    isCastigaRoute(pathname) ||
    pathname?.startsWith("/shop") === true ||
    isBlogRoute ||
    isPregatireRoute(pathname)
  /** Guests pe catalog probleme / cursuri: navbar fără cele 4 link-uri principale; CTA înregistrare. */
  const isGuestProblemeOrCursuri =
    !user &&
    ((pathname?.startsWith("/probleme") ?? false) ||
      (pathname?.startsWith("/matematica/probleme") ?? false) ||
      (pathname?.startsWith("/informatica/probleme") ?? false) ||
      isExerseazaHub ||
      (pathname?.startsWith("/invata/cursuri") ?? false) ||
      (pathname?.startsWith("/cursuri") ?? false))
  const isBacSimulationsPage = pathname?.startsWith('/simulari-bac') ?? false
  // On mobile, navbar should never be transparent when at the top of the screen
  const isSpaceRoute = pathname === '/space'
  const isTransparent = isHomepage || (isTransparentRoute && !isScrolled && !isMobile) || isSpaceRoute

  // Homepage-specific navbar background based on scroll position
  const homepageNavbarBackground = isScrolled ? 'bg-[#111111]/90' : 'bg-transparent'

  const navTheme = useLightNav
    ? {
      background: isCoursePage ? 'bg-[#F8FAFD]' : 'bg-[#ffffff]',
      border: isCoursePage ? 'border-transparent' : 'border-gray-200',
      dropdownBackground: isCoursePage ? 'bg-[#F8FAFD]' : 'bg-[#ffffff]',
      dropdownBorder: isCoursePage ? 'border-gray-200' : 'border-gray-200',
    }
    : isHomepage
      ? {
        background: homepageNavbarBackground,
        border: isScrolled ? 'border-white/10' : 'border-transparent',
        dropdownBackground: 'bg-[#111111]',
        dropdownBorder: 'border-gray-800/80',
      }
      : isProblemPage || isBacSimulationsPage
        ? {
          background: 'bg-[#101010]',
          border: 'border-white/10',
          dropdownBackground: 'bg-[#101010]',
          dropdownBorder: 'border-white/10',
        }
        : isInsightRoute || isSketchRoute
          ? {
            background: 'bg-black',
            border: 'border-gray-800',
            dropdownBackground: 'bg-black',
            dropdownBorder: 'border-gray-800',
          }
          : isTransparent
            ? {
              background: 'bg-transparent',
              border: 'border-transparent',
              dropdownBackground: 'bg-[#111111]',
              dropdownBorder: 'border-gray-800/80',
            }
            : isPlanckCodeRoute
              ? {
                background: 'bg-[#181818]',
                border: 'border-gray-600',
                dropdownBackground: 'bg-[#181818]',
                dropdownBorder: 'border-gray-600',
              }
              : {
                background: 'bg-[#0d1117]',
                border: 'border-gray-800',
                dropdownBackground: 'bg-[#0d1117]',
                dropdownBorder: 'border-gray-800',
              }
  const navPrimaryText = useLightNav ? 'text-gray-900' : 'text-white'
  const navSecondaryText = useLightNav ? 'text-gray-600' : 'text-gray-300'
  const navHoverText = useLightNav ? 'hover:text-gray-900' : 'hover:text-white'
  const navHoverBg = useLightNav ? 'hover:bg-gray-100' : 'hover:bg-white/10'
  const navDropdownItemHover = useLightNav ? 'hover:bg-gray-100' : 'hover:bg-white/10'
  const blogNotificationsBell = (
    <BlogNotificationsDropdown
      useLightNav={useLightNav}
      dropdownBackground={navTheme.dropdownBackground}
      dropdownBorder={navTheme.dropdownBorder}
    />
  )
  const navDropShadowOnDesktop =
    (pathname?.startsWith('/invata') && !isCoursePage) ||
    isGrileRoute ||
    (isProblemPage && !isProblemsCatalog) ||
    isMatematicaProblemDetail
  /** Single-problem page uses a fixed white outline under the bar; shadow is applied there so it sits below that outline */
  const isProblemDetailPage =
    Boolean(pathname && /^\/probleme\/[^/]+$/.test(pathname) && !pathname.startsWith('/probleme/pagina')) ||
    isMatematicaProblemDetail
  const showMobileLessonShell = Boolean(user && isMobileLessonItemsShellRoute(pathname, true))
  const showMobileGrileShell = Boolean(user && isMobile && matchGrileRoute(pathname))
  const showMobileProblemDetailShell = Boolean(
    user && isMobile && isPracticeProblemDetailRoute(pathname),
  )
  const showMobileFocusedShell =
    showMobileLessonShell || showMobileGrileShell || showMobileProblemDetailShell
  const mobileProblemCatalogHref = getPracticeProblemCatalogHref(pathname)
  const isExerseazaHubPage = pathname === "/exerseaza"
  const isPregatireHubPage = pathname === "/pregatire"
  /** Practice catalog hubs: no navbar drop shadow on desktop. */
  const isPracticeCatalogHubPage =
    isExerseazaHubPage ||
    isMatematicaProblemsCatalog ||
    isInformaticaProblemsCatalog
  const isCatalogHubPage =
    isPracticeCatalogHubPage ||
    isInvataSubjectHub
  const [planckPassExpanded, setPlanckPassExpanded] = useState(false)

  useEffect(() => {
    if (!isDashboardPage) {
      setPlanckPassExpanded(false)
      return
    }
    const sync = () =>
      setPlanckPassExpanded(document.body.classList.contains("planckpass-expanded"))
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [isDashboardPage])

  const navbarElevationClass =
    isProblemDetailPage || isCoursePage
      ? "shadow-none"
      : showMobileFocusedShell
        ? "shadow-none burger:shadow-md"
        : isDashboardPage
          ? planckPassExpanded
            ? "shadow-[0_6px_20px_rgba(26,10,74,0.28)] transition-shadow duration-300 burger:shadow-md"
            : "shadow-none transition-shadow duration-300 burger:shadow-md"
          : isPracticeCatalogHubPage
              ? "shadow-none"
              : isCatalogHubPage || isProfileRoute || isCastigaRoute(pathname) || isFlashcardRoute(pathname)
                ? "shadow-none burger:shadow-md"
                : `shadow-md ${!navDropShadowOnDesktop ? "burger:shadow-none" : ""}`
  const showMobileAppShell = isMobileAppShellRoute(pathname, Boolean(user))
  // Enunț informatică pe mobil: top bar minimal (ca restul app shell). IDE /planckcode rămâne pe navbar dark.
  const showMobileAppShellNav =
    showMobileAppShell && (!isPlanckCodeRoute || isInformaticaProblemDetail)
  const showMobileBottomNav = shouldShowMobileBottomNav(pathname, Boolean(user))
  const mobileBottomNavVariant = isInformaticaProblemDetail ? "dark" : "light"
  const mobileDisplayName = profile?.nickname || profile?.name || "Student"
  const mobileTopBarContent = getMobileTopBarContent(pathname, mobileDisplayName)
  const showMobilePracticeSubjectSwitcher = Boolean(
    user &&
      isStudent &&
      (isStudentDashboardRoute(pathname) ||
        isExerseazaHub ||
        isProblemsCatalog ||
        isMatematicaProblemsCatalog ||
        isInformaticaProblemsCatalog),
  )
  const mobilePracticeSubject: PracticeSubjectId = isProblemsCatalog
    ? "fizica"
    : isMatematicaProblemsCatalog
      ? "matematica"
      : isInformaticaProblemsCatalog
        ? "informatica"
        : practiceSubjectFromProfile(profile)

  useEffect(() => {
    if (showMobileAppShell) {
      document.body.classList.add("mobile-app-shell")
    } else {
      document.body.classList.remove("mobile-app-shell")
    }
    return () => document.body.classList.remove("mobile-app-shell")
  }, [showMobileAppShell])
  const mobileShellNavSurfaceClass = showMobileAppShellNav
    ? isInformaticaProblemDetail
      ? "bg-[#ffffff] border-gray-200 burger:bg-[#181818] burger:border-gray-600"
      : useLightNav
        ? `${navTheme.background} ${navTheme.border}`
        : "bg-[#ffffff] border-gray-200 burger:bg-[#0d1117] burger:border-gray-800"
    : isPlanckCodeRoute
      ? `${navTheme.background} ${navTheme.border}`
      : showMobileFocusedShell
          ? "bg-[#ffffff] border-transparent"
          : `${navTheme.background} ${navTheme.border}`
  const navBackdropClass = showMobileFocusedShell
    ? ""
    : `${isHomepage && isScrolled ? "backdrop-blur-md" : !isHomepage ? "backdrop-blur-md" : ""}`

  return (
    <>
      <div
        className={`fixed top-0 left-0 right-0 z-[300] flex flex-col animate-slide-down transition-transform duration-300 ${
          isHomepage && isNavbarHidden ? "-translate-y-full" : "translate-y-0"
        } ${navbarElevationClass}`}
      >
        <nav
          className={`w-full ${navBackdropClass} transition-all duration-300 ${mobileShellNavSurfaceClass}`}
        >
          <div className="w-full px-4 sm:px-6 lg:px-8">
            <div className="relative flex h-16 items-center justify-between gap-4">
              <div
                className={`burger:hidden flex w-full items-center justify-between ${
                  isTransparent ? "drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" : ""
                }`}
              >
                {isGuestProblemeOrCursuri ? (
                  <>
                    <div className="flex min-w-0 flex-1 items-center gap-2 pr-1">
                      <Link
                        href="/"
                        className={`flex min-w-0 items-center gap-1.5 text-base font-bold sm:gap-2 sm:text-lg ${navPrimaryText} title-font`}
                      >
                        <Rocket className="h-5 w-5 shrink-0" />
                        <span className="min-w-0 truncate font-black">PLANCK</span>
                      </Link>
                      <Link
                        href="/register"
                        className={`${PRESS_SHRINK_CLASS} inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold transition-colors ${
                          useLightNav
                            ? "text-[#7c3aed] hover:text-[#6d28d9]"
                            : "text-violet-400 hover:text-violet-300"
                        }`}
                      >
                        <span className="whitespace-nowrap">Începe gratuit</span>
                        <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
                      </Link>
                    </div>
                    <div className="flex shrink-0 items-center">{blogNotificationsBell}</div>
                  </>
                ) : showMobileLessonShell ? (
                  <>
                    <Link
                      href="/invata"
                      aria-label="Înapoi la Invata"
                      className={MOBILE_BACK_BUTTON_CLASS}
                    >
                      <ArrowLeft className="h-7 w-7" strokeWidth={2.25} />
                    </Link>
                    <div className="flex shrink-0 items-center gap-2">
                      <NavbarKeysStreak />
                      {blogNotificationsBell}
                    </div>
                  </>
                ) : showMobileGrileShell ? (
                  <>
                    <Link
                      href="/exerseaza"
                      aria-label="Înapoi la Exersează"
                      className={MOBILE_BACK_BUTTON_CLASS}
                    >
                      <ArrowLeft className="h-7 w-7" strokeWidth={2.25} />
                    </Link>
                    <div className="flex shrink-0 items-center gap-2">
                      <NavbarKeysStreak />
                      {blogNotificationsBell}
                    </div>
                  </>
                ) : showMobileProblemDetailShell ? (
                  <>
                    <Link
                      href={mobileProblemCatalogHref}
                      aria-label="Înapoi la catalog"
                      className={MOBILE_BACK_BUTTON_CLASS}
                    >
                      <ArrowLeft className="h-7 w-7" strokeWidth={2.25} />
                    </Link>
                    <div className="flex shrink-0 items-center gap-2">
                      <NavbarEloDisplay userElo={userElo} useLightNav />
                      <NavbarKeysStreak />
                      {blogNotificationsBell}
                    </div>
                  </>
                ) : showMobileAppShellNav ? (
                  <>
                    <div className="flex min-w-0 flex-1 items-center gap-1 pr-2">
                      {isPregatireHubPage ? (
                        <Link
                          href={user ? "/dashboard" : "/"}
                          aria-label="Înapoi"
                          onClick={(e) => {
                            e.preventDefault()
                            router.push(user ? getPregatireBackTarget() : "/")
                          }}
                          className={`${MOBILE_BACK_BUTTON_CLASS} shrink-0`}
                        >
                          <ArrowLeft className="h-7 w-7" strokeWidth={2.25} />
                        </Link>
                      ) : (
                        <>
                      {isCoursePage ? (
                        <Link
                          href="/invata/cursuri"
                          aria-label="Înapoi la cursuri"
                          className={`${MOBILE_BACK_BUTTON_CLASS} shrink-0`}
                        >
                          <ArrowLeft className="h-7 w-7" strokeWidth={2.25} />
                        </Link>
                      ) : null}
                      <div className="flex min-w-0 flex-1 flex-col justify-center">
                      {showMobilePracticeSubjectSwitcher ? (
                        <PracticeSubjectSwitcher
                          currentSubject={mobilePracticeSubject}
                          size={isStudentDashboardRoute(pathname) ? "navbar-lg" : "navbar"}
                          navigateOnChange={
                            isProblemsCatalog ||
                            isMatematicaProblemsCatalog ||
                            isInformaticaProblemsCatalog
                          }
                        />
                      ) : (
                        <>
                          <p className="truncate text-sm font-bold text-gray-900">
                            {mobileTopBarContent.primary}
                          </p>
                          {mobileTopBarContent.secondary ? (
                            <p className="truncate text-xs text-gray-500">{mobileTopBarContent.secondary}</p>
                          ) : null}
                        </>
                      )}
                      </div>
                        </>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {user ? (
                        <>
                          <NavbarEloDisplay userElo={userElo} useLightNav />
                          <NavbarKeysStreak />
                        </>
                      ) : (
                        <Link
                          href="/register"
                          className={`${PRESS_SHRINK_CLASS} inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#7c3aed] hover:text-[#6d28d9]`}
                        >
                          <span className="whitespace-nowrap">Începe gratuit</span>
                          <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden />
                        </Link>
                      )}
                      {blogNotificationsBell}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <Link href={isParent ? "/dashboard/parent" : isTeacher ? "/dashboard" : "/"} className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${(isHomepage || isDashboardPage || isParentHomeActive) ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}>
                        <Home className="h-5 w-5" />
                      </Link>
                      {isTeacher ? (
                        <>
                          <Link
                            href="/classrooms"
                            aria-label="Clasele mele"
                            className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${isClassroomsRoute(pathname) ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}
                          >
                            <Users className="h-5 w-5" />
                          </Link>
                          <Link
                            href="/profesor/teme"
                            aria-label="Teme"
                            className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${isProfesorTemeActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}
                          >
                            <NotebookPen className="h-5 w-5" />
                          </Link>
                          <Link
                            href="/profesor/resurse"
                            aria-label="Resurse de predare"
                            className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${isProfesorResurseActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}
                          >
                            <Library className="h-5 w-5" />
                          </Link>
                        </>
                      ) : isParent ? (
                        <>
                          <Link
                            href="/dashboard/parent/teme"
                            aria-label="Teme"
                            className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${isParentTemeActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}
                          >
                            <NotebookPen className="h-5 w-5" />
                          </Link>
                          <Link
                            href="/dashboard/parent/catalog"
                            aria-label="Catalog"
                            className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${isParentCatalogActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}
                          >
                            <BookOpen className="h-5 w-5" />
                          </Link>
                          <Link
                            href="/pricing"
                            aria-label="Abonamentul elevului"
                            className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${isParentAbonamentActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}
                          >
                            <KeyRound className="h-5 w-5" />
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link href="/invata" className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${pathname?.startsWith('/invata') ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}>
                            <BookOpen className="h-5 w-5" />
                          </Link>
                          <Link href="/exerseaza" className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${isExerseazaActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}>
                            <Calculator className="h-5 w-5" />
                          </Link>
                          <Link
                            href="/classrooms"
                            aria-label="Clasa mea"
                            className={`${MOBILE_FALLBACK_NAV_ICON_CLASS} ${navPrimaryText} ${navHoverBg} ${isClassroomsRoute(pathname) ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`}`}
                          >
                            <Users className="h-5 w-5" />
                          </Link>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {user ? (
                        <NavbarEloDisplay userElo={userElo} useLightNav={useLightNav} />
                      ) : (
                        <span className={`inline-flex items-center gap-1 text-xs font-medium ${navSecondaryText}`}>
                          <Trophy className="h-3.5 w-3.5" />
                          —
                        </span>
                      )}
                      {blogNotificationsBell}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            aria-label="Open navigation menu"
                            className={`inline-flex h-9 w-9 items-center justify-center ${useLightNav ? 'text-gray-700' : 'text-gray-200'} ${navHoverText} transition-colors`}
                          >
                            <Menu className="h-5 w-5" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={12} className={`z-[600] ${navTheme.dropdownBackground} ${navTheme.dropdownBorder}`}>
                          <DropdownMenuItem asChild>
                            <a href="/profil" className={`block px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>Profil</a>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href="/pricing" className={`block px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>
                              Abonament
                            </Link>
                          </DropdownMenuItem>
                          {user ? (
                            <DropdownMenuItem asChild>
                              <Link href="/shop" className={`block px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>
                                Magazin PLANCKPASS
                              </Link>
                            </DropdownMenuItem>
                          ) : null}
                          <DropdownMenuSeparator className={useLightNav ? "bg-gray-200" : "bg-white/10"} />
                          {user ? (
                            <DropdownMenuItem asChild>
                              <button
                                onClick={async () => {
                                  await logout()
                                  toast({ title: "Te-ai delogat cu succes!" })
                                  router.push("/")
                                }}
                                className="block w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-900/20"
                              >
                                Log out
                              </button>
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem asChild>
                              <a href="/register" className={`block px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>
                                Creeaza cont acum
                              </a>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </>
                )}
              </div>

              <div className="hidden burger:flex items-center h-full gap-6 flex-1 min-w-0">
                <Link
                  href="/"
                  className={`relative flex h-full items-center gap-1 flex-shrink-0 text-2xl font-bold ${navPrimaryText} title-font animate-fade-in transition-all duration-300 after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${isTransparent ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : ''} ${isHomepage ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : 'after:bg-transparent'}`}
                >
                  <img
                    src="/streak-icon.png"
                    alt=""
                    width={36}
                    height={36}
                    className="h-9 w-9 shrink-0 object-contain"
                    aria-hidden
                  />
                  <span className="hidden logo:block font-black whitespace-nowrap">PLANCK</span>
                </Link>

                {isGuestProblemeOrCursuri ? (
                  <div className={`flex items-center self-stretch animate-fade-in-delay-1 ${isTransparent ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : ''}`}>
                    <Link
                      href="/register"
                      className={GUEST_REGISTER_CTA_CLASS}
                      style={GUEST_REGISTER_GLOW_STYLE}
                    >
                      <span className="relative z-[1] inline-flex items-center gap-1">
                        Începe gratuit
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      </span>
                    </Link>
                  </div>
                ) : isTeacher ? (
                  <div className={`self-stretch flex items-stretch gap-1 animate-fade-in-delay-1 ${isTransparent ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : ''}`}>
                    <Link
                      href="/classrooms"
                      className={`relative h-full pl-2.5 pr-1.5 py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${isClassroomsRoute(pathname) ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`} ${useLightNav ? 'hover:text-gray-700' : 'hover:text-gray-300'}`}
                    >
                      <Users size={16} />
                      Clasele mele
                    </Link>

                    <Link
                      href="/profesor/teme"
                      className={`relative h-full px-3 py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${isProfesorTemeActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`} ${useLightNav ? 'hover:text-gray-700' : 'hover:text-gray-300'}`}
                    >
                      <NotebookPen size={16} />
                      Teme
                    </Link>

                    <Link
                      href="/profesor/resurse"
                      className={`relative h-full px-3 py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${isProfesorResurseActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`} ${useLightNav ? 'hover:text-gray-700' : 'hover:text-gray-300'}`}
                    >
                      <Library size={16} />
                      Resurse de predare
                    </Link>
                  </div>
                ) : isParent ? (
                  <div className={`self-stretch flex items-stretch gap-1 animate-fade-in-delay-1 ${isTransparent ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : ''}`}>
                    <Link
                      href="/dashboard/parent/teme"
                      className={`relative h-full pl-2.5 pr-1.5 py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${isParentTemeActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`} ${useLightNav ? 'hover:text-gray-700' : 'hover:text-gray-300'}`}
                    >
                      <NotebookPen size={16} />
                      Teme
                    </Link>

                    <Link
                      href="/dashboard/parent/catalog"
                      className={`relative h-full px-3 py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${isParentCatalogActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`} ${useLightNav ? 'hover:text-gray-700' : 'hover:text-gray-300'}`}
                    >
                      <BookOpen size={16} />
                      Catalog
                    </Link>

                    <Link
                      href="/pricing"
                      className={`relative h-full px-3 py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${isParentAbonamentActive ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`} ${useLightNav ? 'hover:text-gray-700' : 'hover:text-gray-300'}`}
                    >
                      <KeyRound size={16} />
                      Abonamentul elevului
                    </Link>
                  </div>
                ) : (
                  <div className={`self-stretch flex items-stretch gap-1 animate-fade-in-delay-1 ${isTransparent ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : ''}`}>
                    <DesktopNavHoverLink
                      href="/invata"
                      label="Învață"
                      icon={BookOpen}
                      active={Boolean(pathname?.startsWith("/invata") || pathname === "/space")}
                      items={INVATA_NAV_ITEMS}
                      useLightNav={useLightNav}
                      navPrimaryText={navPrimaryText}
                      padding="pl-2.5 pr-1.5"
                      menuId="invata"
                      open={openDesktopMenu === "invata"}
                      onOpen={openDesktopNavMenu}
                      onClose={closeDesktopNavMenu}
                    />

                    <DesktopNavHoverLink
                      href="/exerseaza"
                      label="Exersează"
                      icon={Calculator}
                      active={isExerseazaActive}
                      items={EXERSEAZA_NAV_ITEMS}
                      useLightNav={useLightNav}
                      navPrimaryText={navPrimaryText}
                      menuId="exerseaza"
                      open={openDesktopMenu === "exerseaza"}
                      onOpen={openDesktopNavMenu}
                      onClose={closeDesktopNavMenu}
                    />

                    <Link
                      href="/planckcode/ide"
                      className={desktopNavItemClass(isPlanckCodeRoute, useLightNav, navPrimaryText)}
                    >
                      <Code size={16} />
                      Code
                    </Link>

                    <Link
                      href="/classrooms"
                      className={`relative h-full px-3 py-0 text-sm flex items-center gap-1 transition-all duration-300 rounded-lg whitespace-nowrap after:absolute after:bottom-0 after:left-0 after:right-0 after:block after:h-[2px] after:content-[''] after:rounded-none ${navPrimaryText} font-semibold ${isClassroomsRoute(pathname) ? (useLightNav ? 'after:bg-gray-900' : 'after:bg-white') : `after:bg-transparent ${useLightNav ? 'hover:after:bg-gray-400' : 'hover:after:bg-gray-500'}`} ${useLightNav ? 'hover:text-gray-700' : 'hover:text-gray-300'}`}
                    >
                      <Users size={16} />
                      Clasa mea
                    </Link>
                  </div>
                )}
              </div>

              <div className={`hidden burger:flex items-center animate-fade-in-delay-2 justify-end gap-3 ${isTransparent ? 'drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : ''}`}>
                <div className="inline-flex items-center gap-2 px-1 py-1">
                  <span
                    className={`text-xs leading-tight ${
                      subscriptionPlan === "premium"
                        ? "bg-gradient-to-r from-[#8f91f1] via-[#cd83db] to-[#f2b93d] bg-clip-text font-extrabold uppercase text-transparent"
                        : `font-medium ${
                            subscriptionPlan === "plus"
                              ? useLightNav
                                ? "text-emerald-600"
                                : "text-green-400"
                              : "text-gray-400"
                          }`
                    }`}
                  >
                    {subscriptionPlan === "premium" ? "premium" : subscriptionPlan === "plus" ? "plus+" : "free"}
                  </span>
                  {user ? (
                    <NavbarEloDisplay
                      userElo={userElo}
                      useLightNav={useLightNav}
                      className={navSecondaryText}
                      iconClassName="w-3.5 h-3.5"
                    />
                  ) : (
                    <span className={`flex items-center gap-1 ${navSecondaryText}`}>
                      <Trophy className="w-3.5 h-3.5" />
                      <span className="text-xs">—</span>
                    </span>
                  )}
                </div>

                {user ? <NavbarKeysStreak /> : null}

                {blogNotificationsBell}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      aria-label="Open navigation menu"
                      className={`inline-flex h-9 w-9 items-center justify-center ${useLightNav ? 'text-gray-700' : 'text-gray-200'} ${navHoverText} transition-colors`}
                    >
                      <Menu className="h-5 w-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={12} className={`z-[600] ${navTheme.dropdownBackground} ${navTheme.dropdownBorder}`}>
                    <DropdownMenuItem asChild>
                      <a href="/profil" className={`flex items-center gap-2.5 px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>
                        <User className={NAV_DROPDOWN_ICON_CLASS} aria-hidden />
                        Profil
                      </a>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/pricing" className={`flex items-center gap-2.5 px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>
                        <Sparkles className={NAV_DROPDOWN_ICON_CLASS} aria-hidden />
                        Abonament
                      </Link>
                    </DropdownMenuItem>
                    {user ? (
                      <DropdownMenuItem asChild>
                        <Link href="/shop" className={`flex items-center gap-2.5 px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>
                          <ShoppingBag className={NAV_DROPDOWN_ICON_CLASS} aria-hidden />
                          Magazin PLANCKPASS
                        </Link>
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem asChild>
                      <Link href="/contact" className={`flex items-center gap-2.5 px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>
                        <MessageSquare className={NAV_DROPDOWN_ICON_CLASS} aria-hidden />
                        Feedback
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className={useLightNav ? "bg-gray-200" : "bg-white/10"} />
                    {user ? (
                      <DropdownMenuItem asChild>
                        <button
                          onClick={async () => {
                            await logout()
                            toast({ title: "Te-ai delogat cu succes!" })
                            router.push("/")
                          }}
                          className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-red-400 hover:bg-red-900/20"
                        >
                          <LogOut className={NAV_DROPDOWN_ICON_CLASS} aria-hidden />
                          Log out
                        </button>
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem asChild>
                        <a href="/register" className={`flex items-center gap-2.5 px-4 py-2 text-sm ${useLightNav ? 'text-gray-700' : 'text-gray-300'} ${navDropdownItemHover} rounded-md transition-colors`}>
                          <UserPlus className={NAV_DROPDOWN_ICON_CLASS} aria-hidden />
                          Creeaza cont acum
                        </a>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          {/* Login Modal */}
          <Dialog open={isLoginModalOpen} onOpenChange={(v) => setIsLoginModalOpen(v)}>
            <DialogContent className="bg-[#111111] border-none text-white w-[min(400px,95vw)] p-0">
              <DialogTitle className="sr-only">Conectează-te</DialogTitle>
              <div className="p-6">
                <h2 className="text-2xl font-bold text-white mb-2">Conectează-te</h2>
                <p className="text-gray-400 text-sm mb-6">Continuă cu unul dintre conturile tale</p>

                <div className="space-y-3">
                  <GoogleSignInButton
                    onStart={handleGoogleLoginStart}
                    onResult={handleGoogleLoginResult}
                    disabled={loginLoading !== null}
                    className="inline-flex w-full h-12 items-center justify-center rounded-md bg-white/10 hover:bg-white/15 text-white border border-white/20 hover:border-white/30 transition-all duration-200 disabled:opacity-60"
                  >
                    {loginLoading === "google" ? (
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    ) : (
                      <Chrome className="w-5 h-5 mr-2" />
                    )}
                    <span className="font-semibold">
                      {loginLoading === "google" ? "Se conectează..." : "Continuă cu Google"}
                    </span>
                  </GoogleSignInButton>

                  <Button
                    onClick={handleGitHubLogin}
                    disabled={loginLoading !== null}
                    className="w-full h-12 bg-white/10 hover:bg-white/15 text-white border border-white/20 hover:border-white/30 transition-all duration-200"
                  >
                    {loginLoading === "github" ? (
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    ) : (
                      <Github className="w-5 h-5 mr-2" />
                    )}
                    <span className="font-semibold">
                      {loginLoading === "github" ? "Se conectează..." : "Continuă cu GitHub"}
                    </span>
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Search Modal */}
          <Dialog open={isSearchDialogOpen} onOpenChange={(v) => setIsSearchDialogOpen(v)}>
            <DialogContent overlayClassName="bg-black/40 backdrop-blur-[2px]" className="overflow-hidden p-0 shadow-2xl bg-[#0a0a0a]/90 backdrop-blur-xl border border-white/10 sm:rounded-2xl w-[min(640px,95vw)] gap-0">
              <DialogTitle className="sr-only">Search</DialogTitle>
              <div className="flex flex-col">
                <div className="relative border-b border-white/5">
                  <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => {
                      const value = e.target.value
                      setQuery(value)
                      cacheRef.current.delete(`${value.toLowerCase()}::0`)
                      performSearch(value)
                    }}
                    onKeyDown={onKeyDown}
                    placeholder="Caută lecții sau probleme..."
                    className="pl-12 pr-4 h-14 border-none bg-transparent text-lg text-white placeholder:text-gray-500 focus-visible:ring-0 shadow-none focus-visible:ring-offset-0 rounded-none"
                    autoFocus
                  />
                  {isSearching && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2">
                      <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
                    </div>
                  )}
                </div>

                <div ref={resultsRef} className="max-h-[60vh] overflow-y-auto custom-scrollbar p-2">
                  {query.trim().length >= 2 && results.length === 0 && !isSearching && (
                    <div className="py-12 text-center text-gray-500">
                      <p className="text-sm">Nu am găsit rezultate pentru "{query}"</p>
                    </div>
                  )}

                  {query.trim().length < 2 && results.length === 0 && (
                    <div className="py-12 text-center text-gray-500">
                      <p className="text-sm">Începe să scrii pentru a căuta...</p>
                    </div>
                  )}

                  {results.length > 0 && (
                    <div className="space-y-1">
                      {/* Optional: Add a label if we had sections. For now just flat list */}
                      {results.map((r, idx) => (
                        <button
                          key={`${r.type}-${r.id}-${idx}`}
                          onClick={() => handleSelect(r.url)}
                          onMouseEnter={() => setHighlightIndex(idx)}
                          className={`w-full group text-left px-3 py-3 flex items-center gap-3 rounded-lg transition-all duration-200 ${highlightIndex === idx
                            ? 'bg-white/10'
                            : 'hover:bg-white/5'
                            }`}
                        >
                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors ${r.type === 'lesson'
                            ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                            : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                            }`}>
                            {r.type === 'lesson' ? <BookOpen className="w-4 h-4" /> : <Calculator className="w-4 h-4" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm font-medium truncate transition-colors ${highlightIndex === idx ? 'text-white' : 'text-gray-300'
                              }`}>
                              {r.title}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {r.type === 'lesson' ? 'Lecție' : 'Problemă'}
                            </p>
                          </div>
                          <ArrowUpRight className={`w-4 h-4 text-gray-500 transition-all duration-200 ${highlightIndex === idx ? 'opacity-100 translate-x-0 text-white' : 'opacity-0 -translate-x-2'
                            }`} />
                        </button>
                      ))}
                    </div>
                  )}

                  {isLoadingMore && (
                    <div className="px-4 py-4 text-sm text-gray-400 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                      <span>Se încarcă mai multe...</span>
                    </div>
                  )}

                  {!isLoadingMore && hasMore && results.length > 0 && (
                    <div className="px-4 py-3 text-[10px] uppercase tracking-wider text-gray-600 text-center font-medium">
                      Derulează pentru mai multe
                    </div>
                  )}
                </div>

                {/* Footer with shortcuts */}
                <div className="hidden sm:flex border-t border-white/5 px-4 py-2.5 bg-white/[0.02] items-center justify-between">
                  <div className="flex items-center gap-4 text-[10px] text-gray-500 font-medium">
                    <div className="flex items-center gap-1.5">
                      <div className="flex gap-1">
                        <kbd className="min-w-[20px] h-5 flex items-center justify-center rounded bg-white/5 border border-white/10 font-sans">↑</kbd>
                        <kbd className="min-w-[20px] h-5 flex items-center justify-center rounded bg-white/5 border border-white/10 font-sans">↓</kbd>
                      </div>
                      <span className="opacity-70">navigare</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <kbd className="h-5 px-1.5 flex items-center justify-center rounded bg-white/5 border border-white/10 font-sans">enter</kbd>
                      <span className="opacity-70">selectare</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-medium">
                    <kbd className="h-5 px-1.5 flex items-center justify-center rounded bg-white/5 border border-white/10 font-sans">esc</kbd>
                    <span className="opacity-70">închidere</span>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>

        </nav>
      </div>
      {showMobileBottomNav ? <MobileBottomNav variant={mobileBottomNavVariant} /> : null}
    </>
  )
}
