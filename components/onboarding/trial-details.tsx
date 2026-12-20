import { Bell, CreditCard, LockKeyholeOpen } from "lucide-react"
import { PREMIUM_WEEKLY_RON, PREMIUM_TRIAL_DAYS } from "@/lib/premium-billing"
import s from "./study.module.css"

export function TrialDetails() {
  return <ol className={s.timeline}>
    <li><LockKeyholeOpen/><strong>Astăzi · 0 lei</strong><p>Adaugi cardul în Stripe și începi cele {PREMIUM_TRIAL_DAYS} zile gratuite.</p></li>
    <li><Bell/><strong>Înainte de fiecare plată</strong><p>Îți trimitem un e-mail cu data următoarei plăți. Poți anula oricând din „Gestionează planul”.</p></li>
    <li><CreditCard/><strong>După {PREMIUM_TRIAL_DAYS} zile · {PREMIUM_WEEKLY_RON} lei/săptămână</strong><p>Abonamentul se reînnoiește automat. Anulează înainte de finalul perioadei gratuite ca să nu plătești.</p></li>
  </ol>
}
