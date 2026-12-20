import { FREE_DAILY_LIMIT } from "@/lib/insight-limits"

export const PREMIUM_COMPARISON = [
  { label: "Lecții din trasee", free: "1 pe zi", premium: "Nelimitate" },
  { label: "Tutor AI Insight", free: `${FREE_DAILY_LIMIT} mesaje/zi`, premium: "Nelimitat" },
  { label: "Probleme de fizică", free: "Incluse", premium: "Incluse" },
  { label: "PlanckPass", free: "Parțial", premium: "Complet" },
] as const

export function PremiumComparison() {
  return (
    <div className="mt-3 w-full max-w-xl overflow-hidden rounded-[20px] border border-white bg-white/90 shadow-[0_4px_20px_rgba(70,40,120,0.06)]">
      <table className="w-full table-fixed text-center text-xs leading-tight sm:text-sm">
        <caption className="sr-only">Comparație între Free și Premium</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[40%] py-2.5 pl-3 text-left font-semibold text-gray-600 sm:pl-5">Ce primești</th>
            <th scope="col" className="w-[28%] py-2.5 font-bold text-gray-600">Free</th>
            <th scope="col" className="rounded-t-2xl bg-[#EBE8FF] py-2.5 font-extrabold text-[#523bc8]">PREMIUM</th>
          </tr>
        </thead>
        <tbody>
          {PREMIUM_COMPARISON.map(({ label, free, premium }) => (
            <tr key={label} className="border-t border-gray-100">
              <th scope="row" className="py-2 sm:py-1.5 pl-3 text-left font-medium text-gray-800 sm:pl-5">{label}</th>
              <td className="px-1 py-2 sm:py-1.5 text-gray-600">{free}</td>
              <td className="bg-[#f5f3ff] px-1 py-2 sm:py-1.5 font-semibold text-[#523bc8]">{premium}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
