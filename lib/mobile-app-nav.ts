import type { LucideIcon } from "lucide-react"
import { BookOpen, Calculator, Home, KeyRound, Library, NotebookPen, User, Users } from "lucide-react"
import { isInformaticaProblemDetailRoute } from "@/lib/planckcode-shell-routes"

export const MOBILE_BOTTOM_NAV_HEIGHT = "4.5rem"

/** Scoped to body.mobile-app-shell below 948px — safe on desktop and non-shell routes */
export const MOBILE_BOTTOM_NAV_PADDING_CLASS = "mobile-bottom-nav-pad"
export const MOBILE_BOTTOM_NAV_UPGRADE_BANNER_PADDING_CLASS = "mobile-bottom-nav-upgrade-banner-pad"
export const MOBILE_BOTTOM_NAV_OFFSET_CLASS = "mobile-bottom-nav-offset"
export const MOBILE_BOTTOM_NAV_FAB_OFFSET_CLASS = "mobile-bottom-nav-fab-offset"
export const MOBILE_CURSURI_VIEWPORT_CLASS = "mobile-cursuri-viewport"
export const MOBILE_BOTTOM_NAV_QUIZ_PADDING_CLASS = "mobile-bottom-nav-quiz-pad"
export const MOBILE_BOTTOM_NAV_FAB_ABOVE_QUIZ_CLASS = "mobile-bottom-nav-fab-above-quiz"
export const MOBILE_BOTTOM_NAV_DRAFT_PADDING_CLASS = "mobile-bottom-nav-draft-pad"
export const MOBILE_BOTTOM_NAV_DRAFT_PREVIEW_PADDING_CLASS = "mobile-bottom-nav-draft-preview-pad"

const LEARNING_PATH_ITEM_ROUTE = /^\/invata\/[^/]+\/[^/]+\/\d+\/?$/
const LEARNING_PATH_LESSON_ROUTE = /^\/invata\/[^/]+\/[^/]+\/?$/

export function isLearningPathItemRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return LEARNING_PATH_ITEM_ROUTE.test(pathname)
}

/** Lecție cu listă de itemi (/invata/capitol/lectie), fără index de item. */
export function isLearningPathLessonRoute(pathname: string | null | undefined): boolean {
  if (!pathname || isLearningPathItemRoute(pathname)) return false
  return LEARNING_PATH_LESSON_ROUTE.test(pathname)
}

export function isMobileLessonItemsShellRoute(
  pathname: string | null | undefined,
  isAuthenticated: boolean,
): boolean {
  return isAuthenticated && isLearningPathLessonRoute(pathname)
}

/** Hub learning paths list (`/invata` exact, not lesson/item routes). */
export function isInvataHubRoute(pathname: string | null | undefined): boolean {
  return pathname === "/invata"
}

/** Hub /exerseaza and destinations opened from it (catalogs, grile, flashcards). */
export function isFlashcardRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/invata/flashcard-uri" || pathname.startsWith("/invata/flashcard-uri/")
}

export function isExerseazaRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return (
    pathname === "/exerseaza" ||
    pathname.startsWith("/exerseaza/") ||
    pathname.startsWith("/probleme") ||
    pathname.startsWith("/matematica/probleme") ||
    pathname.startsWith("/informatica/probleme") ||
    pathname === "/grile" ||
    pathname.startsWith("/grile/") ||
    pathname === "/teste" ||
    pathname.startsWith("/teste/") ||
    isFlashcardRoute(pathname)
  )
}

export function isPregatireRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/pregatire" || pathname.startsWith("/pregatire/")
}

export function isGrileRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/grile" || pathname.startsWith("/grile/")
}

export function isTesteRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/teste" || pathname.startsWith("/teste/")
}

export function isMatematicaProblemsCatalogRoute(pathname: string | null | undefined): boolean {
  return pathname === "/matematica/probleme"
}

export function isInformaticaProblemsCatalogRoute(pathname: string | null | undefined): boolean {
  return pathname === "/informatica/probleme"
}

export function isSubjectPracticeCatalogRoute(pathname: string | null | undefined): boolean {
  return isMatematicaProblemsCatalogRoute(pathname) || isInformaticaProblemsCatalogRoute(pathname)
}

/** Catalog page and problem detail pages (`/matematica/probleme[/id]`, `/informatica/probleme[/id]`). */
export function isSubjectPracticeRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname.startsWith("/matematica/probleme") || pathname.startsWith("/informatica/probleme")
}

/** Physics problem statement page (`/probleme/[id]`, not catalog pagination). */
export function isPhysicsProblemDetailRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return /^\/probleme\/[^/]+$/.test(pathname) && !pathname.startsWith("/probleme/pagina")
}

/** Math problem statement page (`/matematica/probleme/[id]`). */
export function isMatematicaProblemDetailRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return /^\/matematica\/probleme\/[^/]+$/.test(pathname)
}

/** Any practice problem statement page (physics / math / informatics). */
export function isPracticeProblemDetailRoute(pathname: string | null | undefined): boolean {
  return (
    isPhysicsProblemDetailRoute(pathname) ||
    isMatematicaProblemDetailRoute(pathname) ||
    isInformaticaProblemDetailRoute(pathname)
  )
}

/** Catalog hub for the current problem-detail subject. */
export function getPracticeProblemCatalogHref(pathname: string | null | undefined): string {
  if (isInformaticaProblemDetailRoute(pathname)) return "/informatica/probleme"
  if (isMatematicaProblemDetailRoute(pathname)) return "/matematica/probleme"
  return "/probleme"
}

export function isProfesorTemeRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/profesor/teme" || pathname.startsWith("/profesor/teme/")
}

export function isProfesorResurseRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/profesor/resurse" || pathname.startsWith("/profesor/resurse/")
}

export function isParentDashboardRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/dashboard/parent" || pathname === "/dashboard/parent/"
}

export function isParentTemeRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/dashboard/parent/teme" || pathname.startsWith("/dashboard/parent/teme/")
}

export function isParentCatalogRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/dashboard/parent/catalog" || pathname.startsWith("/dashboard/parent/catalog/")
}

export function isParentMessagesRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/dashboard/parent/mesaje" || pathname.startsWith("/dashboard/parent/mesaje/")
}

export function isParentRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return (
    isParentDashboardRoute(pathname) ||
    isParentTemeRoute(pathname) ||
    isParentCatalogRoute(pathname) ||
    isParentMessagesRoute(pathname)
  )
}

export function isCommunityRoute(pathname: string | null | undefined): boolean {
  return pathname === "/comunitate"
}

export function isClassroomsRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/classrooms" || pathname.startsWith("/classrooms/")
}

export function isCastigaRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/castiga" || pathname.startsWith("/castiga/")
}

export function isProfesorRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false
  return pathname === "/profesor" || pathname.startsWith("/profesor/")
}

export function isMobileAppShellRoute(
  pathname: string | null | undefined,
  isAuthenticated: boolean,
): boolean {
  if (!pathname) return false
  if (isLearningPathItemRoute(pathname) || isLearningPathLessonRoute(pathname)) return false

  // Guests get the same mobile top + bottom bars on Pregatire (not the hamburger navbar).
  if (!isAuthenticated) {
    return isPregatireRoute(pathname)
  }

  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname.startsWith("/invata") ||
    pathname === "/exerseaza" ||
    pathname.startsWith("/exerseaza/") ||
    isPregatireRoute(pathname) ||
    pathname.startsWith("/probleme") ||
    isSubjectPracticeRoute(pathname) ||
    pathname.startsWith("/abonament") ||
    pathname.startsWith("/profil") ||
    pathname.startsWith("/shop") ||
    isCastigaRoute(pathname) ||
    isClassroomsRoute(pathname) ||
    isCommunityRoute(pathname) ||
    isProfesorRoute(pathname) ||
    isGrileRoute(pathname) ||
    isTesteRoute(pathname) ||
    pathname === "/blog" ||
    pathname.startsWith("/blog/")
  )
}

/** Grile + problem statements use a focused layout without the global bottom tab bar. */
export function shouldShowMobileBottomNav(
  pathname: string | null | undefined,
  isAuthenticated: boolean,
): boolean {
  return (
    isMobileAppShellRoute(pathname, isAuthenticated) &&
    !isGrileRoute(pathname) &&
    !isPracticeProblemDetailRoute(pathname)
  )
}

function formatMobileTopBarDate(): string {
  const d = new Date()
  const weekdays = ["Duminică", "Luni", "Marți", "Miercuri", "Joi", "Vineri", "Sâmbătă"]
  const months = ["ian", "feb", "mar", "apr", "mai", "iun", "iul", "aug", "sep", "oct", "nov", "dec"]
  return `${weekdays[d.getDay()]} • ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`
}

export interface MobileTopBarContent {
  primary: string
  secondary?: string
}

export function getMobileTopBarContent(
  pathname: string | null | undefined,
  displayName: string,
): MobileTopBarContent {
  if (isParentTemeRoute(pathname)) {
    return { primary: "Teme" }
  }

  if (isParentCatalogRoute(pathname)) {
    return { primary: "Catalog" }
  }

  const isDashboard =
    pathname === "/dashboard" || pathname?.startsWith("/dashboard/") === true

  if (isDashboard) {
    return {
      primary: `Bună, ${displayName} 👋`,
      secondary: formatMobileTopBarDate(),
    }
  }

  if (pathname === "/invata/fizica") {
    return { primary: "Fizica" }
  }

  if (pathname === "/invata/mate") {
    return { primary: "Matematica" }
  }

  if (pathname === "/invata/info") {
    return { primary: "Informatica" }
  }

  if (pathname === "/invata/cursuri" || pathname?.startsWith("/invata/cursuri/")) {
    return { primary: "Cursuri" }
  }

  if (pathname?.startsWith("/invata")) {
    return { primary: "Invata" }
  }

  if (isPregatireRoute(pathname)) {
    return { primary: "Pregatire" }
  }

  if (pathname === "/exerseaza" || pathname?.startsWith("/exerseaza/")) {
    return { primary: "Exerseaza" }
  }

  if (pathname?.startsWith("/probleme") || isSubjectPracticeRoute(pathname)) {
    return { primary: "Exerseaza" }
  }

  if (pathname?.startsWith("/abonament")) {
    return { primary: "Premium" }
  }

  if (pathname?.startsWith("/profil")) {
    return { primary: "Profil" }
  }

  if (pathname?.startsWith("/shop")) {
    return { primary: "Magazin PLANCKPASS" }
  }

  if (isCastigaRoute(pathname)) {
    return { primary: "Roata cu premii" }
  }

  if (pathname === "/grile") {
    return { primary: "Grile" }
  }

  if (pathname === "/teste" || pathname?.startsWith("/teste/")) {
    return { primary: "Teste" }
  }

  if (pathname === "/blog" || pathname?.startsWith("/blog/")) {
    return { primary: "Blog" }
  }

  if (isClassroomsRoute(pathname)) {
    return { primary: "Clasele mele" }
  }

  if (isProfesorTemeRoute(pathname)) {
    return { primary: "Teme" }
  }

  if (isProfesorResurseRoute(pathname)) {
    return { primary: "Resurse de predare" }
  }

  return { primary: "PLANCK" }
}

export interface MobileBottomNavItem {
  href: string
  label: string
  icon?: LucideIcon
  isActive: (pathname: string | null | undefined) => boolean
  /** Center action that protrudes above the bar */
  elevated?: boolean
  /** Image icon instead of Lucide */
  imageSrc?: string
  /** Hide the text label under the icon */
  hideLabel?: boolean
  /** Small notification-style dot over the icon */
  showDot?: boolean
}

export const MOBILE_BOTTOM_NAV_ITEMS: MobileBottomNavItem[] = [
  {
    href: "/dashboard",
    label: "Acasa",
    icon: Home,
    isActive: (pathname) =>
      pathname === "/dashboard" || pathname?.startsWith("/dashboard/") === true,
  },
  {
    href: "/invata",
    label: "Invata",
    icon: BookOpen,
    isActive: (pathname) =>
      Boolean(pathname?.startsWith("/invata")) && !isLearningPathItemRoute(pathname),
  },
  {
    href: "/exerseaza",
    label: "Exerseaza",
    icon: Calculator,
    isActive: (pathname) => isExerseazaRoute(pathname),
  },
  {
    href: "/comunitate",
    label: "Comunitate",
    icon: Users,
    isActive: (pathname) => isCommunityRoute(pathname) || isClassroomsRoute(pathname),
  },
  {
    href: "/profil",
    label: "Profil",
    icon: User,
    isActive: (pathname) => Boolean(pathname?.startsWith("/profil")),
  },
]

export const MOBILE_BOTTOM_NAV_TEACHER_ITEMS: MobileBottomNavItem[] = [
  {
    href: "/dashboard",
    label: "Acasa",
    icon: Home,
    isActive: (pathname) =>
      pathname === "/dashboard" || pathname?.startsWith("/dashboard/") === true,
  },
  {
    href: "/classrooms",
    label: "Clasele mele",
    icon: Users,
    isActive: (pathname) => isClassroomsRoute(pathname),
  },
  {
    href: "/profesor/teme",
    label: "Teme",
    icon: NotebookPen,
    isActive: (pathname) => isProfesorTemeRoute(pathname),
  },
  {
    href: "/profesor/resurse",
    label: "Resurse",
    icon: Library,
    isActive: (pathname) => isProfesorResurseRoute(pathname),
  },
  {
    href: "/profil",
    label: "Profil",
    icon: User,
    isActive: (pathname) => Boolean(pathname?.startsWith("/profil")),
  },
]

export const MOBILE_BOTTOM_NAV_PARENT_ITEMS: MobileBottomNavItem[] = [
  {
    href: "/dashboard/parent",
    label: "Acasa",
    icon: Home,
    isActive: (pathname) => isParentDashboardRoute(pathname),
  },
  {
    href: "/dashboard/parent/teme",
    label: "Teme",
    icon: NotebookPen,
    isActive: (pathname) => isParentTemeRoute(pathname) || isParentMessagesRoute(pathname),
  },
  {
    href: "/dashboard/parent/catalog",
    label: "Catalog",
    icon: BookOpen,
    isActive: (pathname) => isParentCatalogRoute(pathname),
  },
  {
    href: "/abonament",
    label: "Abonament",
    icon: KeyRound,
    isActive: (pathname) => Boolean(pathname?.startsWith("/abonament")),
  },
  {
    href: "/profil",
    label: "Profil",
    icon: User,
    isActive: (pathname) => Boolean(pathname?.startsWith("/profil")),
  },
]
