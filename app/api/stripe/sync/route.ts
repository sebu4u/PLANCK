import { issueChristmasGift } from "@/lib/christmas-server"
import { NextRequest, NextResponse } from "next/server"

import { createServerClientWithToken } from "@/lib/supabaseServer"
import { parseAccessToken } from "@/lib/subscription-plan-server"
import { getStripeClient } from "@/lib/stripe"
import { resolveStripeModeFromLivemode } from "@/lib/stripe-config"
import {
  applyStripeSubscription,
  isParentForChildPurchase,
  parseStripePurchaseMetadata,
  resolveCustomerId,
} from "@/lib/stripe-subscription"
import { redeemPrizeFromCheckoutSession } from "@/lib/prize-wheel/checkout"

export const runtime = "nodejs"

type SyncBody = {
  session_id?: string
}

export async function POST(req: NextRequest) {
  try {
    const accessToken = parseAccessToken(req)
    if (!accessToken) {
      return NextResponse.json({ error: "Necesită autentificare." }, { status: 401 })
    }

    const supabase = createServerClientWithToken(accessToken)
    const { data: userData, error: userErr } = await supabase.auth.getUser()
    if (userErr || !userData?.user) {
      return NextResponse.json({ error: "Sesiune invalidă." }, { status: 401 })
    }

    let body: SyncBody
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: "Payload invalid." }, { status: 400 })
    }

    if (!body?.session_id) {
      return NextResponse.json({ error: "Lipsește session_id." }, { status: 400 })
    }

    const stripe = getStripeClient()
    const session = await stripe.checkout.sessions.retrieve(body.session_id, {
      expand: ["subscription", "subscription.items.data.price"],
    })

    if (session.mode !== "subscription") {
      return NextResponse.json({ error: "Sesiunea nu este pentru abonament." }, { status: 400 })
    }

    const userId = userData.user.id
    const purchase = parseStripePurchaseMetadata(session.metadata)
    const sessionUserId =
      purchase.payerUserId || purchase.userId || session.client_reference_id || null
    if (sessionUserId && sessionUserId !== userId) {
      return NextResponse.json({ error: "Sesiune neautorizată." }, { status: 403 })
    }

    const subscription = session.subscription
    if (!subscription || typeof subscription === "string") {
      return NextResponse.json({ error: "Sesiunea nu are abonament." }, { status: 400 })
    }

    if (
      isParentForChildPurchase(session.metadata) &&
      !isParentForChildPurchase(subscription.metadata)
    ) {
      subscription.metadata = {
        ...subscription.metadata,
        ...session.metadata,
      }
    }

    const customerId = resolveCustomerId(session.customer)
    const stripeMode = resolveStripeModeFromLivemode(session.livemode)
    await applyStripeSubscription(subscription, customerId, userId, stripeMode)
    if (subscription.metadata.christmas === "2026" && session.invoice) {
      const invoice = typeof session.invoice === "string" ? await stripe.invoices.retrieve(session.invoice) : session.invoice
      await issueChristmasGift(invoice, subscription)
    }
    await redeemPrizeFromCheckoutSession(session)

    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error("[stripe/sync] Error:", error)
    const message = String(error?.message || "")
    if (message.toLowerCase().includes("missing supabase service role configuration")) {
      return NextResponse.json(
        { error: "Configurare server incompletă: lipsește SUPABASE_SERVICE_ROLE_KEY." },
        { status: 500 }
      )
    }

    return NextResponse.json({ error: "Eroare internă la sincronizarea abonamentului." }, { status: 500 })
  }
}
