import type Stripe from "stripe"

// Use invoice amounts in minor units. A checkout return and a zero-value
// trial invoice are never payments.
export function invoiceEvents(invoice: Stripe.Invoice, subscription: Stripe.Subscription, failed: boolean) {
  if (failed) return invoice.amount_due > 0 ? ["subscription_payment_failed"] : []
  if (invoice.amount_paid <= 0) return []
  const events = ["subscription_payment_received"]
  if (invoice.billing_reason === "subscription_create" ||
      (invoice.billing_reason === "subscription_cycle" && subscription.trial_end &&
       invoice.lines.data.some(line => line.period.start === subscription.trial_end))) {
    events.push("subscription_purchased")
  } else if (invoice.billing_reason === "subscription_cycle") {
    events.push("subscription_renewed")
  }
  return events
}

export function subscriptionPlacement(input: {
  dashboardTrial?: boolean
  dailyLessonTrial?: boolean
  onboardingTrial?: boolean
  childId?: string
  placement?: string
}) {
  if (input.childId) return "parent"
  if (input.dashboardTrial) return "dashboard"
  if (input.dailyLessonTrial) return "daily_limit"
  if (input.placement === "banner" || input.placement === "reservation") return input.placement
  return input.onboardingTrial ? "onboarding" : "pricing"
}
