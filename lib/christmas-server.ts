import type Stripe from "stripe"
import { eligibleGift } from "./christmas"
import { getStripeMode } from "./stripe-config"
import { getServiceRoleSupabase } from "./supabaseServiceRole"

export async function issueChristmasGift(invoice: Stripe.Invoice, sub: Stripe.Subscription) {
  if (!eligibleGift(invoice, sub) || !sub.metadata.user_id || sub.livemode !== (getStripeMode() === "live")) return
  const { error } = await getServiceRoleSupabase().from("christmas_gifts").upsert({
    buyer_id: sub.metadata.user_id, subscription_id: sub.id, invoice_id: invoice.id,
  }, { onConflict: "subscription_id", ignoreDuplicates: true })
  if (error) throw error
}
