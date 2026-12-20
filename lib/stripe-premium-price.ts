import type Stripe from "stripe"
import type { PremiumBillingInterval } from "./premium-billing"

/** Reuse the configured product and leave legacy subscribers on their existing Price. */
export async function resolvePremiumPrice(
  stripe: Stripe,
  configuredId: string,
  interval: PremiumBillingInterval,
  priceRon: number,
) {
  const configured = await stripe.prices.retrieve(configuredId)
  const product = typeof configured.product === "string" ? configured.product : configured.product.id
  const amount = priceRon * 100
  const matches = (price: Stripe.Price) =>
    price.active && price.currency === "ron" && price.unit_amount === amount &&
    price.recurring?.interval === interval && price.recurring.interval_count === 1 &&
    price.recurring.usage_type === "licensed" && !price.transform_quantity
  if (matches(configured)) return configured.id

  // Amount and interval are immutable. Use a stable key across concurrent checkouts.
  const key = `planck_premium_${product}_${interval}_ron_${amount}`
  const { data } = await stripe.prices.list({ product, lookup_keys: [key], limit: 1 })
  if (data.length) {
    if (!matches(data[0])) throw new Error("Prețul Stripe nu corespunde planului Premium.")
    return data[0].id
  }
  const created = await stripe.prices.create({
    product,
    currency: "ron",
    unit_amount: amount,
    recurring: { interval },
    lookup_key: key,
    tax_behavior: configured.tax_behavior ?? undefined,
    metadata: { plan: "premium", interval },
  }, { idempotencyKey: key })
  return created.id
}
