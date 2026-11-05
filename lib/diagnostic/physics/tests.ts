import type { DiagnosticPublicItem, DiagnosticTest, DiagnosticTestKey } from "@/lib/diagnostic/types"
import { bacChapterById, catalogChaptersForYear } from "@/lib/diagnostic/physics/syllabus"
import { BAC_ITEMS, CLASS_10_ITEMS, CLASS_11_ITEMS, CLASS_12_ITEMS, CLASS_9_ITEMS } from "@/lib/diagnostic/physics/items"
import { scoreDiagnostic } from "@/lib/diagnostic/score"

export const PHYSICS_DIAGNOSTIC_TESTS: Record<DiagnosticTestKey, DiagnosticTest> = {
  "fizica-clasa-9": {
    key: "fizica-clasa-9",
    title: "Test de început · Fizică, clasa a 9-a",
    description: "Mecanică și optică geometrică, așa cum sunt în catalogul de clasa a 9-a.",
    mode: "catalog",
    classYear: 9,
    items: CLASS_9_ITEMS,
  },
  "fizica-clasa-10": {
    key: "fizica-clasa-10",
    title: "Test de început · Fizică, clasa a 10-a",
    description: "Termodinamică, curent continuu și noțiuni de electrostatică și magnetism.",
    mode: "catalog",
    classYear: 10,
    items: CLASS_10_ITEMS,
  },
  "fizica-clasa-11": {
    key: "fizica-clasa-11",
    title: "Test de început · Fizică, clasa a 11-a",
    description: "Oscilații, unde, curent alternativ și optică ondulatorie.",
    mode: "catalog",
    classYear: 11,
    items: CLASS_11_ITEMS,
  },
  "fizica-clasa-12": {
    key: "fizica-clasa-12",
    title: "Test de început · Fizică, clasa a 12-a",
    description: "Fizică atomică, nucleară și particule elementare.",
    mode: "catalog",
    classYear: 12,
    items: CLASS_12_ITEMS,
  },
  "fizica-bac": {
    key: "fizica-bac",
    title: "Test de început · Fizică, bac",
    description: "Cele patru module din programa de bac 2027, profil real: mecanică, termodinamică, curent continuu și optică.",
    mode: "bac",
    classYear: null,
    items: BAC_ITEMS,
  },
}

export function getPhysicsDiagnosticTest(key: DiagnosticTestKey): DiagnosticTest {
  return PHYSICS_DIAGNOSTIC_TESTS[key]
}

export function assertPhysicsDiagnosticContent(): void {
  for (const test of Object.values(PHYSICS_DIAGNOSTIC_TESTS)) {
    const expectedCount = test.key === "fizica-bac" ? 16 : 12
    if (test.items.length !== expectedCount) {
      throw new Error(`${test.key} has ${test.items.length} items, expected ${expectedCount}`)
    }

    const allowedCatalog =
      test.mode === "catalog" && test.classYear
        ? new Set(catalogChaptersForYear(test.classYear).map((chapter) => chapter.title))
        : null
    const ids = new Set<string>()

    for (const item of test.items) {
      if (ids.has(item.id)) throw new Error(`Duplicate item ${item.id}`)
      ids.add(item.id)
      if (item.catalogChapters.length + item.bacChapterIds.length < 1) {
        throw new Error(`${item.id} has no chapter tags`)
      }
      for (const bacId of item.bacChapterIds) {
        if (!bacChapterById(bacId)) throw new Error(`${item.id} unknown bac chapter ${bacId}`)
      }
      if (allowedCatalog) {
        for (const title of item.catalogChapters) {
          if (!allowedCatalog.has(title)) throw new Error(`${item.id} catalog chapter outside year: ${title}`)
        }
      }
      if (item.answerType === "grila") {
        if (item.options?.length !== 4) throw new Error(`${item.id} needs 4 options`)
        if (!item.options.some((option) => option.id === item.correctOptionId)) {
          throw new Error(`${item.id} correct option missing`)
        }
      } else if (typeof item.correctValue !== "number" || !Number.isFinite(item.correctValue)) {
        throw new Error(`${item.id} needs a numeric answer`)
      }
    }

    const perfect = scoreDiagnostic(
      test,
      Object.fromEntries(
        test.items.map((item) => [
          item.id,
          item.answerType === "grila"
            ? { type: "grila" as const, optionId: item.correctOptionId ?? "" }
            : { type: "value" as const, value: item.correctValue ?? 0 },
        ]),
      ),
    )
    if (perfect.grade !== 10 || perfect.correct !== test.items.length || perfect.weakChapters.length !== 0) {
      throw new Error(`${test.key} perfect score failed`)
    }

    const empty = scoreDiagnostic(test, {})
    if (empty.grade !== 4 || empty.correct !== 0) {
      throw new Error(`${test.key} empty score failed: ${empty.grade}`)
    }
  }
}

export function toPublicDiagnosticItems(test: DiagnosticTest): DiagnosticPublicItem[] {
  return test.items.map((item) => ({
    id: item.id,
    answerType: item.answerType,
    statement: item.statement,
    options: item.answerType === "grila" ? (item.options ?? []) : null,
    unit: item.unit ?? null,
  }))
}
