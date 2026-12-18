import practice from "@/components/exerseaza/practice.module.css"
import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Sparkles } from "lucide-react"

export function DailyProblemCard({ title, detail, href }: { title?: ReactNode; detail?: string; href?: string }) {
  return (
    <section className={`${practice.daily} rounded-3xl px-4 pb-5 pt-4`}>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className={`${practice.badge} inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold`}>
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
        className={`${practice.action} mt-4 flex min-h-11 items-center justify-center gap-2 rounded-2xl font-bold transition-transform active:translate-y-1`}>
        Rezolvă problema <ArrowRight size={18} aria-hidden />
      </Link>
    </section>
  )
}
