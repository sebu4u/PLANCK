import Image from "next/image"

function FeatureImage({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl">
      <Image
        src={src}
        alt={alt}
        fill
        className="select-none object-cover"
        sizes="(max-width: 768px) 100vw, 560px"
        draggable={false}
      />
    </div>
  )
}

export function HomepageLearnFeaturesSection() {
  return (
    <>
      <section
        id="home-bac-game"
        className="bg-white pt-14 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28"
        aria-labelledby="home-bac-game-heading"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 md:grid-cols-2 md:gap-12 lg:gap-16 lg:px-8">
          <FeatureImage
            src="/images/homepage/structurata.jpg"
            alt="Traseu de învățare cu capitole și progres"
          />
          <div>
            <h2
              id="home-bac-game-heading"
              className="text-3xl font-bold leading-tight text-gray-900 sm:text-4xl"
            >
              Învață pentru Bac, precum într-un joc
            </h2>
            <div className="mt-4 max-w-xl space-y-4 text-base leading-relaxed text-gray-700 sm:text-lg">
              <p>
                Traseele de învățare îți arată mereu următorul pas: un capitol clar, o lecție pe
                înțelesul tău, apoi exerciții și probleme care fixează ce ai înțeles. Nu rămâi
                blocat între manuale — știi exact unde ești și ce urmează până la examen.
              </p>
              <p>
                Avansezi pe măsură ce înțelegi, ca într-un joc: vezi progresul pe fiecare temă,
                revii la ce ți-a scăpat și continui de unde ai rămas. Totul rămâne salvat, ca să
                te concentrezi pe Bac, nu pe organizare.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="home-anywhere"
        className="bg-white pt-10 pb-14 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20"
        aria-labelledby="home-anywhere-heading"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 md:grid-cols-2 md:gap-12 lg:gap-16 lg:px-8">
          <div>
            <h2
              id="home-anywhere-heading"
              className="text-3xl font-bold leading-tight text-gray-900 sm:text-4xl"
            >
              Învață de pe telefon, de oriunde
            </h2>
            <div className="mt-4 max-w-xl space-y-4 text-base leading-relaxed text-gray-700 sm:text-lg">
              <p>
                Deschizi PLANCK din autobuz, de acasă sau în pauză — pe telefon, tabletă sau
                laptop. Lecțiile, grilele și problemele sunt acolo, la un click, fără să cari
                manuale sau caiete grele.
              </p>
              <p>
                Poți citi explicația, rezolva o problemă și verifica răspunsul chiar și fără
                caiet și fără pix. Înveți în ritmul tău, oriunde ai câteva minute libere, iar
                progresul se sincronizează când revii pe alt dispozitiv.
              </p>
            </div>
          </div>
          <FeatureImage
            src="/images/homepage/invata-oriunde.jpg"
            alt="Elevă care învață de pe telefon în drum"
          />
        </div>
      </section>
    </>
  )
}
