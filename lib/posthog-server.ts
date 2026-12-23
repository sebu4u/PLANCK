import "server-only"
import { createHash } from "node:crypto"
import { PostHog } from "posthog-node"
import type Stripe from "stripe"
import { getSupabaseAdmin } from "@/lib/stripe-subscription"

const key = process.env.NEXT_PUBLIC_PLANCK_POSTHOG_KEY
const host = process.env.NEXT_PUBLIC_PLANCK_POSTHOG_HOST
let client: PostHog | undefined

export async function trackBilling(input: {
  stripeEvent: Stripe.Event
  userId: string | null
  metadata: Stripe.Metadata | null
  events: string[]
  invoice?: Stripe.Invoice
}) {
  const { stripeEvent, userId, metadata, events, invoice } = input
  if (!userId || !metadata || metadata.analytics_consent !== "yes" || !events.length ||
      !stripeEvent.livemode || !key || !host || process.env.NODE_ENV !== "production" ||
      (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")) return
  try {
    // The checkout opt-in alone is insufficient if the payer later opted out.
    const { data, error } = await getSupabaseAdmin().auth.admin.getUserById(userId)
    if (error || !data.user || data.user.user_metadata.analytics_revoked === true) return
    client ??= new PostHog(key, { host, flushAt: 20, flushInterval: 0, requestTimeout: 2500, fetchRetryCount: 0 })
    for (const event of events) {
      // Keep retries idempotent even if Stripe sends two events for the same paid invoice.
      const id = invoice && event !== "subscription_payment_failed" ? invoice.id : stripeEvent.id
      const hash = createHash("sha256").update(event + ":" + id).digest("hex")
      const uuid = [hash.slice(0,8), hash.slice(8,12), "4" + hash.slice(13,16), "a" + hash.slice(17,20), hash.slice(20,32)].join("-")
      client.capture({
        distinctId: userId, event, uuid, timestamp: new Date(stripeEvent.created * 1000),
        properties: {
          tracking_version: 2, plan: "premium", interval: metadata.interval,
          placement: metadata.analytics_placement, campaign: metadata.campaign,
          has_trial: metadata.premium_trial === "true",
          ...(invoice && {
            currency: invoice.currency, billing_reason: invoice.billing_reason,
            value_ron: invoice.currency === "ron" ? invoice.amount_paid / 100 : undefined,
          }),
        },
      })
    }
    await client.flush()
  } catch {
    console.warn("[PostHog] Billing tracking unavailable")
  }
}
