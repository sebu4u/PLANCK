import Link from "next/link"
import { ChevronRight, GraduationCap } from "lucide-react"
import { getExerseazaCards, type ExerseazaCardConfig, type ExerseazaCardId } from "@/lib/exerseaza-config"
import { getPracticeSubjectRoute, PRACTICE_SUBJECTS } from "@/lib/practice-subject"
import { PRESS_SHRINK_CLASS } from "@/lib/press-shrink"
import { cn } from "@/lib/utils"

const MOBILE_CARD_ACCENTS: Record<
  ExerseazaCardId,
  { iconBg: string; iconColor: string; titleColor: string }
> = {
  exercitii: {
    iconBg: "bg-[#dbeafe]",
    iconColor: "text-[#1d4ed8]",
    titleColor: "text-[#2563eb]",
  },
  grile: {
    iconBg: "bg-[#ffedd5]",
    iconColor: "text-[#c2410c]",
    titleColor: "text-[#c2410c]",
  },
  teste: {
    iconBg: "bg-[#fef3c7]",
    iconColor: "text-[#b45309]",
    titleColor: "text-[#92400e]",
  },
  flashcard: {
    iconBg: "bg-[#d1fae5]",
    iconColor: "text-[#047857]",
    titleColor: "text-[#0f766e]",
  },
}

function MobileCard({
  card,
  countLabel,
}: {
  card: ExerseazaCardConfig
  countLabel: string
}) {
  const Icon = card.icon
  const accent = MOBILE_CARD_ACCENTS[card.id]

  if (!card.href || card.comingSoon) return null
  return (
    <Link href={card.href} className={cn(PRESS_SHRINK_CLASS,
      "flex min-w-0 flex-col items-start rounded-2xl border border-b-[3px] border-[#dedbea] bg-white p-3")}>
      <span className={cn("flex size-9 items-center justify-center rounded-xl", accent.iconBg, accent.iconColor)}>
        <Icon size={20} aria-hidden />
      </span>
      <span className={cn("mt-2 font-bold leading-tight", accent.titleColor)}>
        {card.id === "exercitii" ? "Probleme" : card.id === "flashcard" ? "Flashcards" : card.title}
      </span>
      <span className="mt-0.5 text-xs text-slate-600">{countLabel}</span>
    </Link>
  )
}

export function OtherCatalogs() {
  return (
    <div className="flex flex-wrap gap-2">
      {PRACTICE_SUBJECTS.filter(s => s.id !== "fizica").map(({ id, label, icon: Icon }) => (
        <Link key={id} href={getPracticeSubjectRoute(id)} aria-label={`Probleme de ${label.toLowerCase()}`}
          className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-violet-200 bg-white px-2 text-sm font-semibold text-violet-800 lg:flex-none lg:px-4">
          <Icon size={16} aria-hidden /> {label}
        </Link>
      ))}
    </div>
  )
}

export function MobilePracticeOptions({ countLabel }: { countLabel?: (card: ExerseazaCardConfig) => string }) {
  const cards = getExerseazaCards("fizica")
  return (
    <>
      <nav aria-label="Exersează la fizică" className="grid grid-cols-2 gap-2.5 tablet:grid-cols-4 tablet:gap-4">
        {cards.map((card) => (
          <MobileCard
            key={card.id}
            card={card}
            countLabel={countLabel?.(card) ?? "\u00a0"}
          />
        ))}
        <Link href="/simulari-bac" className="press-shrink col-span-2 tablet:col-span-4 flex items-center gap-3 rounded-2xl border border-b-[3px] border-violet-200 bg-white p-3 font-bold text-violet-800">
          <span className="flex size-10 items-center justify-center rounded-xl bg-violet-100">
            <GraduationCap size={23} aria-hidden />
          </span>
          Subiecte BAC
          <ChevronRight className="ml-auto size-5" aria-hidden />
        </Link>
      </nav>
      <section>
        <h2 className="mb-2 text-base font-bold">Probleme la alte materii</h2>
        <OtherCatalogs />
      </section>
    </>
  )
}
