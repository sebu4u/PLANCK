import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"

const failure = () => NextResponse.json({ error: "Nu am putut verifica darul. Încearcă din nou." }, { status: 500 })
const unauthorized = () => NextResponse.json({ error: "Autentifică-te din nou." }, { status: 401 })

export async function GET() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return unauthorized()
  const { data, error } = await getServiceRoleSupabase().from("christmas_gifts")
    .select("token, expires_at").eq("buyer_id", user.id).order("created_at", { ascending: false })
  if (error) return failure()
  return NextResponse.json({ gifts: data.map(row => row.expires_at ? null : row.token) },
    { headers: { "Cache-Control": "private, no-store" } })
}

const errors: Record<string, string> = {
  invalid: "Linkul este invalid. Cere-i prietenului tău linkul complet.",
  own: "Acesta este cadoul tău de oferit. Trimite-l unui prieten.",
  used: "Cadoul a fost deja revendicat.",
  profile: "Ai nevoie de un profil de elev pentru a activa darul.",
  paid: "Ai deja un plan activ. Poți folosi linkul când revii la planul gratuit.",
}

export async function POST(request: Request) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user) return unauthorized()
  const body = await request.json().catch(() => null)
  if (typeof body?.token !== "string" || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(body.token)) {
    return NextResponse.json({ error: errors.invalid }, { status: 400 })
  }
  const { data, error } = await getServiceRoleSupabase().rpc("claim_christmas_gift", {
    p_token: body.token, p_user: user.id,
  })
  if (error || !data) return failure()
  if (errors[data]) return NextResponse.json({ error: errors[data] }, { status: 409 })
  return NextResponse.json({ expires: data })
}
