import { DiagnosticCheckClient } from "@/components/diagnostic/diagnostic-check-client"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export default async function DiagnosticCheckPage({
  searchParams,
}: {
  searchParams: Promise<{ capitol?: string }>
}) {
  const { capitol } = await searchParams
  if (!capitol) redirect("/dashboard")
  return <DiagnosticCheckClient stepId={capitol} />
}
