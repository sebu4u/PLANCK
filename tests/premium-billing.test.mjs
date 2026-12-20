import assert from "node:assert/strict"
import { test } from "node:test"
import {
  getPremiumPriceRon, PREMIUM_TRIAL_DAYS, PREMIUM_MONTHLY_SAVINGS_RON,
  PREMIUM_MONTHLY_VS_WEEKLY_SAVE_PERCENT, PREMIUM_YEARLY_SAVE_PERCENT,
} from "../lib/premium-billing.ts"
import { resolvePremiumPrice } from "../lib/stripe-premium-price.ts"
import { renewalReminder, renewalWindow } from "../lib/subscription-reminders.ts"

const catalog = { week: 19, month: 59, year: 499 }

test("Savings compare 52 weeks to 12 months and 12 months to one year", () => {
  assert.equal(PREMIUM_MONTHLY_SAVINGS_RON, 280)
  assert.equal(PREMIUM_MONTHLY_VS_WEEKLY_SAVE_PERCENT, 28)
  assert.equal(PREMIUM_YEARLY_SAVE_PERCENT, 30)
  assert.equal(PREMIUM_TRIAL_DAYS, 7)
})

for (const [interval, ron] of Object.entries(catalog)) {
  test(`Stripe ${interval} reuses the configured price or provisions the correct recurring amount once`, async () => {
    const configured = {
      id: "original", active: true, product: "premium", currency: "ron", unit_amount: ron * 100,
      recurring: { interval, interval_count: 1, usage_type: "licensed" },
    }
    const data = []
    const stripe = { prices: {
      retrieve: async () => configured,
      list: async () => ({ data }),
      create: async (params, options) => {
        assert.equal(params.product, configured.product)
        assert.equal(params.currency, "ron")
        assert.equal(params.unit_amount, ron * 100)
        assert.deepEqual(params.recurring, { interval })
        assert.equal(params.lookup_key, options.idempotencyKey)
        const price = { ...configured, id: "replacement", unit_amount: params.unit_amount }
        data.push(price)
        return price
      },
    } }
    const resolve = () => resolvePremiumPrice(stripe, configured.id, interval, getPremiumPriceRon(interval))
    assert.equal(await resolve(), "original")
    configured.unit_amount += 100
    assert.equal(await resolve(), "replacement")
    assert.equal(await resolve(), "replacement")
    assert.equal(data.length, 1)
    data[0].currency = "eur"
    await assert.rejects(resolve, /nu corespunde/)
  })
}

test("Trial reminders include regular pricing and skip canceled plans", () => {
  const window = renewalWindow(new Date("2026-12-21T08:00Z"))
  const trial = { metadata: { premium_trial: "true" }, status: "trialing", livemode: true,
    collection_method: "charge_automatically", trial_end: window.gte, customer: { email: "test@example.invalid" } }
  assert.match(renewalReminder(trial, window, "https://example.org").subject, /gratuită/)
  assert.equal(renewalReminder({ ...trial, cancel_at_period_end: true }, window, "https://example.org"), null)
})
