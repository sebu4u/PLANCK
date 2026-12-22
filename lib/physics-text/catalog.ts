// Anexa 2 la OMECTS 5610/2012, aplicabilă prin OMEC 5211/2026, art. 3 (2).
// The slugs also identify existing text lessons. Never use learning_path_lessons IDs here.
export const physicsChapters = [
  {
    id: "cinematica", title: "Cinematică", area: "Mecanică",
    color: "#1949ba", tint: "#e6f0ff", image: "/images/lessons/chapters/cinematica.webp",
    lessons: [
      ["sistem-de-referinta-si-traiectoria", "Reper, traiectorie și deplasare", "cinematica/traiectoria-unui-corp"],
      ["viteza-medie", "Viteza medie și distanța parcursă", "cinematica/viteza-medie"],
      ["miscarea-rectilinie-uniforma", "Mișcarea rectilinie uniformă", "cinematica/miscarea-rectilinie-uniforma"],
      ["miscarea-uniform-variata", "Accelerația și mișcarea uniform variată", "cinematica/miscarea-uniform-variata"],
      ["miscarea-sub-actiunea-greutatii", "Căderea liberă și aruncarea verticală", "cinematica/caderea-libera"],
    ],
  },
  {
    id: "dinamica", title: "Dinamică", area: "Mecanică",
    color: "#7039bc", tint: "#f0e9ff", image: "/images/lessons/chapters/dinamica.webp",
    lessons: [
      ["notiunea-de-forta", "Forțe și rezultantă", "dinamica/forta"],
      ["legile-lui-newton", "Cele trei legi ale lui Newton", "dinamica/principiile-lui-newton"],
      ["forta-normala", "Greutatea, normala și tensiunea în fir", "dinamica/forta-gravitationala-si-greutatea"],
      ["forta-de-frecare", "Frecarea la alunecare", "dinamica/forta-de-frecare"],
      ["forta-elastica-si-resortul", "Resortul și legea lui Hooke", "dinamica/forta-elastica"],
      ["planul-inclinat", "Planul înclinat", "dinamica/corpuri-pe-planuri-inclinate"],
    ],
  },
  {
    id: "energie", title: "Energie și lucru mecanic", area: "Mecanică",
    color: "#a74908", tint: "#fff1d9", image: "/images/learning-path/dinamica/energia-si-teoreme-de-variatie.webp",
    lessons: [
      ["lucrul-mecanic", "Lucrul mecanic al unei forțe", "dinamica/lucrul-mecanic"],
      ["puterea-si-randamentul", "Puterea și randamentul", "dinamica/putere-si-randament"],
      ["energia-cinetica", "Variația energiei cinetice", "dinamica/energia-si-teoreme-de-variatie"],
      ["conservarea-energiei-mecanice", "Energia potențială și conservarea energiei", "cinematica/caderea-libera"],
      ["conservarea-impulsului", "Impulsul și ciocnirile", "dinamica/impuls-si-cantitate-de-miscare"],
    ],
  },
  {
    id: "termodinamica", title: "Termodinamică", area: "Gaze ideale",
    color: "#af3439", tint: "#ffe8e5", image: "/images/lessons/chapters/termodinamica.webp",
    lessons: [
      ["gazul-ideal", "De la molecule la moli și temperatură", "termodinamica/structura-moleculara-a-substantei"],
      ["ecuatia-de-stare-a-gazului-ideal", "Ecuația de stare a gazului ideal", "termodinamica/gazul-ideal-legile-gazelor"],
      ["lucrul-mecanic-si-energia-interna", "Lucrul mecanic și energia internă", "termodinamica/teoria-cinetica-a-gazelor"],
      ["primul-principiu-al-termodinamicii", "Principiul I și coeficienții calorici", "termodinamica/principiul-i-al-termodinamicii"],
      ["transformarea-izoterma", "Transformarea izotermă", "termodinamica/transformari-termodinamice"],
      ["transformarea-izocora", "Transformarea izocoră", "termodinamica/starea-termica-a-unui-corp"],
      ["transformarea-izobara", "Transformarea izobară", "termodinamica/gazul-ideal-legile-gazelor"],
      ["transformarea-adiabatica", "Transformarea adiabatică", "termodinamica/principiul-i-al-termodinamicii"],
    ],
  },
  {
    id: "motoare", title: "Motoare termice", area: "Termodinamică",
    color: "#176658", tint: "#dcf8ef", image: "/images/lessons/chapters/motoare.webp",
    lessons: [
      ["motoare-termice", "Cicluri, căldură și randament", "termodinamica/transformari-termodinamice"],
      ["otto-si-diesel", "Ciclurile Otto și Diesel", "termodinamica/traseu"],
      ["ciclul-carnot", "Principiul al II-lea și ciclul Carnot", "termodinamica/principiul-ii-al-termodinamicii"],
    ],
  },
  {
    id: "circuite", title: "Circuite electrice", area: "Curent continuu",
    color: "#165d96", tint: "#def5ff", image: "/images/lessons/chapters/circuite.webp",
    lessons: [
      ["curentul-electric", "Curent, tensiune și instrumente de măsură", "circuite-electrice/instrumente-de-masura"],
      ["legea-lui-ohm", "Legea lui Ohm și rezistivitatea", "circuite-electrice/legile-lui-ohm"],
      ["surse-electrice", "Generatorul și circuitul complet", "circuite-electrice/surse-electrice"],
      ["gruparea-rezistoarelor", "Rezistoare în serie și în paralel", "circuite-electrice/rezistoare-in-serie-si-paralel"],
      ["legile-lui-kirchhoff", "Cele două legi ale lui Kirchhoff", "circuite-electrice/legile-lui-kirchhoff"],
      ["gruparea-generatoarelor", "Gruparea generatoarelor", "circuite-electrice/gruparea-surselor"],
      ["energia-si-puterea-electrica", "Energia, puterea și randamentul", "circuite-electrice/puterea-si-energia-electrica"],
    ],
  },
  {
    id: "optica", title: "Optică geometrică", area: "Optică",
    color: "#863568", tint: "#ffebf5", image: "/images/lessons/chapters/optica.webp",
    lessons: [
      ["propagarea-luminii", "Raze de lumină și indice de refracție", "optica-geometrica/raze-de-lumina-si-fascicule"],
      ["reflexia-luminii", "Reflexia luminii", "optica-geometrica/legile-reflexiei"],
      ["refractia-luminii", "Refracția și reflexia totală", "optica-geometrica/legile-refractiei"],
      ["lentile-subtiri", "Imagini în lentile subțiri", "optica-geometrica/lentile-subtiri"],
      ["sisteme-de-lentile", "Sisteme de lentile", "optica-geometrica/sisteme-optice"],
    ],
  },
  {
    id: "unde", title: "Interferență și efect fotoelectric", area: "Optică",
    color: "#5140ba", tint: "#e9e9ff", image: "/images/lessons/chapters/unde.webp",
    lessons: [
      ["interferenta-luminii", "Unde coerente și interferență", "optica-geometrica/natura-luminii-in-optica"],
      ["dispozitivul-young", "Dispozitivul Young și interfranja", "optica-geometrica/raze-de-lumina-si-fascicule"],
      ["efectul-fotoelectric-extern", "Fotoni și efect fotoelectric extern", "optica-geometrica/natura-luminii-in-optica"],
    ],
  },
] as const

export type Chapter = typeof physicsChapters[number]
export type LessonInfo = Chapter["lessons"][number]
export type LessonId = LessonInfo[0]
export const textLessons: LessonInfo[] = physicsChapters.flatMap(c => [...c.lessons] as LessonInfo[])
export const textHref = (slug: string) => "/invata/cursuri/fizica/" + slug
export const chapterHref = (chapter: Chapter) => textHref("capitol-" + chapter.id)
export const artwork = (name: string) => "/images/learning-path/" + name + ".webp"
export const chapterFor = (slug: string) => physicsChapters.find(c => c.lessons.some(([id]) => id === slug))
