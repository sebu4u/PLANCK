import "server-only"

import OpenAI from "openai"
import { z } from "zod"
import type { DiagnosticItem, DiagnosticPublicItem } from "@/lib/diagnostic/types"

const generatedItemSchema = z.object({
  answerType: z.enum(["grila", "value"]),
  statement: z.string().trim().min(8).max(700),
  options: z.array(z.string().trim().min(1).max(240)).length(4).nullish(),
  correctIndex: z.number().int().min(0).max(3).nullish(),
  correctValue: z.number().finite().nullish(),
  unit: z.string().trim().max(40).nullish(),
})

const generatedSchema = z.object({
  items: z.array(generatedItemSchema).length(4),
})

const OPTION_IDS = ["a", "b", "c", "d"] as const

function providerConfig() {
  const overrideKey = process.env.PERSONALIZED_COURSE_API_KEY?.trim()
  const deepseekKey = process.env.DEEPSEEK_API_KEY?.trim()
  const openaiKey = process.env.OPENAI_API_KEY?.trim()
  const apiKey = overrideKey || deepseekKey || openaiKey
  if (!apiKey) return null

  const isDeepseek = Boolean(deepseekKey && !overrideKey)
  const baseURL =
    process.env.PERSONALIZED_COURSE_BASE_URL?.trim() ||
    (isDeepseek ? "https://api.deepseek.com" : undefined)
  const model =
    process.env.PERSONALIZED_COURSE_OPENAI_MODEL?.trim() ||
    (isDeepseek ? "deepseek-v4-flash" : "gpt-4o-mini")

  return { apiKey, baseURL, model }
}

function extractJsonObject(text: string): string {
  let raw = text.trim()
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fenced) raw = fenced[1].trim()
  const firstBrace = raw.indexOf("{")
  if (firstBrace > 0) raw = raw.slice(firstBrace)
  const lastBrace = raw.lastIndexOf("}")
  if (lastBrace >= 0 && lastBrace < raw.length - 1) raw = raw.slice(0, lastBrace + 1)
  return raw.trim()
}

function parseModelJson(text: string): unknown {
  const cleaned = extractJsonObject(text)
  try {
    return JSON.parse(cleaned)
  } catch {
    const repaired = cleaned
      .replace(/,\s*([}\]])/g, "$1")
      .replace(/\\(?!["\\/bfnrtu])/g, "\\\\")
    return JSON.parse(repaired)
  }
}

/** DeepSeek V4 gândește implicit și poate ignora schema sau tăia JSON-ul. */
function thinkingExtra(isDeepseek: boolean): { thinking: { type: "disabled" } } | Record<string, never> {
  return isDeepseek ? { thinking: { type: "disabled" } } : {}
}

function coerceGeneratedPayload(value: unknown): unknown {
  if (!value || typeof value !== "object") return value
  const root = value as Record<string, unknown>
  if (!Array.isArray(root.items)) return value
  return {
    items: root.items.map((entry) => {
      if (!entry || typeof entry !== "object") return entry
      const row = { ...(entry as Record<string, unknown>) }
      if (typeof row.statement !== "string") {
        const alias = row.text ?? row.enunt ?? row.question ?? row.prompt ?? row.intrebare
        if (typeof alias === "string") row.statement = alias
      }
      if (typeof row.answerType === "string") row.answerType = row.answerType.trim().toLowerCase()
      if (typeof row.correctIndex === "string" && /^\d+$/.test(row.correctIndex.trim())) {
        row.correctIndex = Number(row.correctIndex.trim())
      }
      if (typeof row.correctValue === "string") {
        const numeric = Number(row.correctValue.replace(",", ".").trim())
        if (Number.isFinite(numeric)) row.correctValue = numeric
      }
      return row
    }),
  }
}

function toItems(raw: z.infer<typeof generatedSchema>): DiagnosticItem[] {
  return raw.items.map((item, index) => {
    if (item.answerType === "grila") {
      if (!item.options || item.correctIndex == null) {
        throw new Error("Grila fără opțiuni.")
      }
      return {
        id: `q${index + 1}`,
        answerType: "grila",
        statement: item.statement,
        options: item.options.map((label, optionIndex) => ({
          id: OPTION_IDS[optionIndex],
          label,
        })),
        correctOptionId: OPTION_IDS[item.correctIndex],
        catalogChapters: [],
        bacChapterIds: [],
      }
    }
    if (typeof item.correctValue !== "number") throw new Error("Item numeric fără valoare.")
    return {
      id: `q${index + 1}`,
      answerType: "value",
      statement: item.statement,
      correctValue: item.correctValue,
      unit: item.unit || undefined,
      catalogChapters: [],
      bacChapterIds: [],
    }
  })
}

export function checkIsPassed(correct: number, total: number): boolean {
  return total > 0 && correct * 2 >= total
}

export function parseStoredCheckItems(value: unknown): DiagnosticItem[] | null {
  if (!Array.isArray(value) || value.length !== 4) return null
  const items: DiagnosticItem[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null
    const row = entry as Record<string, unknown>
    if (typeof row.id !== "string" || typeof row.statement !== "string") return null
    if (row.answerType === "grila" && typeof row.correctOptionId === "string" && Array.isArray(row.options)) {
      const options = row.options.flatMap((option) => {
        if (!option || typeof option !== "object") return []
        const item = option as Record<string, unknown>
        if (typeof item.id !== "string" || typeof item.label !== "string") return []
        return [{ id: item.id, label: item.label }]
      })
      if (options.length !== 4) return null
      items.push({
        id: row.id,
        answerType: "grila",
        statement: row.statement,
        options,
        correctOptionId: row.correctOptionId,
        catalogChapters: [],
        bacChapterIds: [],
      })
      continue
    }
    if (row.answerType === "value" && typeof row.correctValue === "number") {
      items.push({
        id: row.id,
        answerType: "value",
        statement: row.statement,
        correctValue: row.correctValue,
        unit: typeof row.unit === "string" ? row.unit : undefined,
        catalogChapters: [],
        bacChapterIds: [],
      })
      continue
    }
    return null
  }
  return items
}

export function toPublicCheckItems(items: DiagnosticItem[]): DiagnosticPublicItem[] {
  return items.map((item) => ({
    id: item.id,
    answerType: item.answerType,
    statement: item.statement,
    options: item.options ?? null,
    unit: item.unit ?? null,
  }))
}

export async function generateChapterCheckItems(topic: {
  title: string
  lessonTitle: string | null
}): Promise<DiagnosticItem[]> {
  const config = providerConfig()
  if (!config) throw new Error("Missing API key")

  const client = new OpenAI({
    apiKey: config.apiKey,
    timeout: 45_000,
    ...(config.baseURL ? { baseURL: config.baseURL } : {}),
  })

  const lesson = topic.lessonTitle ? ` Lecția din platformă: ${topic.lessonTitle}.` : ""
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      {
        role: "system",
        content: [
          "Ești profesor de fizică la liceu, în România.",
          "Scrii un test scurt, original, în limba română.",
          "Formulele stau în LaTeX, între $ și $.",
          "Folosește g = 10 m/s^2.",
          "Nu copia enunțuri de bac.",
          "Răspunde doar cu JSON: {\"items\":[...]} cu exact 4 itemi.",
          "Fiecare item are câmpul \"statement\" pentru enunț. Nu folosi \"text\".",
          "Cel puțin 2 itemi au answerType \"grila\", cel puțin unul \"value\".",
          "La grilă: options are exact 4 texte, correctIndex este 0, 1, 2 sau 3.",
          "La value: correctValue este număr, unit este unitatea, fără options.",
          "O singură variantă e corectă. Numerele din enunț duc exact la correctValue.",
        ].join(" "),
      },
      {
        role: "user",
        content: `Capitol: ${topic.title}.${lesson} Întrebările acoperă doar capitolul ăsta.`,
      },
  ]

  const isDeepseek = Boolean(config.baseURL?.includes("deepseek"))
  let lastError: unknown
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const completion = await createCheckCompletion(client, config.model, messages, isDeepseek)
      const raw = completion.choices[0]?.message?.content
      if (!raw?.trim()) throw new Error("Empty AI response")
      const parsed = generatedSchema.parse(coerceGeneratedPayload(parseModelJson(raw)))
      const grilaCount = parsed.items.filter((item) => item.answerType === "grila").length
      const valueCount = parsed.items.filter((item) => item.answerType === "value").length
      if (grilaCount < 2 || valueCount < 1) throw new Error("Amestec de itemi invalid")
      return toItems(parsed)
    } catch (error) {
      lastError = error
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Nu am putut genera testul")
}

async function createCheckCompletion(
  client: OpenAI,
  model: string,
  messages: OpenAI.Chat.ChatCompletionMessageParam[],
  isDeepseek: boolean,
) {
  const params = {
    model,
    temperature: 0.4,
    max_tokens: 2500,
    messages,
    ...thinkingExtra(isDeepseek),
  }
  try {
    return await client.chat.completions.create({
      ...params,
      response_format: { type: "json_object" },
    })
  } catch {
    return client.chat.completions.create(params)
  }
}
