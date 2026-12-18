import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Sparkles } from "lucide-react"

export function DailyProblemCard({ title, detail, href }: { title?: ReactNode; detail?: string; href?: string }) {
  return (
    <section className="rounded-3xl bg-gradient-to-br from-[#075fa9] to-[#06468c] px-4 pb-5 pt-4 text-white">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="inline-flex items-center gap-1.5 rounded-lg bg-[#fff1c4] px-2.5 py-1 text-xs font-bold text-[#954400]">
            <Sparkles size={14} aria-hidden /> Problema zilei
          </h2>
          <p className="mt-2 line-clamp-2 break-words text-xl font-bold leading-tight">
            {title ?? <span className="block h-6 rounded bg-white/30" />}
          </p>
          <p className="mt-1 truncate text-sm text-blue-100">
            {detail ?? <span className="block h-4 w-1/2 rounded bg-white/30" />}
          </p>
        </div>
        <Image src="/images/learning-path/magnetism-si-fenomene-magnetice/traseu.webp"
          width={108} height={108} alt="" className="w-[30%] max-w-28 shrink-0 drop-shadow-lg" />
      </div>
      <Link href={href ?? "/probleme"} prefetch={href ? undefined : false}
        className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[#e1f1ff] font-bold text-[#064c90] shadow-[0_4px_0_#85caff] transition-transform active:translate-y-1 active:shadow-none">
        Rezolvă problema <ArrowRight size={18} aria-hidden />
      </Link>
    </section>
  )
}
