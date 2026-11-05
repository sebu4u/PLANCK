import { CATALOG_CHAPTER_OPTIONS } from "@/lib/physics-catalog-chapters"
import type { FizicaRouteSlug } from "@/lib/supabase-fizica-learning-map"

/**
 * Programa de bac 2027 pentru fizică, profil real (mate-info și științe ale naturii).
 * Ordinul de bac 2027, art. 3 alin. (2), trimite la anexa 2 a OMECTS nr. 5610/2012.
 * Lista de mai jos comprimă acea anexă: mecanică, termodinamică, curent continuu, optică.
 * Varianta tehnologică, mai scurtă, nu este folosită.
 */

export interface BacChapter {
  id: string
  title: string
  routeSlug: FizicaRouteSlug
  catalogCategories: string[]
}

export interface CatalogChapterMeta {
  title: string
  classYear: 9 | 10 | 11 | 12
  routeSlug: FizicaRouteSlug | null
}

const c9 = CATALOG_CHAPTER_OPTIONS["a 9-a"]
const c10 = CATALOG_CHAPTER_OPTIONS["a 10-a"]
const c11 = CATALOG_CHAPTER_OPTIONS["a 11-a"]
const c12 = CATALOG_CHAPTER_OPTIONS["a 12-a"]

export const catalog = {
  c9: {
    mru: c9[0],
    mruv: c9[1],
    greutate: c9[2],
    principii: c9[3],
    frecare: c9[4],
    elastica: c9[5],
    atractie: c9[6],
    circulara: c9[7],
    lucru: c9[8],
    energie: c9[9],
    impuls: c9[10],
    ciocniri: c9[11],
    statica: c9[12],
    optica: c9[13],
    lentile: c9[14],
    instrumente: c9[15],
  },
  c10: {
    gaz: c10[0],
    lucru: c10[1],
    principiul1: c10[2],
    principiul2: c10[3],
    calorimetrie: c10[4],
    electrostatica: c10[5],
    ohm: c10[6],
    grupare: c10[7],
    kirchhoff: c10[8],
    energie: c10[9],
    magnetism: c10[10],
  },
  c11: {
    pendul: c11[0],
    unde: c11[1],
    alternativ: c11[2],
    serie: c11[3],
    paralel: c11[4],
    mixt: c11[5],
    oscilant: c11[6],
    prisma: c11[7],
    young: c11[8],
    dispozitive: c11[9],
    localizata: c11[10],
    difractie: c11[11],
    polarizare: c11[12],
  },
  c12: {
    fotoelectric: c12[0],
    compton: c12[1],
    model: c12[2],
    razeX: c12[3],
    nucleu: c12[4],
    reactii: c12[5],
    radiatii: c12[6],
    particule: c12[7],
  },
} as const

const routeByCategory: Record<string, FizicaRouteSlug | null> = {
  [catalog.c9.mru]: "mecanica",
  [catalog.c9.mruv]: "mecanica",
  [catalog.c9.greutate]: "mecanica",
  [catalog.c9.principii]: "mecanica",
  [catalog.c9.frecare]: "mecanica",
  [catalog.c9.elastica]: "mecanica",
  [catalog.c9.atractie]: "mecanica",
  [catalog.c9.circulara]: "mecanica",
  [catalog.c9.lucru]: "mecanica",
  [catalog.c9.energie]: "mecanica",
  [catalog.c9.impuls]: "mecanica",
  [catalog.c9.ciocniri]: "mecanica",
  [catalog.c9.statica]: "mecanica",
  [catalog.c9.optica]: "optica",
  [catalog.c9.lentile]: "optica",
  [catalog.c9.instrumente]: "optica",
  [catalog.c10.gaz]: "termodinamica",
  [catalog.c10.lucru]: "termodinamica",
  [catalog.c10.principiul1]: "termodinamica",
  [catalog.c10.principiul2]: "termodinamica",
  [catalog.c10.calorimetrie]: "termodinamica",
  [catalog.c10.electrostatica]: "electricitate",
  [catalog.c10.ohm]: "electricitate",
  [catalog.c10.grupare]: "electricitate",
  [catalog.c10.kirchhoff]: "electricitate",
  [catalog.c10.energie]: "electricitate",
  [catalog.c10.magnetism]: "electricitate",
  [catalog.c11.pendul]: "mecanica",
  [catalog.c11.unde]: "mecanica",
  [catalog.c11.alternativ]: "electricitate",
  [catalog.c11.serie]: "electricitate",
  [catalog.c11.paralel]: "electricitate",
  [catalog.c11.mixt]: "electricitate",
  [catalog.c11.oscilant]: "electricitate",
  [catalog.c11.prisma]: "optica",
  [catalog.c11.young]: "optica",
  [catalog.c11.dispozitive]: "optica",
  [catalog.c11.localizata]: "optica",
  [catalog.c11.difractie]: "optica",
  [catalog.c11.polarizare]: "optica",
  [catalog.c12.fotoelectric]: null,
  [catalog.c12.compton]: null,
  [catalog.c12.model]: null,
  [catalog.c12.razeX]: null,
  [catalog.c12.nucleu]: null,
  [catalog.c12.reactii]: null,
  [catalog.c12.radiatii]: null,
  [catalog.c12.particule]: null,
}

function isDiverse(title: string): boolean {
  return title.trim().toLowerCase().startsWith("probleme diverse")
}

const catalogLabelByYear = {
  9: "a 9-a",
  10: "a 10-a",
  11: "a 11-a",
  12: "a 12-a",
} as const

export function catalogChaptersForYear(classYear: 9 | 10 | 11 | 12): CatalogChapterMeta[] {
  const label = catalogLabelByYear[classYear]
  return CATALOG_CHAPTER_OPTIONS[label]
    .filter((title) => !isDiverse(title))
    .map((title) => ({
      title,
      classYear,
      routeSlug: routeByCategory[title] ?? null,
    }))
}

export function routeSlugForCatalogCategory(title: string): FizicaRouteSlug | null {
  return routeByCategory[title] ?? null
}

const { c9: k9, c10: k10 } = catalog

export const BAC_CHAPTERS: BacChapter[] = [
  {
    id: "A.1.1",
    title: "Mișcare și repaus",
    routeSlug: "mecanica",
    catalogCategories: [k9.mru, k9.mruv],
  },
  {
    id: "A.1.2",
    title: "Principiul I",
    routeSlug: "mecanica",
    catalogCategories: [k9.principii],
  },
  {
    id: "A.1.3",
    title: "Principiul al II-lea",
    routeSlug: "mecanica",
    catalogCategories: [k9.principii],
  },
  {
    id: "A.1.4",
    title: "Principiul al III-lea",
    routeSlug: "mecanica",
    catalogCategories: [k9.principii, k9.statica],
  },
  {
    id: "A.1.5",
    title: "Legea lui Hooke. Tensiunea în fir",
    routeSlug: "mecanica",
    catalogCategories: [k9.elastica],
  },
  {
    id: "A.1.6",
    title: "Legile frecării la alunecare",
    routeSlug: "mecanica",
    catalogCategories: [k9.frecare],
  },
  {
    id: "A.2.1",
    title: "Lucrul mecanic. Puterea mecanică",
    routeSlug: "mecanica",
    catalogCategories: [k9.lucru],
  },
  {
    id: "A.2.2",
    title: "Teorema variației energiei cinetice",
    routeSlug: "mecanica",
    catalogCategories: [k9.energie],
  },
  {
    id: "A.2.3",
    title: "Energia potențială gravitațională",
    routeSlug: "mecanica",
    catalogCategories: [k9.energie, k9.greutate],
  },
  {
    id: "A.2.4",
    title: "Legea conservării energiei mecanice",
    routeSlug: "mecanica",
    catalogCategories: [k9.energie],
  },
  {
    id: "A.2.5",
    title: "Teorema variației impulsului",
    routeSlug: "mecanica",
    catalogCategories: [k9.impuls],
  },
  {
    id: "A.2.6",
    title: "Legea conservării impulsului",
    routeSlug: "mecanica",
    catalogCategories: [k9.ciocniri, k9.impuls],
  },
  {
    id: "B.1.1",
    title: "Ecuația termică de stare",
    routeSlug: "termodinamica",
    catalogCategories: [k10.gaz],
  },
  {
    id: "B.1.2",
    title: "Transformări de stare ale gazului ideal",
    routeSlug: "termodinamica",
    catalogCategories: [k10.gaz],
  },
  {
    id: "B.2.1",
    title: "Lucrul mecanic în termodinamică",
    routeSlug: "termodinamica",
    catalogCategories: [k10.lucru],
  },
  {
    id: "B.2.2",
    title: "Energia internă",
    routeSlug: "termodinamica",
    catalogCategories: [k10.lucru],
  },
  {
    id: "B.2.3",
    title: "Principiul I al termodinamicii",
    routeSlug: "termodinamica",
    catalogCategories: [k10.principiul1],
  },
  {
    id: "B.2.4",
    title: "Căldura. Calorimetrie",
    routeSlug: "termodinamica",
    catalogCategories: [k10.calorimetrie],
  },
  {
    id: "B.3.1",
    title: "Principiul al II-lea al termodinamicii",
    routeSlug: "termodinamica",
    catalogCategories: [k10.principiul2],
  },
  {
    id: "B.3.2",
    title: "Randamentul motoarelor termice",
    routeSlug: "termodinamica",
    catalogCategories: [k10.principiul2],
  },
  {
    id: "C.1.1",
    title: "Curentul electric. Intensitatea",
    routeSlug: "electricitate",
    catalogCategories: [k10.ohm],
  },
  {
    id: "C.2.1",
    title: "Legea lui Ohm",
    routeSlug: "electricitate",
    catalogCategories: [k10.ohm],
  },
  {
    id: "C.3.1",
    title: "Legile lui Kirchhoff",
    routeSlug: "electricitate",
    catalogCategories: [k10.kirchhoff],
  },
  {
    id: "C.4.1",
    title: "Gruparea rezistoarelor",
    routeSlug: "electricitate",
    catalogCategories: [k10.grupare],
  },
  {
    id: "C.5.1",
    title: "Energia și puterea electrică",
    routeSlug: "electricitate",
    catalogCategories: [k10.energie],
  },
  {
    id: "D.1.1",
    title: "Reflexia și refracția luminii",
    routeSlug: "optica",
    catalogCategories: [k9.optica],
  },
  {
    id: "D.2.1",
    title: "Lentile subțiri",
    routeSlug: "optica",
    catalogCategories: [k9.lentile],
  },
  {
    id: "D.3.1",
    title: "Instrumente optice",
    routeSlug: "optica",
    catalogCategories: [k9.instrumente, k9.lentile],
  },
]

const bacById = new Map(BAC_CHAPTERS.map((chapter) => [chapter.id, chapter]))

export function bacChapterById(id: string): BacChapter | null {
  return bacById.get(id) ?? null
}

export const FIZICA_ROUTE_TITLES: Record<FizicaRouteSlug, string> = {
  mecanica: "Mecanică",
  termodinamica: "Termodinamică",
  electricitate: "Electricitate",
  optica: "Optică",
}
