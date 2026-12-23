import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import ts from "typescript"
import { invoiceEvents, subscriptionPlacement } from "../lib/subscription-analytics.ts"
import { attributionAsProperties } from "../lib/attribution.ts"

test("Only a positive paid invoice is revenue. The first cycle after trial is a purchase.", () => {
  const sub = { trial_end: 100 }
  const invoice = { amount_paid: 1900, amount_due: 1900, billing_reason: "subscription_cycle", lines: { data: [{ period: { start: 100 } }] } }
  const paid = "subscription_payment_received"
  assert.deepEqual(invoiceEvents({ ...invoice, amount_paid: 0 }, sub, false), [])
  assert.deepEqual(invoiceEvents(invoice, sub, true), ["subscription_payment_failed"])
  assert.deepEqual(invoiceEvents(invoice, sub, false), [paid, "subscription_purchased"])
  assert.deepEqual(invoiceEvents(invoice, { trial_end: 99 }, false), [paid, "subscription_renewed"])
  assert.deepEqual(invoiceEvents({ ...invoice, billing_reason: "subscription_create" }, {}, false), [paid, "subscription_purchased"])
  assert.deepEqual(invoiceEvents({ ...invoice, billing_reason: "subscription_update" }, {}, false), [paid])
})

test("Offer attribution separates weekly offers and never accepts arbitrary placement strings", () => {
  assert.equal(subscriptionPlacement({ onboardingTrial: true }), "onboarding")
  assert.equal(subscriptionPlacement({ onboardingTrial: true, placement: "banner" }), "banner")
  assert.equal(subscriptionPlacement({ dailyLessonTrial: true }), "daily_limit")
  assert.equal(subscriptionPlacement({ dashboardTrial: true }), "dashboard")
  assert.equal(subscriptionPlacement({ placement: "private" }), "pricing")
})

test("Strip click IDs, query strings and emails from campaign attribution", () => {
  assert.deepEqual(attributionAsProperties({ referrer: "https://example.org/page?secret=true" }), { acquisition_source: "example.org" })
  assert.deepEqual(attributionAsProperties({ gclid: "private", utm_medium: "a@b.ro" }), { acquisition_source: "google" })
  assert.deepEqual(attributionAsProperties(null), { acquisition_source: "direct" })
})

test("Browser events wait for consent and initialization, then identify, reset and respect revocation", () => {
  const source = readFileSync(new URL("../lib/posthog-client.ts", import.meta.url), "utf8")
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } })
  let consent = false, optedOut = false, config
  const calls = []
  const sdk = {
    init: (_, options) => { config = options },
    has_opted_out_capturing: () => optedOut,
    opt_out_capturing: () => { optedOut = true },
    opt_in_capturing: () => { optedOut = false },
    get_property: () => undefined,
    register: () => {},
    identify: id => calls.push(id),
    reset: () => calls.push("reset"),
    capture: event => calls.push(event),
  }
  const modules = {
    "posthog-js": sdk,
    "@/lib/cookie-management": { CookieManager: { getInstance: () => ({ hasAnalyticsConsent: () => consent }) } },
    "@/lib/attribution": { attributionAsProperties, persistFirstTouchAttribution: () => null },
  }
  const client = {}
  const env = { NODE_ENV: "production", NEXT_PUBLIC_PLANCK_POSTHOG_KEY: "test", NEXT_PUBLIC_PLANCK_POSTHOG_HOST: "https://example.org" }
  new Function("require", "exports", "process", "window", "document", outputText)(name => modules[name], client, { env }, {}, {})
  client.capturePosthogEvent("skip")
  client.syncPosthogUser(null, "guest", "free")
  assert.equal(config, undefined)
  consent = true
  client.capturePosthogEvent("entry")
  client.syncPosthogUser(null, "guest", "free")
  client.syncPosthogUser("account", "elev", "free")
  client.syncPosthogUser("account", "elev", "premium")
  client.syncPosthogUser(null, "guest", "free")
  assert.deepEqual(calls, ["entry", "account", "reset"])
  const event = config.before_send({ properties: { token: "test", access_token: "private", email: "private", $current_url: "https://example.org/auth/callback?code=private" } })
  assert.deepEqual(config.before_send({ properties: { token: "private" } }).properties, {})
  assert.deepEqual(event.properties, { token: "test", $current_url: "https://example.org/auth/:private" })
  consent = false
  client.optOutPosthog()
  client.capturePosthogEvent("skip")
  assert.equal(config.before_send(event), null)
  consent = true
  client.syncPosthogUser(null, "guest", "free")
  assert.equal(optedOut, false)
  assert.equal(calls.length, 3)
})
