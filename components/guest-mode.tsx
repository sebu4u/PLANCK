"use client"

import { selectDemo } from "@/lib/guest-demo"
import { GoogleSignInButton } from "@/components/google-sign-in-button"
import * as Dialog from "@radix-ui/react-dialog"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { chapterFor, chapterHref } from "@/lib/physics-text/catalog"
import { ArrowLeft, BookOpen, Dumbbell, House, ClipboardCheck, CircleUserRound, X } from "lucide-react"
import { useAuth } from "./auth-provider"
import { supabase } from "@/lib/supabaseClient"
import { signUpWithEmailPassword } from "@/lib/onboarding-email-signup"
import { capturePosthogEvent as track } from "@/lib/posthog-client"
import { activity, guestAnswers, guestChange, guestRoute, migrateGuest, promptGuest, quickAuth, setQuickAuth, type Reason } from "@/lib/guest-mode"

const links = [
  ["/", "Acasă", House], ["/invata", "Învață", BookOpen],
  ["/exerseaza", "Exersează", Dumbbell], ["/teste", "Teste", ClipboardCheck],
] as const
const primary = "rounded-2xl bg-[#6239d7] px-4 py-3 font-bold text-white hover:bg-[#5026ba] active:scale-[.98]"
const benefits = {
  account: "Continuă de pe orice dispozitiv",
  lesson: "Păstrează rezultatul lecției",
  path: "Continuă traseul în contul tău",
  problem: "Păstrează problemele rezolvate",
  quiz: "Păstrează grilele rezolvate",
  video: "Rezolvările video sunt incluse în Premium",
  cards: "Creează-ți colecția de flashcarduri",
  test: "Păstrează rezultatul testului",
}
function section(path: string) {
  if (/^\/(teste|simulari-bac)/.test(path)) return "/teste"
  return /^\/(exerseaza|probleme|grile)/.test(path) ? "/exerseaza" : "/invata"
}

export function GuestHeader({ path }: { path: string }) {
  const slug = path.match(/^\/invata\/cursuri\/fizica\/([^/]+)\/?$/)?.[1]
  const chapter = slug && chapterFor(slug)
  const back = (path === "/probleme" || path === "/simulari-bac") ? section(path) : chapter ? chapterHref(chapter) : slug ? "/invata?tab=lectii" : null
  return <header data-tab-header="" className="fixed inset-x-0 top-0 z-[300] flex h-16 items-center gap-2 bg-white px-4 text-sm text-zinc-900 burger:gap-6 burger:px-8 burger:shadow-sm">
    {back && <Link href={back} aria-label="Înapoi" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full active:bg-zinc-100 burger:hidden">
      <ArrowLeft size={22} />
    </Link>}
    <Link href="/" className="title-font mr-auto flex items-center gap-1 text-lg font-black burger:mr-3 burger:text-2xl"><img src="/streak-icon.png" alt="" className="size-8" />PLANCK</Link>
    <nav className="mr-auto hidden gap-6 font-semibold burger:flex">{links.slice(1).map(([href, label]) =>
      <Link key={href} href={href} className={section(path) === href ? "text-violet-700" : "hover:text-violet-700"}>{label}</Link>)}</nav>
    <button className="hidden font-semibold sm:block" onClick={() => promptGuest("account", true)}>Conectează-te</button>
    <button className={primary} onClick={() => promptGuest("account")}>Creează cont</button>
  </header>
}

export function guestTabs(path: string) {
  return guestRoute(path) && !/^\/(invata\/[^/]+\/[^/]+|probleme\/|grile(?:\/|$)|simulari-bac(?:\/|$)|teste\/[^/]+\/)/.test(path)
}
export function GuestTabs({ path }: { path: string }) {
  return <nav aria-label="Navigare principală" className="fixed inset-x-0 bottom-0 z-[320] grid grid-cols-5 border-t bg-white pb-[env(safe-area-inset-bottom)] text-[11px] font-semibold text-zinc-600 burger:hidden">
    {links.map(([href, label, Icon]) => <Link key={href} href={href} aria-current={section(path) === href ? "page" : undefined}
      className="flex h-16 flex-col items-center justify-center gap-1 aria-[current=page]:text-violet-700"><Icon size={22} />{label}</Link>)}
    <button className="flex flex-col items-center justify-center gap-1" onClick={() => promptGuest("account")}><CircleUserRound size={22} />Cont</button>
  </nav>
}

export function GuestSave({ reason, children }: { reason: Reason; children: React.ReactNode }) {
  const { user } = useAuth()
  if (user) return null
  return <button type="button" className="my-2 block rounded-xl bg-violet-100 px-4 py-3 text-sm font-bold text-violet-800 hover:bg-violet-200" onClick={() => promptGuest(reason)}>{children}</button>
}

export function GuestCard() {
  const { user } = useAuth()
  const [snapshot, set] = useState<ReturnType<typeof activity> & { answers: number }>()
  useEffect(() => {
    if (user) return
    const update = () => set({ ...activity(), answers: guestAnswers().length })
    update()
    const events = [guestChange, "storage", "planck:text-answers"]
    events.forEach(e => window.addEventListener(e, update))
    return () => events.forEach(e => window.removeEventListener(e, update))
  }, [user])
  if (user || !snapshot || snapshot.owner) return null
  const { problems, questions, items, answers, test, last } = snapshot
  const stats = [answers && "Răspunsuri în lecții: " + answers, problems.length && "Probleme: " + problems.length,
    questions.length && "Grile: " + questions.length, items.length && "Itemi parcurși: " + items.length,
    test && "Ultimul test: " + test.score + "/" + test.total].filter(Boolean)
  if (!stats.length) return null
  return <aside className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-violet-100 bg-violet-50 px-5 py-3 text-sm text-violet-950">
    <div><strong>{stats.join(" · ")}</strong><p>Progresul este salvat pe acest dispozitiv.</p>
      {last && guestRoute(last.split(/[?#]/)[0]) && !last.includes("\\") && <Link className="font-bold underline" href={last} prefetch={false} onClick={() => { if (items.length) selectDemo() }}>Reia activitatea</Link>}</div>
    <GuestSave reason="account">Salvează în cont</GuestSave>
  </aside>
}

export function GuestAuthSheet() {
  const path = usePathname() || ""
  const { user, loginWithGitHub, profileSyncedUserId, needsOnboarding, refreshProfile, isTeacher, isParent } = useAuth()
  const [reason, show] = useState<Reason>()
  const [login, change] = useState(false)
  const [error, warn] = useState("")
  const [busy, wait] = useState(false)
  const [retry, again] = useState(0)
  const running = useRef(false)
  const authMethod = useRef<"email" | "google" | "github" | null>(null)
  useEffect(() => {
    if (user || !guestRoute(path)) return
    function open(event: Event) {
      const detail = (event as CustomEvent).detail
      again(0)
      show(detail.reason)
      change(detail.login)
      warn("")
      track("guest_auth_prompt_viewed", { reason: detail.reason })
    }
    const loginPrompt = () => promptGuest("account", true)
    window.addEventListener("openLoginModal", loginPrompt)
    window.addEventListener("planck:guest-auth", open)
    const oauthError = () => {
      if (!quickAuth) return
      setQuickAuth(false)
      wait(false)
      warn("Conectarea a eșuat. Încearcă din nou.")
    }
    window.addEventListener("planck:oauth-error", oauthError)
    return () => {
      window.removeEventListener("openLoginModal", loginPrompt)
      window.removeEventListener("planck:guest-auth", open)
      window.removeEventListener("planck:oauth-error", oauthError)
    }
  }, [path, user])

  useEffect(() => {
    if (!user || profileSyncedUserId !== user.id || running.current || (!quickAuth && activity().owner !== user.id)) return
    running.current = true
    const created = Date.parse(user.created_at)
    const signedIn = Date.parse(user.last_sign_in_at ?? "")
    const signup = quickAuth && (authMethod.current === "email" ? !login : Math.abs(signedIn - created) < 5000)
    async function finish(id: string) {
      if (quickAuth && signup && needsOnboarding && !isParent && !isTeacher) {
        const { error } = await supabase.from("profiles").update({
          onboarding_completed_at: new Date().toISOString(), preferred_materie: "fizica",
        }).eq("user_id", id).is("onboarding_completed_at", null).select("user_id").single()
        if (error) throw error
        await refreshProfile()
      }
      if (quickAuth && !retry) track(signup ? "guest_signup_completed" : "guest_login_completed", { reason })
      await migrateGuest(id)
      if (quickAuth) track("guest_activity_resumed", { section: section(path), reason })
      setQuickAuth(false)
      show(undefined)
      warn("")
      wait(false)
    }
    void finish(user.id).catch(() => {
      warn("Sincronizarea nu a reușit. Progresul rămâne pe dispozitiv.")
      wait(false)
    }).finally(() => { running.current = false })
  }, [user?.id, profileSyncedUserId, retry])

  function start(method: "google" | "github" | "email") {
    warn("")
    wait(true)
    authMethod.current = method
    setQuickAuth(true)
    track("guest_auth_prompt_clicked", { reason, method, mode: login ? "login" : "signup" })
  }
  async function submit(method: "github" | "email", form?: FormData) {
    start(method)
    try {
      if (method === "email") {
        const email = String(form?.get("email")).trim()
        const password = String(form?.get("password"))
        if (login) {
          const { error } = await supabase.auth.signInWithPassword({ email, password })
          if (error) throw Error("Verifică adresa și parola.")
        } else {
          const result = await signUpWithEmailPassword(email, password)
          if (!result.ok) throw Error(result.message)
        }
      } else {
        const { error } = await loginWithGitHub()
        if (error) throw error
        wait(false)
      }
    } catch (e) {
      setQuickAuth(false)
      warn(e instanceof Error ? e.message : "Încearcă din nou.")
      wait(false)
    }
  }

  if (user && error && (quickAuth || activity().owner === user.id)) return <div role="alert" className="fixed inset-x-4 bottom-24 z-[2000] mx-auto max-w-md rounded-xl bg-white p-4 shadow-xl">{error}
    <button className={primary} onClick={() => { warn(""); again(n => n + 1) }}>Reîncearcă</button></div>
  if (!reason || user) return null
  return <Dialog.Root open onOpenChange={v => { if (!v && !busy) { setQuickAuth(false); show(undefined) } }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[1800] bg-black/40 backdrop-blur-sm" />
      <Dialog.Content className="fixed inset-x-0 bottom-0 z-[1801] mx-auto max-h-[92dvh] max-w-md overflow-y-auto rounded-t-[28px] bg-white p-6 pb-[max(24px,env(safe-area-inset-bottom))] text-zinc-900 shadow-xl motion-safe:animate-in motion-safe:slide-in-from-bottom sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-[28px] sm:slide-in-from-bottom-3">
        <Dialog.Close aria-label="Închide" className="absolute right-4 top-4 rounded-full bg-zinc-100 p-2"><X size={18}/></Dialog.Close>
        <Dialog.Title className="pr-10 text-2xl font-bold leading-tight">{login ? "Conectează-te" : benefits[reason]}</Dialog.Title>
        <Dialog.Description className="mb-5 mt-2 text-sm text-zinc-600">{reason === "video" ? "Rezolvarea video necesită Premium. După conectare revii la problemă." : "Contul este gratuit. După conectare rămâi aici, cu progresul salvat."}</Dialog.Description>
        <fieldset disabled={busy} className="space-y-2 disabled:opacity-60">
          <GoogleSignInButton className="w-full rounded-2xl border py-3 font-bold hover:bg-zinc-50"
            disabled={busy} onStart={() => start("google")} onResult={({ error }) => {
              if (error) { setQuickAuth(false); wait(false); warn(error.message) }
            }}>Continuă cu Google</GoogleSignInButton>
          <button className="w-full rounded-2xl border py-3 font-bold hover:bg-zinc-50" onClick={() => submit("github")}>Continuă cu GitHub</button>
          <form className="space-y-2 pt-2" onSubmit={e => { e.preventDefault(); void submit("email", new FormData(e.currentTarget)) }}>
            <input aria-label="Email" name="email" type="email" required autoComplete="email" placeholder="Email" className="w-full rounded-xl border p-3" />
            <input aria-label="Parolă" name="password" type="password" required minLength={login ? 1 : 8} autoComplete={login ? "current-password" : "new-password"} placeholder={login ? "Parolă" : "Parolă · minimum 8 caractere"} className="w-full rounded-xl border p-3" />
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button className={primary + " w-full"}>{busy ? "Se conectează…" : login ? "Conectează-te" : "Creează cont gratuit"}</button>
          </form>
          <button className="w-full py-2 text-sm font-semibold text-violet-700" onClick={() => { change(!login); warn("") }}>{login ? "Creează un cont gratuit" : "Ai deja cont? Conectează-te"}</button>
          <Dialog.Close className="w-full text-sm text-zinc-600">Continuă fără cont</Dialog.Close>
        </fieldset>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
