import { test } from "node:test"
import assert from "node:assert/strict"
import { christmasOpen, eligibleGift } from "../lib/christmas.ts"
import QRCode from "../lib/vendor/QRCode/index.js"

const price = { id: "p", currency: "ron", unit_amount: 5900, recurring: { interval: "month", interval_count: 1 } }
const sub = {
  metadata: { christmas: "2026", christmas_price: "p", plan: "premium", interval: "month" },
  created: Date.parse("2026-12-24T11:00Z") / 1000, livemode: true, items: { data: [{ price }] },
}
const invoice = { status: "paid", currency: "ron", total: 5900, amount_paid: 5900, billing_reason: "subscription_create", livemode: true }

test("Campaign boundaries in Romania", () => {
  const start = Date.parse("2026-12-22T22:00Z"), end = Date.parse("2026-12-31T22:00Z")
  assert.deepEqual([start-1,start,end-1,end].map(christmasOpen), [false,true,true,false])
})
test("Only full monthly payments qualify", () => {
  assert.equal(eligibleGift(invoice, sub), true)
  for (const change of [{ status: "open" }, { amount_paid: 0 }, { amount_paid: 5800 }, { currency: "eur" }, { billing_reason: "subscription_cycle" }, { livemode: false }]) {
    assert.equal(eligibleGift({ ...invoice, ...change }, sub), false)
  }
  for (const interval of ["week", "year"]) {
    assert.equal(eligibleGift(invoice, { ...sub, items: { data: [{ price: { ...price, recurring: { interval, interval_count: 1 } } }] } }), false)
  }
  for (const change of [{ beneficiary_user_id: "child" }, { christmas: undefined }, { plan: "plus" }, { christmas_price: "other" }]) {
    assert.equal(eligibleGift(invoice, { ...sub, metadata: { ...sub.metadata, ...change } }), false)
  }
})
test("Trial only generates a gift on its first paid month", () => {
  const trial = { ...sub, trial_end: 100, metadata: { ...sub.metadata, premium_trial: "true" } }
  assert.equal(eligibleGift(invoice, trial), false)
  for (const start of [100,200]) {
    assert.equal(eligibleGift({ ...invoice, billing_reason: "subscription_cycle", lines: { data: [{ period: { start } }] } }, trial), start === 100)
  }
})
test("QR fits the share URL", () => {
  const qr = new QRCode(-1, 0)
  qr.addData("https://planck.academy/cadou#dar=" + crypto.randomUUID())
  qr.make()
  assert.equal(qr.getModuleCount(), 37)
})
