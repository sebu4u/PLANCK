"use client"

import Image from "next/image"
import { ArrowRight, BookOpen, FileText, PencilLine } from "lucide-react"
import { HomepagePhysicsLab } from "@/components/homepage-physics-lab"
import { FunnelCtaLink } from "@/components/funnel-cta-link"
import { Footer } from "@/components/footer"
import { ProgressNotification } from "@/components/progress-notification"
import { useAuth } from "@/components/auth-provider"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { useIsMobile } from "@/hooks/use-mobile"
import { HeroReviews, HomePageHeroRedesign } from "@/components/homepage-hero-redesign"
import { HomePagePlatformVideoSection } from "@/components/homepage-platform-video-section"
import { HomepageLearningDemo } from "@/components/homepage-learning-demo"
import { HomepagePickerSection } from "@/components/homepage-picker-section"
import { HomepageLearnFeaturesSection } from "@/components/homepage-learn-features-section"
import { HomePageSubjectsSection } from "@/components/homepage-subjects-section"
import { HomePageLearningPathPreviewSection } from "@/components/homepage-learning-path-preview-section"
import { HomePageMaiEficientSection } from "@/components/homepage-mai-eficient-section"

import { HomepageMobileReviewsBar } from "@/components/homepage-mobile-reviews-bar"
import { HomepageHeroTestimonials } from "@/components/landing/hero-review-rows"
import { LandingTeachersSection } from "@/components/landing/teachers-section"
import { Landing1LeuMariaTestimonialSection } from "@/components/landing-1leu/maria-testimonial-section"
import { FAQSection } from "@/components/faq-section"

const wrap = "mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24"
const heading = "text-balance text-3xl font-black leading-tight tracking-tight sm:text-5xl"
const materials = [
  { icon: BookOpen, title: "Lecții de fizică", copy: "Reia teoria pe capitole și urmărește cum se aplică fiecare formulă.", href: "/invata/cursuri/fizica", action: "Deschide lecțiile" },
  { icon: PencilLine, title: "Probleme explicate", copy: "Încearcă întâi pe hârtie. Apoi compară rezolvarea ta cu pașii din explicație.", href: "/probleme", action: "Alege o problemă" },
  { icon: FileText, title: "Subiecte și bareme", copy: "Exersează pe variante din anii trecuți. Notează unde ai pierdut puncte și refă acele cerințe.", href: "/simulari-bac", action: "Vezi subiectele de BAC" },
]

// Keep the three navbar destinations available without adding them to the normal scroll.
function HomepageNavDetails() {
  const [section, setSection] = useState("")
  useEffect(() => {
    const sync = () => setSection(window.location.hash.slice(1))
    sync()
    window.addEventListener("hashchange", sync)
    return () => window.removeEventListener("hashchange", sync)
  }, [])

  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView({ block: "start" })
  }, [section])

  if (section === "simulari") return <HomepagePhysicsLab />
  if (section === "meditatii") return (
    <section id="meditatii" className={wrap + " grid scroll-mt-14 sm:scroll-mt-16 items-center gap-9 lg:grid-cols-2 lg:gap-16"}>
      <figure>
        <Image src="/images/team/sebi.jpg" alt="Sebastian Mițurcă" width={1890} height={1080}
          sizes="(min-width: 1024px) 510px, 95vw" className="w-full rounded-3xl"/>
        <figcaption className="mt-4 text-sm text-zinc-600">
          <strong className="block text-lg text-[#19172d]">Sebastian Mițurcă</strong>
          Fondator PLANCK și medaliat la Olimpiada Națională de Fizică
        </figcaption>
      </figure>
      <div>
        <p className="mb-4 text-sm font-bold text-violet-700">Meditații online la fizică · Google Meet</p>
        <h2 className={heading}>Cum alegi formula când problema se schimbă?</h2>
        <p className="mt-5 text-lg leading-relaxed text-zinc-700">
          În simulare, corpul alunecă pe un plan fără frecare. Ce faci dacă la BAC apare și frecarea?
        </p>
        <p className="mt-4 leading-relaxed text-zinc-600">
          La meditații desenăm forțele, alegem axele și scriem ecuațiile împreună. Apoi rezolvi o variantă singur.
          Pe PLANCK găsești materialele ședinței, tema și feedbackul meu pentru următoarea întâlnire.
        </p>
        <FunnelCtaLink href="/contact#meditatii" ctaId="physics_tutoring" placement="home_tutoring" data-check-link=""
          className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#6944e9] px-6 text-center font-bold text-white hover:bg-[#5733d2]">
          Cere detalii despre meditații <ArrowRight size={17}/>
        </FunnelCtaLink>
      </div>
    </section>
  )
  if (section === "materiale") return (
    <section id="materiale" className="scroll-mt-14 sm:scroll-mt-16 bg-[#f7f6fc]">
      <div className={wrap}>
        <h2 className={heading + " text-center"}>Ce lucrezi între meditații</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {materials.map(({ icon: Icon, title, copy, href, action }) => (
            <article key={href} className="flex flex-col rounded-3xl border border-violet-100 bg-white p-6 shadow-sm">
              <Icon className="mb-5 text-violet-600" size={28}/>
              <h3 className="text-xl font-bold">{title}</h3>
              <p className="mb-6 mt-3 flex-1 leading-relaxed text-zinc-600">{copy}</p>
              <FunnelCtaLink href={href} ctaId={href.slice(1)} placement="home_materials"
                className="flex min-h-12 items-center justify-between rounded-xl bg-violet-50 px-4 font-bold text-violet-800 hover:bg-violet-100">
                {action} <ArrowRight size={18}/>
              </FunnelCtaLink>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
  return null
}

const HOME_SECTION_IDS = [
  "home-hero",
  "home-platform",
  "home-learning-demo",
  "home-picker",
  "home-bac-game",
  "home-anywhere",
  "home-subjects",
  "home-courses",
  "home-mai-eficient",
  "home-reviews",
  "home-faq",
]

function HomeSectionIndicator({ mobile }: { mobile: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0)
  useEffect(() => {
    const elements = HOME_SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    if (elements.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const sectionIndex = HOME_SECTION_IDS.indexOf(entry.target.id)
          if (sectionIndex !== -1) setActiveIndex(sectionIndex)
        }
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [mobile])

  if (activeIndex === 0) return null

  return (
    <>
      <HomepageMobileReviewsBar />
      {createPortal(
        <div className="fixed right-4 top-1/2 -translate-y-1/2 z-[90] hidden lg:flex flex-col gap-3 py-4 items-end pointer-events-none" aria-label="Secțiuni homepage">
          {HOME_SECTION_IDS.map((sectionId, index) => (
            <div key={sectionId} className={`h-0.5 rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(0,0,0,0.22)] ${index === activeIndex ? "w-8 bg-zinc-900" : "w-2 bg-zinc-300"}`} />
          ))}
        </div>,
        document.body
      )}
    </>
  )
}

export function HomePageContent() {
  const { user, loading } = useAuth()
  const mobile = useIsMobile()

  if (loading || user) return null

  return (
    <div className="min-h-screen overflow-x-clip bg-white pb-[calc(3.75rem+env(safe-area-inset-bottom,0px))] text-[#19172d] md:pb-0">
      <HomeSectionIndicator mobile={mobile} />
      <main>
        <HomePageHeroRedesign mobile={mobile} />
        {mobile && (
          <>
            <HomepageLearningDemo />
            <div className="mx-auto max-w-xl px-5 text-center sm:px-8">
              <HeroReviews />
            </div>
          </>
        )}
        <HomepageNavDetails />
        <div className="text-gray-900">
          <HomepageHeroTestimonials />
          <HomePagePlatformVideoSection />
          {!mobile && <HomepageLearningDemo />}
          <HomepagePickerSection />
          <HomepageLearnFeaturesSection />
          <HomePageSubjectsSection />
          <HomePageLearningPathPreviewSection />
          <HomePageMaiEficientSection />
          <section id="home-reviews">
            <LandingTeachersSection />
            <Landing1LeuMariaTestimonialSection />
          </section>
          <section id="home-faq">
            <FAQSection />
          </section>
        </div>
      </main>
      <Footer homepage backgroundColor="bg-[#111111]" borderColor="border-white/10" />
      <ProgressNotification />
    </div>
  )
}
