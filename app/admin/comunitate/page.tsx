import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { Navigation } from "@/components/navigation"
import { createClient } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"
import { formatWorkshopDateTime } from "@/lib/pregatire/dates"

const PAGE_SIZE = 50

export default async function CommunityAdminPage({ searchParams }: {
  searchParams: Promise<{ page?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login?redirect=/admin/comunitate")

  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("user_id", user.id).maybeSingle()
  const adminEmails = process.env.ADMIN_EMAILS?.split(",").map((email) => email.trim().toLowerCase()) ?? []
  const isAdmin = profile?.is_admin === true || user.app_metadata.role === "admin" ||
    Boolean(user.email && adminEmails.includes(user.email.toLowerCase()))
  if (!isAdmin) notFound()

  const { page: pageParam } = await searchParams
  const requestedPage = Number(pageParam ?? 1)
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 100_000 ? requestedPage : 1
  const start = (page - 1) * PAGE_SIZE
  const { data, error, count } = await getServiceRoleSupabase()
    .from("physics_tutoring_requests")
    .select("user_id, full_name, grade, phone, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("user_id")
    .range(start, start + PAGE_SIZE - 1)

  return (
    <>
      <Navigation />
      <main className="mx-auto max-w-5xl px-4 pb-12 pt-24">
        <Link href="/admin/pregatire" className="text-sm font-medium text-violet-700 hover:underline">Administrare pregătiri</Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900">Cereri de meditații la fizică</h1>
        {error ? (
          <p className="mt-4 text-sm text-red-700">Cererile nu au putut fi încărcate.</p>
        ) : data?.length ? (
          <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full text-left text-sm text-zinc-900">
              <thead className="bg-zinc-50 text-zinc-600">
                <tr>{["Nume", "Clasă", "Telefon", "Trimisă la"].map((heading) => <th key={heading} scope="col" className="p-3">{heading}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {data.map((request) => (
                  <tr key={request.user_id}>
                    <td className="p-3">{request.full_name}</td>
                    <td className="p-3">{request.grade}</td>
                    <td className="whitespace-nowrap p-3"><a href={`tel:${request.phone}`} className="text-violet-700 hover:underline">{request.phone}</a></td>
                    <td className="p-3">{formatWorkshopDateTime(request.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="mt-4 text-sm text-zinc-600">{page === 1 ? "Nu există cereri momentan." : "Nu există cereri pe această pagină."}</p>}
        {(page > 1 || (count ?? 0) > start + PAGE_SIZE) ? (
          <nav aria-label="Paginare cereri" className="mt-4 flex gap-4 text-sm text-violet-700">
            {page > 1 ? <Link href={`?page=${page - 1}`}>Pagina anterioară</Link> : null}
            {(count ?? 0) > start + PAGE_SIZE ? <Link href={`?page=${page + 1}`}>Pagina următoare</Link> : null}
          </nav>
        ) : null}
      </main>
    </>
  )
}
