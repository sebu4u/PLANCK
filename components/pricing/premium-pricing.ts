import type { LucideIcon } from "lucide-react"
import { Ban, Route, Sparkles, Users } from "lucide-react"

export * from "@/lib/premium-billing"
import type { PremiumBillingInterval } from "@/lib/premium-billing"

export const PREMIUM_FEATURE_BULLETS = [
  "Toate traseele de învățare, la orice materie",
  "Generare de trasee unice, personalizate de Insight 2.5",
  "Tutorul AI Insight 2.5, fără limite",
  "2-3 workshop-uri incluse în fiecare săptămână",
  "Acces complet la PlanckPass",
  "Fizică, Matematică, Informatică, Biologie — tot ce ai nevoie pentru BAC",
] as const

/** Short marketing bullets (icon + 3-4 words) for the desktop left panel. */
export const PREMIUM_LEFT_BENEFITS: ReadonlyArray<{
  icon: LucideIcon
  label: string
}> = [
  { icon: Route, label: "Trasee complete de învățare" },
  { icon: Sparkles, label: "Insight 2.5 nelimitat" },
  { icon: Users, label: "Workshop-uri săptămânale" },
  { icon: Ban, label: "Fără reclame, fără limite" },
]

/** Condensed bullet list shown directly on the pricing card. */
export const PREMIUM_CARD_BULLETS = [
  "Toate traseele de învățare, la orice materie",
  "Tutorul AI Insight 2.5, fără limite",
  "2-3 workshop-uri incluse în fiecare săptămână",
  "Acces complet la PlanckPass",
] as const

export const PREMIUM_PRICING_FAQ = [
  {
    id: "cancel",
    question: "Pot anula oricând?",
    answer:
      "Da. Anulezi din cont, în aproximativ 30 de secunde. Păstrezi accesul Premium până la finalul perioadei deja plătite.",
  },
  {
    id: "free",
    question: "Ce primesc pe planul gratuit?",
    answer:
      "Poți rezolva probleme de fizică, parcurge o lecție pe zi și folosi Insight în limita zilnică. Ai acces și la recompensele gratuite din PlanckPass.",
  },
  {
    id: "change-interval",
    question: "Pot schimba perioada de plată mai târziu?",
    answer:
      "Da. Din portalul de abonament poți trece între săptămânal, lunar și anual. Schimbarea se aplică la următorul ciclu de facturare.",
  },
  {
    id: "plus-existing",
    question: "Ce se întâmplă dacă am deja Plus+?",
    answer:
      "Plus+ nu mai poate fi cumpărat, dar abonamentul tău rămâne activ. Îl poți gestiona sau trece la Premium din portalul de facturare.",
  },
  {
    id: "weekly",
    question: "Cum funcționează perioada săptămânală?",
    answer:
      "Ai 7 zile gratuite la primul trial, indiferent de perioada aleasă. Pe planul săptămânal, prima plată are loc după trial și se repetă la fiecare 7 zile până când anulezi.",
  },
] as const

export function getPremiumPeriodLabel(interval: PremiumBillingInterval): string {
  if (interval === "week") return "/săptămână"
  if (interval === "year") return "/an"
  return "/lună"
}

export function premiumDailyPrice(totalRon: number, days: number): string {
  return (totalRon / days).toFixed(2)
}
