import type { LearningPathChapter, LearningPathLesson } from "@/lib/supabase-learning-paths"

function illustratedChapterSlug(slug: string | null) {
  const normalized = slug?.toLowerCase()
  if (slug === "calorimetrie") return slug
  if (normalized === "algoritmi" || normalized === "introducere-matematica" || normalized === "alcatuirea-corpului-uman") {
    return normalized
  }
  if (slug === "optica-geometrica" || slug === "circuite-electrice" || slug === "magnetism-si-fenomene-magnetice") return slug
  if (slug === "modele-de-baza-de-la-date-la-rezultate") return slug
  if (slug === "cinematica-punctului-material") return "cinematica"
  if (slug === "cinematica" || slug === "dinamica" || slug === "termodinamica") return slug
  return null
}

export function withChapterIllustration<T extends Pick<LearningPathChapter, "slug" | "icon_url" | "is_personalized">>(
  chapter: T
): T {
  const slug = illustratedChapterSlug(chapter.slug)
  if (chapter.is_personalized || !slug) return chapter

  return { ...chapter, icon_url: `/images/learning-path/${slug}/traseu.webp` }
}

const illustratedLessons = new Set([
  "calorimetrie/temperatura-si-caldura",
  "calorimetrie/capacitatea-calorica-si-caldura-specifica",
  "calorimetrie/caldura-specifica",
  "calorimetrie/ecuatia-calorimetrica",
  "calorimetrie/calorimetrul",
  "calorimetrie/caldura-molara",
  "calorimetrie/gaze-ideale-la-bac",
  "calorimetrie/schimbari-de-stare",
  "calorimetrie/calduri-latente",
  "cinematica/traiectoria-unui-corp",
  "cinematica/viteza-medie",
  "cinematica/miscarea-rectilinie-uniforma",
  "cinematica/miscarea-uniform-variata",
  "cinematica/caderea-libera",
  "cinematica/acceleratia",
  "cinematica/antrenament-bac-cinematica",
  "cinematica/aruncarea-oblica",
  "cinematica/aruncarea-orizontala",
  "cinematica/aruncarea-verticala",
  "cinematica/intalniri-si-ajungeri",
  "cinematica/pozitia-si-deplasarea",
  "dinamica/forta",
  "dinamica/principiile-lui-newton",
  "dinamica/forta-gravitationala-si-greutatea",
  "dinamica/forta-de-frecare",
  "dinamica/forta-elastica",
  "dinamica/corpuri-pe-planuri-inclinate",
  "dinamica/lucrul-mecanic",
  "dinamica/energia-si-teoreme-de-variatie",
  "dinamica/putere-si-randament",
  "dinamica/impuls-si-cantitate-de-miscare",
  "termodinamica/starea-termica-a-unui-corp",
  "termodinamica/structura-moleculara-a-substantei",
  "termodinamica/teoria-cinetica-a-gazelor",
  "termodinamica/gazul-ideal-legile-gazelor",
  "termodinamica/transformari-termodinamice",
  "termodinamica/principiul-i-al-termodinamicii",
  "termodinamica/principiul-ii-al-termodinamicii",
  "optica-geometrica/natura-luminii-in-optica",
  "optica-geometrica/raze-de-lumina-si-fascicule",
  "optica-geometrica/legile-reflexiei",
  "optica-geometrica/legile-refractiei",
  "optica-geometrica/refractia-prin-prisma",
  "optica-geometrica/lentile-subtiri",
  "optica-geometrica/sisteme-optice",
  "circuite-electrice/curentul-electric",
  "circuite-electrice/legile-lui-ohm",
  "circuite-electrice/legile-lui-kirchhoff",
  "circuite-electrice/rezistoare-in-serie-si-paralel",
  "circuite-electrice/surse-electrice",
  "circuite-electrice/puterea-si-energia-electrica",
  "circuite-electrice/gruparea-surselor",
  "circuite-electrice/condensatorul-in-circuit-de-curent-continuu",
  "circuite-electrice/instrumente-de-masura",
  "magnetism-si-fenomene-magnetice/campul-magnetic",
  "magnetism-si-fenomene-magnetice/campul-magnetic-al-curentului-electric",
  "magnetism-si-fenomene-magnetice/forta-lorentz",
  "magnetism-si-fenomene-magnetice/interactiunea-dintre-conductoare-paralele",
  "magnetism-si-fenomene-magnetice/campul-magnetic-al-solenoidului",
  "magnetism-si-fenomene-magnetice/fluxul-magnetic",
  "magnetism-si-fenomene-magnetice/inductia-electromagnetica",
  "magnetism-si-fenomene-magnetice/autoinductia",
  "alcatuirea-corpului-uman/sistemul-nervos",
  "modele-de-baza-de-la-date-la-rezultate/modele-de-regresie-prezicerea-valorilor-exacte",
  "modele-de-baza-de-la-date-la-rezultate/modele-de-clasificare-prezicerea-categoriilor",
  "modele-de-baza-de-la-date-la-rezultate/introducere-in-scikit-learn",
  "modele-de-baza-de-la-date-la-rezultate/primul-model-de-regresie-in-scikit-learn",
  "modele-de-baza-de-la-date-la-rezultate/primul-model-de-clasificare-in-scikit-learn",
])

// These lessons have no slug. Keep the illustration stable when lessons are reordered.
const imagesByLessonId = new Map([
  ["algoritmi/ad357717-c55e-4a38-83f1-57836e780c09", "introducere"],
  ["algoritmi/adb9b8b6-15c0-460d-bd42-cc53a2a9d417", "complexitate"],
  ["algoritmi/814d7ea2-d2b7-4e41-8eae-6c6121c23bb7", "recursivitate"],
  ["algoritmi/da8abddf-3567-46f2-b859-ac54875535b4", "cautare"],
  ["algoritmi/ffa2c887-dff1-4c1a-914a-c74090c6edcb", "sortare"],
  ["algoritmi/ea51bc45-2106-4031-a93c-6173a4768991", "sortare-eficienta"],
  ["algoritmi/dc60abe7-5d24-4fff-b10f-a3feddcc7435", "stive-si-cozi"],
  ["algoritmi/c977d055-0b43-4e8c-8f20-b252d92a8b77", "liste-inlantuite"],
  ["algoritmi/14a78151-6510-44ce-ac84-36afaa209837", "arbori"],
  ["algoritmi/be1dc5d5-654b-4324-a1f3-b59010e4df4c", "tabele-hash"],
  ["algoritmi/6d38ee23-a519-4817-ac54-044154ed828f", "grafuri"],
  ["algoritmi/eecb4fca-8a2e-49cd-b9ed-7461fe5cee76", "dijkstra"],
  ["algoritmi/afd63afb-883b-49fa-90b8-d009c0f27341", "programare-dinamica"],
  ["introducere-matematica/b4b0859e-8192-4432-90f3-94e59982fddc", "demonstratie"],
  ["introducere-matematica/9b17a81d-befd-4d00-9a46-e23c8cc1e85a", "logica"],
  ["introducere-matematica/9e8b34c2-4e52-4d26-bac4-06ef286c5bef", "diagrame-venn"],
  ["introducere-matematica/71774376-7805-4853-b9ec-d3822b6f9571", "multimi-numerice"],
  ["introducere-matematica/dedbdeac-80fd-44c2-af98-5832bf6b4cce", "puteri-si-radicali"],
  ["introducere-matematica/69e695e9-80dd-4624-be36-83cd19d22e9d", "procente"],
  ["introducere-matematica/6307cde2-a509-4913-b376-3cc25723af43", "ecuatii"],
  ["alcatuirea-corpului-uman/99727085-0d95-4eba-b7e8-6b6c1767c532", "topografia-organelor"],
  ["alcatuirea-corpului-uman/f8d15304-156d-4a81-8eca-17b28c020273", "celula"],
  ["alcatuirea-corpului-uman/8dcb2fac-baa2-4623-92fb-84e1f6a462d3", "proprietatile-celulei"],
  ["alcatuirea-corpului-uman/02a54a27-4923-46eb-b570-2d931d812bb8", "tesuturi"],
  ["introducere-python/66aac840-2830-4993-b6df-5958ccca74e7", "program"],
  ["introducere-python/6b5117c3-342e-43bb-9f9b-d17556f7d7a4", "variabile"],
  ["introducere-python/2cd8aead-4c8b-4741-a046-18de5cb0b0ce", "input-output"],
  ["introducere-python/993b60c4-84aa-41e3-aced-2c7e54776cf5", "conditii"],
  ["introducere-python/43cc3116-6301-4690-8a19-0b6784e10362", "bucle"],
  ["introducere-python/d5645e7a-da6a-42df-beeb-1e97cb64820c", "functii"],
  ["introducere-python/c289624a-2600-4e21-868d-bd5e6718f947", "siruri-de-caractere"],
  ["introducere-python/14b93d94-d6bf-4036-a5d4-b518ba5832b8", "liste"],
  ["introducere-python/3641b824-bc21-4249-b57b-bf953e0ae753", "dictionare-si-multimi"],
  ["introducere-python/160cedf4-da05-4ad1-82cc-a9c5a5c463d7", "fisiere"],
  ["introducere-python/d535f707-4596-4755-b750-54bf69d3d720", "erori-si-exceptii"],
])

/** Use local artwork only for the corresponding official chapter and lesson. */
export function withLessonIllustration<T extends Pick<LearningPathLesson, "id" | "slug" | "image_url">>(
  chapter: Pick<LearningPathChapter, "slug" | "is_personalized">,
  lesson: T
): T {
  // Python keeps its original chapter cover. Only its lessons have local artwork.
  const chapterSlug = chapter.slug?.toLowerCase() === "introducere-python"
    ? "introducere-python"
    : illustratedChapterSlug(chapter.slug)
  if (chapter.is_personalized || !chapterSlug) return lesson

  const image = imagesByLessonId.get(`${chapterSlug}/${lesson.id}`)
  if (image) return { ...lesson, image_url: `/images/learning-path/${chapterSlug}/${image}.webp` }
  if (!lesson.slug) return lesson

  const key = `${chapterSlug}/${lesson.slug}`
  if (!illustratedLessons.has(key)) return lesson

  return { ...lesson, image_url: `/images/learning-path/${key}.webp` }
}
