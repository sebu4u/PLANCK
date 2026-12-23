"use client"

import { trackFunnelEvent } from "@/lib/funnel-analytics"

import { useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ArrowLeft, ArrowRight, Atom, BookOpen, Check, GraduationCap, Landmark,
  Loader2, Rocket, Sparkles, Trophy,
} from "lucide-react"
import { GoogleSignInButton } from "@/components/google-sign-in-button"
import { PREMIUM_WEEKLY_RON } from "@/components/pricing/premium-pricing"
import { ONBOARDING_TRIAL_DAYS } from "@/lib/onboarding-trial-offer"
import {
  admissions, canContinue, classes, examLabel, exams, firstWeek, grade, readDraft, stepNames,
} from "@/lib/physics-onboarding"
import { GoogleIcon } from "./google-icon"
import { OnboardingEmailSignupForm } from "./onboarding-email-signup-form"
import { PlanckGuide } from "./planck-guide"
import { CurrentGrade, DailyTime, EmotionWheel, MoodFeedback, Reviews, TargetGrade, type QuestionProps } from "./study-controls"
import { draftKey, useStudentEnrollment } from "./use-student-enrollment"
import { TrialDetails } from "./trial-details"
import s from "./study.module.css"

const options = {
  bac: { label: "Bacalaureat", Icon: GraduationCap },
  clasa: { label: "Teste la clasă", Icon: BookOpen },
  admitere: { label: "Admitere la facultate", Icon: Landmark },
}

function Exam({ a, update }: QuestionProps) {
  return <div className={s.exam}>
    {exams.map(exam => {
      const { Icon, label } = options[exam]
      return <button key={exam} aria-pressed={a.exam === exam} onClick={() => {
        if (a.exam !== exam) update({ exam, school: null, admission: null })
      }}>
        <Icon size={24}/>{label}<i>{a.exam === exam && <Check size={14} strokeWidth={3}/>}</i>
      </button>
    })}
    {a.exam === "clasa" && <>
      <strong>În ce clasă ești?</strong>
      <div className={s.chips}>{classes.map(school =>
        <button key={school} aria-pressed={a.school === school} onClick={() => update({ school })}>a {school}-a</button>)}</div>
    </>}
    {a.exam === "admitere" && <>
      <strong>Unde vrei să dai admitere?</strong>
      <div className={s.chips}>{admissions.map(admission =>
        <button key={admission} aria-pressed={a.admission === admission} onClick={() => update({ admission })}>{admission}</button>)}</div>
    </>}
  </div>
}

function WeekHeader({ a, title }: Pick<QuestionProps, "a"> & { title: string }) {
  // Scale the rise to the chosen gap. Maintaining a grade gives a horizontal line.
  const gap = a.target - a.current
  const rise = 72 * gap / Math.max(2, gap)
  const start = 64 + rise / 2
  const end = 64 - rise / 2
  const curve = `M24 ${start} C175 ${start} 225 ${end} 376 ${end}`
  return <div className={s.weekHeader}>
    <h1 aria-live="polite">{title}</h1>
    <svg viewBox="0 0 400 142" role="img"
      aria-label={`Evoluție orientativă de la nota ${grade(a.current)} la obiectivul ${grade(a.target)}`}>
      <defs>
        <linearGradient id="weekArea" x2="0" y2="1">
          <stop stopColor="#9565f3" stopOpacity=".32"/>
          <stop offset="1" stopColor="#9565f3" stopOpacity="0"/>
        </linearGradient>
        <linearGradient id="weekLine" gradientUnits="userSpaceOnUse" x1="24" x2="376">
          <stop stopColor="#7443dc"/><stop offset="1" stopColor="#ac78ee"/>
        </linearGradient>
      </defs>
      <path d={curve + " V120 H24 Z"} fill="url(#weekArea)"/>
      <path d={`M24 ${start}V119 M200 64V119 M376 ${end}V119`} stroke="#b09ccf" strokeDasharray="3 4"/>
      <path className={s.curve} d={curve} pathLength="1" fill="none" stroke="url(#weekLine)" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="24" cy={start} r="5" stroke="#7544e7" strokeWidth="3" fill="white"/>
      <circle cx="200" cy="64" r="4" stroke="#9565f3" strokeWidth="3" fill="white"/>
      <circle cx="376" cy={end} r="13" fill="#ffbd47" opacity=".24"/>
      <circle cx="376" cy={end} r="7" stroke="white" strokeWidth="2" fill="#ffb02e"/>
      <text x="12" y={start - 13}>{a.current === 4 ? "≤ 4" : grade(a.current)}</text>
      <text x="388" y={end - 15} textAnchor="end">{grade(a.target)}</text>
      <g className={s.axis}>
        <text x="12" y="136">Azi</text>
        <text x="200" y="136" textAnchor="middle">Evoluție orientativă</text>
        <text x="388" y="136" textAnchor="end">Obiectiv</text>
      </g>
    </svg>
  </div>
}

function Week({ a }: Pick<QuestionProps, "a">) {
  const startingPoint = ["mă simt copleșit", "sunt stresat", "am emoții", "sunt liniștit", "am încredere"][a.mood]
  return <div className={s.week}>
    <h2>De la „{startingPoint}” la <span>„sunt gata”</span>, zi de zi</h2>
    <div className={s.summary}>
      <div>Azi<strong>{a.current === 4 ? "≤ 4" : grade(a.current)}</strong></div>
      <div>{a.exam === "clasa" ? "Obiectiv la clasă" : "Obiectiv la examen"}
        <strong>{grade(a.target)}</strong>
        <small>{examLabel(a)}</small>
      </div>
    </div>
    <h3>Planul tău pentru 7 zile <span>{a.minutes} min/zi</span></h3>
    <ol>{firstWeek(a).map((text, i) => <li key={i}><span>{i + 1}</span>{text}</li>)}</ol>
    {a.exam === "admitere" && <p className={s.caption}>Începem cu un test general pe materia de BAC.</p>}
  </div>
}

function TrialOffer() {
  return <div className={s.offer}>
    <div className={s.medal}><Trophy size={48} strokeWidth={2.2}/></div>
    <h2>{ONBOARDING_TRIAL_DAYS} zile de Premium</h2>
    <ul>
      <li><Check/>Acces la toate lecțiile și simulările</li>
      <li><Check/>Probleme cu rezolvări video</li>
      <li><Check/>Explicații pas cu pas cu Insight AI</li>
    </ul>
    <p>Adaugi un card și plătești <strong>0 lei azi</strong>. Apoi {PREMIUM_WEEKLY_RON} lei pe săptămână dacă nu anulezi.</p>
  </div>
}

function Signup({ enrollment, trial }: { enrollment: ReturnType<typeof useStudentEnrollment>; trial: boolean }) {
  const [email, setEmail] = useState(!trial)
  const signup = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (trial && email) signup.current?.scrollIntoView({ block: "nearest" })
  }, [email, trial])
  const { busy, googleStart, googleResult, emailSignup } = enrollment
  return <div ref={signup} className={s.signup}>
    <GoogleSignInButton disabled={!!busy} className={s.google} onStart={googleStart} onResult={googleResult}>
      {busy === "google" ? <Loader2 className="animate-spin"/> : <GoogleIcon/>}
      {trial ? "Începe cu Google" : "Continuă cu Google"}
    </GoogleSignInButton>
    {email ? <>
      <p className={s.caption}>sau cu e-mail</p>
      <OnboardingEmailSignupForm onSubmit={emailSignup} loading={busy === "email"} disabled={!!busy}
        inputClassName={s.input} submitClassName={s.cta} submitLabel={trial ? "Creează cont și mergi la Stripe" : "Creează cont gratuit"}/>
    </> : <button disabled={!!busy} className={s.secondary} onClick={() => setEmail(true)}>Folosește adresa de e-mail</button>}
  </div>
}

export function PhysicsOnboarding() {
  const router = useRouter()
  const params = useSearchParams()
  const [{ answers: a, step, freeSignup }, setDraft] = useState(() => {
    try { return readDraft(sessionStorage.getItem(draftKey)) } catch { return readDraft(null) }
  })
  const setFreeSignup = (value: boolean) => setDraft(prev => ({ ...prev, freeSignup: value }))
  const [prepared, setPrepared] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const [gift, setGift] = useState(false)
  useEffect(() => {
    setGift(Number(sessionStorage.getItem("giftReturn")) > Date.now())
  }, [])
  const enrollment = useStudentEnrollment(a, step, freeSignup, gift)
  const { user, ready, eligible, busy, error, finish } = enrollment
  const update: QuestionProps["update"] = patch => setDraft(prev => ({ ...prev, answers: { ...prev.answers, ...patch } }))
  const props = { a, update }
  const preparing = step === 9 && !prepared
  const showTrial = step >= 10 && !freeSignup && eligible
  const askAuth = !user && (step === 11 || freeSignup)
  const name = a.name.trim().split(/\s/)[0]
  const examPrompt = name.length <= 18 ? name + ", pentru ce te pregătești la fizică?" : "Pentru ce te pregătești la fizică?"

  useEffect(() => {
    const referral = params.get("ref")
    try { if (referral) localStorage.setItem("planck_referral_code", referral.toUpperCase()) } catch { /* Optional. */ }
  }, [params])

  useEffect(() => {
    try { sessionStorage.setItem(draftKey, JSON.stringify({ answers: a, step, freeSignup })) } catch { /* Optional. */ }
  }, [a, step, freeSignup])

  useEffect(() => {
    body.current?.scrollTo(0, 0)
    if (step !== 9) return
    const handle = window.setTimeout(() => setPrepared(true), 1300)
    return () => window.clearTimeout(handle)
  }, [step, freeSignup])

  useEffect(() => {
    if (ready && showTrial && step === 10) trackFunnelEvent("premium_offer_viewed", { placement: "onboarding" })
  }, [ready, showTrial, step])

  function navigate(next: number) {
    enrollment.clearError()
    if (next === 9 && step === 8) setPrepared(false)
    setDraft(prev => ({ ...prev, step: next }))
  }

  function back() {
    if (freeSignup) {
      enrollment.clearError()
      setFreeSignup(false)
    } else if (step === 1) router.push("/")
    else navigate(step - 1)
  }

  function continueFree() {
    if (showTrial) trackFunnelEvent("premium_offer_dismissed", { placement: "onboarding", step })
    enrollment.clearError()
    if (user) finish(false)
    else setFreeSignup(true)
  }

  function next() {
    if (busy || !canContinue(step, a) || preparing) return
    if (step >= 9 && !eligible) return continueFree()
    if (step === 10) trackFunnelEvent("premium_offer_details", { placement: "onboarding" })
    if (step === 11) return finish(true)
    navigate(step + 1)
  }

  const prompts = [
    "Salut! Cum te cheamă?",
    examPrompt,
    a.exam === "clasa" ? "Cât de mult te stresează testele la fizică?" : "Cât de stresat te simți când te gândești la examen?",
    "Hai să alegem un prim pas potrivit pentru tine.",
    "Uite ce spun elevii care învață cu PLANCK.",
    "Care e nota ta actuală la fizică?",
    "Cât timp poți studia în fiecare zi?",
    "Ce notă vrei să obții?",
    preparing ? "Îți pregătim planul de studiu…" : "Prima ta săptămână e gata!",
    "Vrei să încerci Premium gratuit 7 zile?",
    "Cum funcționează perioada gratuită?",
  ]
  const label = gift && step >= 9 ? "Continuă la cadou" : step === 9 && eligible ? "Vezi ce include Premium" :
    step >= 9 && !eligible ? "Continuă la testul inițial" :
    step === 10 ? "Încearcă gratuit 7 zile" : step === 11 ? "Începe 7 zile gratuit" : "Continuă"

  function content() {
    if (freeSignup) return <div className={s.free}>
      <h2>Cont gratuit</h2>
      <p className={s.caption}>{gift ? "După înregistrare revii la cadou. Nu ai nevoie de card pentru a-l primi." : "Îți salvăm planul și continuăm cu testul inițial. Nu ai nevoie de card."}</p>
      <Signup enrollment={enrollment} trial={false}/>
    </div>
    switch (step) {
      case 1: return <form className={s.name} onSubmit={e => { e.preventDefault(); next() }}>
        <label htmlFor="student-name">Prenumele tău</label>
        <input id="student-name" className={s.input} autoComplete="given-name" maxLength={60}
          placeholder="Scrie aici…" value={a.name} onChange={e => update({ name: e.target.value })}/>
        <p className={s.caption}>Îți pregătim un plan de studiu pentru fizică.</p>
        <div className={s.journey} aria-hidden="true">
          <BookOpen/><i/><Atom/><i/><Rocket/>
        </div>
      </form>
      case 2: return <Exam {...props}/>
      case 3: return <EmotionWheel {...props}/>
      case 4: return <MoodFeedback a={a}/>
      case 5: return <Reviews/>
      case 6: return <CurrentGrade {...props}/>
      case 7: return <DailyTime {...props}/>
      case 8: return <TargetGrade {...props}/>
      case 9: return preparing ? <div className={s.loading} role="status"><Atom size={70}/><h2>Organizăm cele 7 zile…</h2></div> : <Week a={a}/>
      case 10: return <TrialOffer/>
      case 11: return <div className={s.details}>
        <TrialDetails/>
        {!user && <>
          <p className={s.caption}>Conectează-te pentru a merge direct la Stripe.</p>
          <Signup enrollment={enrollment} trial/>
        </>}
      </div>
    }
  }

  if (!ready && !busy) return <main className={s.page}><Loader2 className="animate-spin"/></main>
  return <main className={s.page}>
    <div className={s.sky} aria-hidden="true"><Atom/><Sparkles/><i/><Sparkles/><Atom/></div>
    <section className={s.shell}>
      <header className={s.top}>
        <button aria-label="Pasul precedent" onClick={back} disabled={!!busy}><ArrowLeft size={21}/></button>
        <div role="progressbar" aria-label="Progres" aria-valuenow={step} aria-valuemax={stepNames.length} aria-valuemin={1}>
          <div style={{ width: (100 * step / stepNames.length) + "%" }}/>
        </div>
      </header>
      {step === 9 ? <WeekHeader a={a} title={prompts[step - 1]}/> : <div className={s.guide}>
        <PlanckGuide mood={step === 3 ? a.mood : step === 4 ? 3 : 4}/>
        <h1 aria-live="polite">{freeSignup ? "Salvează-ți planul de studiu." : prompts[step - 1]}</h1>
      </div>}
      <div className={s.card}>
        <div className={s.body} ref={body}>
          <div key={freeSignup ? "free" : step} className={s.inner}>{content()}</div>
        </div>
        <footer className={s.footer}>
          {error && <p role="alert">{error}</p>}
          {busy === "saving" || (user && busy) ? <p role="status"><Loader2 className="animate-spin"/>Pregătim contul…</p> :
            !askAuth && !preparing && <button className={s.cta} disabled={!!busy || !canContinue(step, a)} onClick={freeSignup ? continueFree : next}>
              {freeSignup ? "Continuă gratuit" : label}<ArrowRight size={19}/>
            </button>}
          {showTrial && <button className={s.secondary} disabled={!!busy} onClick={continueFree}>Continuă gratuit fără Premium</button>}
          {step === 1 && !user && <a className={s.secondary} href="/login">Ai deja cont? Conectează-te</a>}
        </footer>
      </div>
    </section>
  </main>
}
