import { formatExerseazaCount, getExerseazaCards } from "@/lib/exerseaza-config"
import type { ExerseazaCountsBySubject } from "@/lib/exerseaza-counts"
import { getPracticeSubjectLabel, isPracticeSubjectId, type PracticeSubjectId } from "@/lib/practice-subject"

export type ProfesorResurseItemId = "exercitii" | "grile" | "teste" | "cursuri" | "trasee_invata"

export type ProfesorResurseGroupId = "teme" | "ora"

export interface ProfesorResurseItem {
  id: ProfesorResurseItemId
  group: ProfesorResurseGroupId
  title: string
  description: string
  href: string | null
  countLabel: string
  comingSoon?: boolean
}

const CURSURI_HREF: Record<PracticeSubjectId, string> = {
  fizica: "/invata/cursuri/fizica",
  matematica: "/invata/cursuri/mate",
  informatica: "/invata/cursuri/info-cpp",
}

const TRASEE_HREF: Record<PracticeSubjectId, string> = {
  fizica: "/invata/fizica",
  matematica: "/invata/mate",
  informatica: "/invata/info",
}

export function resolveTeachingSubject(teachingMaterie: string | null): PracticeSubjectId | null {
  return isPracticeSubjectId(teachingMaterie) ? teachingMaterie : null
}

export function getProfesorResurseItems(
  subject: PracticeSubjectId,
  counts: ExerseazaCountsBySubject,
): ProfesorResurseItem[] {
  const subjectCounts = counts[subject]
  const label = getPracticeSubjectLabel(subject).toLowerCase()
  const practiceCards = getExerseazaCards(subject)

  const exercitii = practiceCards.find((card) => card.id === "exercitii")
  const grile = practiceCards.find((card) => card.id === "grile")
  const teste = practiceCards.find((card) => card.id === "teste")

  return [
    {
      id: "exercitii",
      group: "teme",
      title: "Catalog de probleme",
      description: exercitii?.description ?? `Probleme de ${label}, pe clasă și capitol.`,
      href: exercitii?.href ?? null,
      countLabel: formatExerseazaCount(subjectCounts.exercises, "problemă", "probleme"),
    },
    {
      id: "grile",
      group: "teme",
      title: "Grile",
      description: grile?.description ?? "Întrebări cu variante multiple.",
      href: grile?.href ?? null,
      countLabel: grile?.comingSoon ? "În curând" : formatExerseazaCount(subjectCounts.grile, "grilă", "grile"),
      comingSoon: grile?.comingSoon,
    },
    {
      id: "teste",
      group: "teme",
      title: "Teste",
      description: "Simulări pe clasă și capitol, cu limită de timp.",
      href: teste?.href ?? `/teste?subject=${subject}`,
      countLabel: formatExerseazaCount(subjectCounts.teste, "test", "teste"),
    },
    {
      id: "cursuri",
      group: "ora",
      title: "Cursuri",
      description: `Lecții de ${label}, pe clase și capitole.`,
      href: CURSURI_HREF[subject],
      countLabel: "De parcurs la oră",
    },
    {
      id: "trasee_invata",
      group: "ora",
      title: "Trasee",
      description: `Capitole și lecții interactive la ${label}.`,
      href: TRASEE_HREF[subject],
      countLabel: "Poți da un capitol la temă",
    },
  ]
}
