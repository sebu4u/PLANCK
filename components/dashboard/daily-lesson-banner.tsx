"use client"

import Image from "next/image"
import { ArrowRight, Loader2 } from "lucide-react"
import { useDailyLessonCheckout } from "@/hooks/use-daily-lesson-checkout"
import styles from "./desktop-study.module.css"

export function DailyLessonBanner() {
  const { busy, error, usedTrial, checkout } = useDailyLessonCheckout()
  return (
    <button
      type="button"
      className={`${styles.header} ${styles.trialButton}`}
      disabled={busy}
      onClick={() => usedTrial ? window.location.assign("/pricing") : void checkout()}
    >
      <span>
        <strong>Ai folosit lecția gratuită de azi</strong>
        <span className={styles.trialAction}>
          {busy ? "Se deschide Stripe…" : usedTrial ? "Vezi Premium" : "Încearcă Premium gratuit 7 zile"}
          {busy ? <Loader2 className="animate-spin" size={14} /> : <ArrowRight size={14} />}
        </span>
        {error && <span className="block text-xs" role="alert">{error}</span>}
      </span>
      <Image src="/images/learning-path/optica-geometrica/traseu.webp"
        alt="" width={100} height={100} className={styles.trialArt} />
    </button>
  )
}
