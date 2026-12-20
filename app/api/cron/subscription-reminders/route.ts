import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import { getStripeClient } from "@/lib/stripe"
import { getStripeMode } from "@/lib/stripe-config"
import { renewalReminder, renewalWindow } from "@/lib/subscription-reminders"
import { logger } from "@/lib/logger"

export const runtime = "nodejs"
export const maxDuration = 300

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (getStripeMode() !== "live") return NextResponse.json({ skipped: "test" })
  const from = process.env.AUTH_EMAIL_FROM || process.env.WORKSHOP_EMAIL_FROM
  const siteUrl = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL
  if (!process.env.RESEND_API_KEY || !from || !siteUrl) {
    return NextResponse.json({ error: "Configurare incompletă pentru notificări." }, { status: 500 })
  }

  const window = renewalWindow(new Date())
  const resend = new Resend(process.env.RESEND_API_KEY)
  let sent = 0
  let failed = 0
  try {
    const subscriptions = getStripeClient().subscriptions.list({
      current_period_end: window, limit: 100, expand: ["data.customer"],
    })
    for await (const sub of subscriptions) {
      try {
        const reminder = renewalReminder(sub, window, siteUrl)
        if (!reminder) continue
        const options = { idempotencyKey: `renewal/${sub.id}/${window.gte}` }
        for (let attempt = 0; ; attempt++) {
          const { error } = await resend.emails.send({ from, ...reminder }, options)
          if (!error) break
          const transient = !error.statusCode || error.statusCode === 429 || error.statusCode >= 500
          if (!transient || attempt >= 2) throw new Error(error.name)
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)))
        }
        sent++
      } catch (error) {
        logger.error("[renewal] Failed to notify", sub.id, error)
        failed++
      }
    }
  } catch (error) {
    logger.error("[renewal] Could not load subscriptions", error)
    failed++
  }
  return NextResponse.json({ sent, failed }, { status: failed ? 500 : 200 })
}
