import type Stripe from "stripe"

export function christmasOpen(now = Date.now()) {
  return now >= Date.parse("2026-12-23T00:00:00+02:00") && now < Date.parse("2027-01-01T00:00:00+02:00")
}

export function giftRedemptionUrl(origin: string, token: string) {
  return `${origin}/cadou#dar=${encodeURIComponent(token)}`
}

export function eligibleGift(invoice: Stripe.Invoice, sub: Stripe.Subscription) {
  const { metadata, items } = sub
  const price = items.data[0]?.price
  const firstBill = metadata.premium_trial === "true"
    ? invoice.billing_reason === "subscription_cycle" && !!sub.trial_end && invoice.lines.data.some(line => line.period.start === sub.trial_end)
    : invoice.billing_reason === "subscription_create"
  return metadata.christmas === "2026" && christmasOpen(sub.created * 1000) &&
    metadata.plan === "premium" && metadata.interval === "month" && !metadata.beneficiary_user_id &&
    firstBill && invoice.status === "paid" && invoice.currency === "ron" && invoice.amount_paid === 5900 &&
    invoice.total === 5900 && invoice.livemode === sub.livemode && items.data.length === 1 &&
    price?.id === metadata.christmas_price && price?.unit_amount === 5900 && price.currency === "ron" &&
    price.recurring?.interval === "month" && price.recurring.interval_count === 1
}
