"use client"

import Image from "next/image"

const HARVARD_STUDY_URL =
  "https://serl.fas.harvard.edu/publication/ai-tutoring-outperforms-class-active-learning-rct-introducing-novel-research-based"

export function HomePagePlatformVideoSection() {
  return (
    <section
      id="home-platform"
      className="bg-white py-10 sm:py-12 lg:py-14"
      aria-labelledby="home-platform-heading"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:max-w-6xl">
        <article className="rounded-3xl bg-white px-5 py-4 text-center shadow-[0_16px_48px_-16px_rgba(15,23,42,0.18)] ring-1 ring-black/[0.06] sm:px-8 sm:py-5 lg:px-14">
          <div className="mx-auto h-14 w-[220px] overflow-hidden sm:h-16 sm:w-[260px]">
            <Image
              src="/77791003-dreambig.webp"
              alt=""
              width={700}
              height={500}
              className="h-auto w-full -translate-y-[30%] select-none"
              draggable={false}
            />
          </div>
          <p
            id="home-platform-heading"
            className="mx-auto max-w-4xl text-base font-medium leading-snug text-gray-900 sm:text-lg lg:text-xl"
          >
            Elevii care au avut acces la un tutor AI au obținut o îmbunătățire de două ori mai
            mare într-un timp mai scurt, comparativ cu cei care au învățat în mod tradițional.
          </p>
          <p className="mt-3 text-sm leading-snug text-gray-500">
            Sursa studiului Harvard:{" "}
            <a
              href={HARVARD_STUDY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#7C5CFC] underline decoration-[#7C5CFC]/30 underline-offset-2 hover:decoration-[#7C5CFC]"
            >
              AI Tutoring Outperforms Active Learning
            </a>
          </p>
        </article>
      </div>
    </section>
  )
}
