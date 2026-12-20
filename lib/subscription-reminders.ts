import type Stripe from "stripe"

// Anchor consecutive daily runs at 08:00 UTC even if the scheduler fires a few minutes late.
export function renewalWindow(now: Date) {
  const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 8) / 1000
  return { gte: day + 86400, lt: day + 2 * 86400 }
}

export function renewalReminder(sub: Stripe.Subscription, window: ReturnType<typeof renewalWindow>, siteUrl: string) {
  if ((sub.metadata.campaign !== "onboarding_trial" && sub.metadata.premium_trial !== "true") || !sub.livemode ||
      (sub.status !== "trialing" && sub.status !== "active") ||
      sub.collection_method !== "charge_automatically" || sub.pause_collection || sub.cancel_at_period_end) return null

  const end = sub.status === "trialing" ? sub.trial_end : sub.items.data[0]?.current_period_end
  if (!end || end < window.gte || end >= window.lt || (sub.cancel_at && sub.cancel_at <= end)) return null
  const customer = sub.customer
  if (typeof customer === "string" || customer.deleted || !customer.email) {
    throw new Error("Missing billing email")
  }

  const when = new Date(end * 1000).toLocaleString("ro-RO", {
    timeZone: "Europe/Bucharest", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  })
  const trial = sub.status === "trialing"
  const subject = trial ? "Perioada gratuită PLANCK se apropie de final" : "Urmează o plată pentru PLANCK Premium"
  const intro = trial ? "Perioada gratuită se încheie" : "Abonamentul tău se reînnoiește"
  return {
    to: customer.email, subject,
    text: `${intro} pe ${when} (ora României). După această dată, Stripe va încasa automat plata pentru PLANCK Premium.\n\nPentru a evita plata, anulează abonamentul înainte de termen. Intră în cont și alege „Gestionează planul” la ${siteUrl.replace(/\/$/, "")}/pricing.\n\nEchipa PLANCK`,
  }
}
