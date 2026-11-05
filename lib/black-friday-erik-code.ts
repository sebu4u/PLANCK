const BLACK_FRIDAY_ERIK_CODES = ["ERIK15", "ERIK35"] as const

export type BlackFridayErikCode = (typeof BLACK_FRIDAY_ERIK_CODES)[number]

export function blackFridayErikPromotionCodeId(code: BlackFridayErikCode): string {
  return `bfcode:${code}`
}

export function blackFridayErikCodeFromInput(value: string): BlackFridayErikCode | null {
  const normalized = value.trim().toUpperCase()
  return BLACK_FRIDAY_ERIK_CODES.find((code) => code === normalized) ?? null
}

export function blackFridayErikCodeFromPromotionId(value: string): BlackFridayErikCode | null {
  const normalized = value.trim().toUpperCase()
  return (
    BLACK_FRIDAY_ERIK_CODES.find(
      (code) => blackFridayErikPromotionCodeId(code).toUpperCase() === normalized,
    ) ?? null
  )
}
