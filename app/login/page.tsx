"use client"

import type React from "react"
import { useState, useEffect, Suspense } from "react"
import Image from "next/image"
import styles from "./login.module.css"
import { STUDENT_TESTIMONIALS } from "@/lib/student-testimonials"
import { Input } from "@/components/ui/input"
import { Quote } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/components/auth-provider"
import { LoginButton } from "@/components/LoginButton"
import { REGISTER_ONBOARDING_PATH } from "@/lib/onboarding"
import { authRedirectFromSearchParams } from "@/lib/auth-next"
import { getPlanckWeekAuthConfirmUrl } from "@/lib/planck-week"
import Link from "next/link"

function StudentReviews() {
    const [index, setIndex] = useState(0)
    const review = STUDENT_TESTIMONIALS[index]

    return (
        <aside className={styles.reviews} aria-label="Părerile elevilor">
            <p className={styles.intro}>
                Alătură-te miilor de elevi care se pregătesc pentru BAC la fizică pe PLANCK.
            </p>
            <figure className={styles.review} aria-live="polite">
                <Quote size={42} fill="currentColor" strokeWidth={0} className="rotate-180 text-[#71dfcb]" aria-hidden />
                <blockquote>{review.quote}</blockquote>
                <figcaption className="mt-auto flex items-center gap-3 pt-6">
                    <span className={styles.avatar} aria-hidden>{review.name.split(" ").map(part => part[0]).join("")}</span>
                    <div>
                        <strong className="block text-lg text-[#176b61]">{review.name}</strong>
                        <span className="text-sm">{review.role}</span>
                    </div>
                </figcaption>
            </figure>
            <div className="flex justify-center">
                {STUDENT_TESTIMONIALS.map((item, i) => (
                    <button key={item.id} type="button" className={styles.dot}
                        aria-label={`Recenzia lui ${item.name}`} aria-pressed={i === index}
                        onClick={() => setIndex(i)} />
                ))}
            </div>
        </aside>
    )
}

function LoginPageContent() {
    const [email, setEmail] = useState("")
    const [loading, setLoading] = useState<"email" | "otp" | null>(null)

    const [step, setStep] = useState<"email" | "password">("email")
    const [password, setPassword] = useState("")
    const [otpSent, setOtpSent] = useState(false)

    // Check for "error" query param from Supabase Auth redirect
    const { toast } = useToast()
    const router = useRouter()
    const searchParams = useSearchParams()
    const redirectTo = authRedirectFromSearchParams(searchParams)
    const { user, needsOnboarding, profileSyncedUserId } = useAuth()

    // Redirect if already logged in
    useEffect(() => {
        if (!user || profileSyncedUserId !== user.id) return
        if (
            needsOnboarding &&
            !(
                redirectTo.startsWith("/rezerva") ||
                redirectTo.startsWith("/pregatire")
            )
        ) {
            router.push(REGISTER_ONBOARDING_PATH)
            return
        }
        if (redirectTo && redirectTo.startsWith("/")) {
            router.push(redirectTo)
            return
        }
        router.push("/dashboard")
    }, [needsOnboarding, profileSyncedUserId, redirectTo, user, router])

    const handleEmailSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        // Prevent TopLoader from triggering since we remain on the same page
        e.stopPropagation()
        e.nativeEvent.stopImmediatePropagation()

        if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
            toast({
                title: "Eroare",
                description: "Te rugăm să introduci un email valid",
                variant: "destructive",
            })
            return
        }
        setStep("password")
    }

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!password) {
            toast({
                title: "Eroare",
                description: "Te rugăm să introduci parola",
                variant: "destructive",
            })
            return
        }

        setLoading("email")

        const { supabase } = await import("@/lib/supabaseClient")

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password
        })

        if (error) {
            toast({
                title: "Eroare la autentificare",
                description: error.message === "Invalid logs" ? "Date de logare incorecte." : error.message,
                variant: "destructive",
            })
            setLoading(null)
        } else {
            // Success! The auth listener in AuthProvider will pick this up and redirect
            // But we can also force a redirect or just wait for the loop
            setLoading(null)
        }
    }

    const handleMagicLink = async () => {
        if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
            toast({
                title: "Eroare",
                description: "Te rugăm să introduci un email valid",
                variant: "destructive",
            })
            return
        }
        setLoading("otp")
        const { supabase } = await import("@/lib/supabaseClient")
        const { error } = await supabase.auth.signInWithOtp({
            email: email.trim().toLowerCase(),
            options: {
                shouldCreateUser: false,
                emailRedirectTo: getPlanckWeekAuthConfirmUrl(
                    redirectTo.startsWith("/") ? redirectTo : "/dashboard",
                    window.location.origin,
                ),
            },
        })
        setLoading(null)
        if (error) {
            toast({
                title: "Nu am putut trimite linkul",
                description: error.message,
                variant: "destructive",
            })
            return
        }
        setOtpSent(true)
        toast({
            title: "Verifică emailul",
            description: "Ți-am trimis un link de acces. Deschide-l ca să te conectezi.",
        })
    }

    return (
        <div className={styles.page}>
            <div className={styles.shell}>
                <Link href="/" className="title-font mb-5 flex w-fit items-center gap-2 text-2xl font-bold text-slate-900">
                    <Image src="/streak-icon.png" width={36} height={36} alt="" className="h-9 w-9 object-contain" />
                    <span className="font-black">PLANCK</span>
                </Link>
                <main className={styles.card}>
                    <section className="min-w-0">
                        <h1>{step === "email" ? "Bine ai revenit" : "Introdu parola"}</h1>
                        {step === "email" && <p className={styles.subtitle}>Conectează-te pentru a continua de unde ai rămas.</p>}
                        {step === "email" ? (
                            <>
                                <LoginButton className={styles.google} onError={(description) =>
                                    toast({ title: "Eroare la autentificare cu Google", description, variant: "destructive" })
                                } />
                                <p className="my-6 text-center text-[13px] text-neutral-500">sau continuă cu e-mailul</p>
                                <form onSubmit={handleEmailSubmit}>
                                    <label htmlFor="email">E-mailul tău</label>
                                    <Input id="email" name="email" type="email" autoComplete="email" required
                                        value={email} onChange={(e) => setEmail(e.target.value)}
                                        placeholder="nume@exemplu.ro" />
                                    <button className={styles.primary} type="submit">Continuă</button>
                                </form>
                            </>
                        ) : (
                            <form onSubmit={handleLogin}>
                                <button type="button" className={styles.link} disabled={!!loading}
                                    onClick={() => {
                                        setStep("email")
                                        setOtpSent(false)
                                        setPassword("")
                                    }}>
                                    ← Schimbă adresa de e-mail
                                </button>
                                <p className="mb-6 mt-2 break-all text-sm">{email}</p>
                                <input type="hidden" name="username" autoComplete="username" value={email} />
                                <label htmlFor="password">Parola ta</label>
                                <Input id="password" name="password" type="password" autoComplete="current-password"
                                    autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} />
                                <div className="mt-2 text-right">
                                    <Link href="/reset-password" className={styles.link}>Ai uitat parola?</Link>
                                </div>
                                <button type="submit" className={styles.primary} disabled={!!loading}>
                                    {loading === "email" ? "Se conectează…" : "Conectează-te"}
                                </button>
                                <div className="mt-5 text-center" aria-live="polite">
                                    <button type="button" className={styles.link} onClick={() => void handleMagicLink()}
                                        disabled={!!loading || otpSent}>
                                        {loading === "otp" ? "Se trimite linkul…" : otpSent
                                            ? "Link trimis. Verifică e-mailul." : "Trimite-mi un link de acces"}
                                    </button>
                                </div>
                            </form>
                        )}
                        <p className={styles.legal}>
                            Prin continuare, accepți <Link href="/termeni">Termenii și condițiile</Link> și confirmi că ai citit{" "}
                            <Link href="/confidentialitate">Politica de confidențialitate</Link>.
                        </p>
                    </section>
                    <StudentReviews />
                </main>
                <footer className="mt-6 text-center text-sm">
                    Nu ai cont? <Link href="/register" className="font-semibold underline underline-offset-2">Creează un cont</Link>
                </footer>
            </div>
        </div>
    )
}

export default function LoginPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-[#f6f5ff] flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
            </div>
        }>
            <LoginPageContent />
        </Suspense>
    )
}
