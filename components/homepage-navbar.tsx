"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { DesktopNavHoverLink } from "@/components/desktop-nav-hover-link"
import { Rocket, BookOpen, Calculator, ListChecks, FlaskConical, Video, FileText, Atom, Thermometer, Zap, Focus, GraduationCap, Waves } from "lucide-react"
import { PRESS_SHRINK_CLASS } from "@/lib/press-shrink"
import { cn } from "@/lib/utils"

type HomePageNavbarProps = {
  variant?: "dark" | "light"
  className?: string
  barClassName?: string
  physicsHome?: boolean
}

const menus = [
  {
    label: "Lecții", icon: BookOpen, href: "/invata/cursuri/fizica",
    items: [
      { label: "Lecții de fizică", href: "/invata/cursuri/fizica", icon: BookOpen, description: "Reia teoria și exemplele explicate, capitol cu capitol." },
      { label: "Simulări interactive", href: "#simulari", icon: FlaskConical, description: "Modifică o mărime și observă cum se schimbă rezultatul." },
      { label: "Meditații la fizică", href: "#meditatii", icon: Video, description: "Vezi cum lucrezi cu un profesor și ce exersezi între ședințe." },
      { label: "Materiale BAC", href: "#materiale", icon: FileText, description: "Găsește lecții, probleme și subiecte cu bareme." },
    ],
  },
  {
    label: "Probleme", icon: Calculator, href: "/probleme",
    items: [
      { label: "Principiile mecanicii", href: "/probleme?capitol=Principiile%20mecanicii", icon: Atom, description: "Identifică forțele și calculează accelerația unui corp." },
      { label: "Legea gazului ideal", href: "/probleme?capitol=Legea%20gazului%20ideal", icon: Thermometer, description: "Aplică relația dintre presiune, volum și temperatură." },
      { label: "Legea lui Ohm", href: "/probleme?capitol=Rezistenta%20electrica.%20Legea%20lui%20Ohm", icon: Zap, description: "Calculează tensiunea, rezistența și intensitatea curentului." },
      { label: "Lentile", href: "/probleme?capitol=Lentile", icon: Focus, description: "Determină poziția și dimensiunea imaginii." },
    ],
  },
  {
    label: "Grile", icon: ListChecks, href: "/grile",
    items: [
      { label: "Clasa a IX-a", href: "/grile?grade=9", icon: Atom, description: "Verifică ce ai înțeles din mecanică și optică geometrică." },
      { label: "Clasa a X-a", href: "/grile?grade=10", icon: Zap, description: "Exersează termodinamica și circuitele electrice." },
      { label: "Clasa a XI-a", href: "/grile?grade=11", icon: Waves, description: "Testează ce știi despre oscilații și unde." },
      { label: "Clasa a XII-a", href: "/grile?grade=12", icon: GraduationCap, description: "Recapitulează conceptele de fizică modernă." },
    ],
  },
]

export function PhysicsHomeLinks({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname()
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div className={`relative ml-6 mr-auto hidden h-full items-stretch gap-1 lg:flex tablet:ml-2 ${compact ? "" : "tablet:flex"}`}>
      {menus.map(menu => (
        <DesktopNavHoverLink
          key={menu.href}
          {...menu}
          items={pathname === "/" ? menu.items : menu.items.map(item =>
            item.href.startsWith("#") ? { ...item, href: `/${item.href}` } : item
          )}
          alignToGroup
          active={false}
          useLightNav
          navPrimaryText="text-gray-900"
          menuId={menu.href}
          open={open === menu.href}
          onOpen={setOpen}
          onClose={id => setOpen(current => current === id ? null : current)}
        />
      ))}
    </div>
  )
}

export function HomePageNavbar({ variant = "dark", className, barClassName, physicsHome }: HomePageNavbarProps) {
  const isLight = variant === "light"

  return (
    <nav className={cn("absolute top-0 left-0 right-0 z-30", className)}>
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className={cn("flex h-24 items-center justify-between", barClassName)}>
          <Link
            href="/"
            className={`title-font animate-fade-in flex flex-shrink-0 items-center gap-2.5 text-3xl font-bold transition-colors ${physicsHome ? "max-md:gap-2 max-md:text-2xl max-md:[&>svg]:size-6" : ""} ${
              isLight ? "text-gray-900 hover:text-gray-700" : "text-white hover:text-gray-300"
            }`}
          >
            <Rocket className={`h-7 w-7 ${isLight ? "text-gray-900" : "text-white"}`} />
            <span className="block font-black whitespace-nowrap">PLANCK</span>
          </Link>

          {physicsHome && <PhysicsHomeLinks />}
          <Link
            href="/login"
            className={`${PRESS_SHRINK_CLASS} inline-flex h-11 items-center rounded-full border-[3px] border-gray-300 px-3 sm:px-6 text-base font-semibold transition-colors ${physicsHome ? "max-md:text-sm max-md:border-2" : ""} ${
              isLight
                ? "bg-white text-[#2f236f] hover:border-gray-500 hover:bg-gray-50"
                : "bg-white text-[#2f236f] hover:border-gray-300 hover:bg-[#f8f5ff]"
            }`}
          >
            Conectare
          </Link>
        </div>
      </div>
    </nav>
  )
}
