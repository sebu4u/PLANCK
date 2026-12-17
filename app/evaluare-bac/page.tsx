import { BacLanding } from "./bac-landing"
import { isSubject } from "@/lib/bac-check"

export const metadata = {
  title: "Evaluare gratuită pentru BAC",
  description: "Testează-ți cunoștințele la fizică, matematică sau informatică și primește un plan de recapitulare.",
}

export default async function Page({ searchParams }: { searchParams: Promise<{ subject?: string; plan?: string }> }) {
  const { subject, plan } = await searchParams
  return <BacLanding subject={isSubject(subject) ? subject : undefined} review={plan === "1"} />
}
