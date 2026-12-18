import type React from "react"
import type { Metadata, Viewport } from "next"
import Script from "next/script"
import { Mona_Sans, VT323, Dancing_Script } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { ScrollToTop } from "@/components/scroll-to-top"
import { AuthProvider, AuthSessionGate } from "@/components/auth-provider"
import { AnalyticsProvider } from "@/components/analytics-provider"
import { KatexProvider } from "@/components/katex-provider"
import { Toaster } from "@/components/ui/toaster"
import { CookieConsentBanner } from "@/components/cookie-consent-banner"
import { OnboardingLessonHandoffCover } from "@/components/onboarding/onboarding-lesson-handoff-cover"
import { TopLoader } from "@/components/top-loader"
import { ErrorBoundary } from "@/components/error-boundary"
import { MobileViewportFix } from "@/components/mobile-viewport-fix"
import { RealVHProvider } from "@/components/real-vh-provider"
import { EngagementProvider } from "@/components/engagement/notification-provider"
import { EngagementNotificationToaster } from "@/components/engagement/notification-toaster"
import { PersonalizedCourseGenerationProvider } from "@/components/invata/personalized-course-generation-context"
import { PlanckCodeFloatingShell } from "@/components/planckcode-floating-shell"
import { SubjectChangeCelebrationProvider } from "@/components/exerseaza/subject-change-celebration-provider"
import { MobileTabPages } from "@/components/mobile-tab-pages"
import { MobileBottomNavShell } from "@/components/mobile-bottom-nav"
import { MobilePathProvider } from "@/components/dashboard/free-mobile/mobile-path-context"
import { ProductGuideProvider } from "@/components/product-guide/product-guide-provider"
import { PlanckPassSeasonIntroProvider } from "@/components/planckpass/planckpass-season-intro-gate"
import { TeacherAssignmentTrayProvider } from "@/components/classrooms/teacher-assignment-tray"

import { DashboardStartGlowClickSound } from "@/components/dashboard-start-glow-click-sound"
import { MobilePressShrink } from "@/components/mobile-press-shrink"
import { GlobalLoadingOverlay } from "@/components/global-loading-overlay"
import { IrisTransitionProvider } from "@/components/landing/iris-transition"
import { baseMetadata } from "@/lib/metadata"
import { organizationStructuredData, websiteStructuredData } from "@/lib/structured-data"
import "./globals.css"

const monaSans = Mona_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-mona-sans"
})

const vt323 = VT323({
  weight: ["400"],
  subsets: ["latin"],
  variable: "--font-vt323"
})

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-dancing-script"
})

export const metadata: Metadata = {
  ...baseMetadata,
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    other: [
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    // Adaugă aceste pentru Google favicon
    shortcut: '/favicon.ico',
  },
  manifest: '/site.webmanifest',
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1a1b3a",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ro">
      <head>
        <link
          rel="alternate"
          type="text/plain"
          href="/llms.txt"
          title="LLM context"
        />
        <style dangerouslySetInnerHTML={{
          __html: `
            html {
              background-color: #ffffff;
            }
            body {
              background-color: #ffffff;
            }
          `
        }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationStructuredData),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteStructuredData),
          }}
        />
      </head>
      <body className={`${monaSans.className} ${monaSans.variable} ${vt323.variable} ${dancingScript.variable}`}>
        <ErrorBoundary>
          <RealVHProvider />
          <MobileViewportFix />
          <ScrollToTop />
          <DashboardStartGlowClickSound />
          <MobilePressShrink />
          <TopLoader />
          <AuthProvider>
            <TeacherAssignmentTrayProvider>
            <ProductGuideProvider>
              <PlanckPassSeasonIntroProvider>
                <SubjectChangeCelebrationProvider>
                <GlobalLoadingOverlay />
                <IrisTransitionProvider>
                <AnalyticsProvider>
                  <KatexProvider>
                    <EngagementProvider>
                      <PersonalizedCourseGenerationProvider>
                        <PlanckCodeFloatingShell>
                          <AuthSessionGate>
                            <MobilePathProvider>
                              <div id="tab-viewport" className="contents">
                                <div id="tab-page" className="contents">
                                  <MobileTabPages>{children}</MobileTabPages>
                                </div>
                              </div>
                              <MobileBottomNavShell />
                            </MobilePathProvider>
                          </AuthSessionGate>
                        </PlanckCodeFloatingShell>
                      </PersonalizedCourseGenerationProvider>
                    </EngagementProvider>
                  </KatexProvider>
                  <Toaster />
                  <EngagementNotificationToaster />
                  <CookieConsentBanner />
                  <OnboardingLessonHandoffCover />

                  <div
                    className="pointer-events-none fixed bottom-2 left-2 hidden text-[10px] font-medium text-muted-foreground md:flex"
                    aria-label="Versiunea site-ului"
                  >
                    v1.04.52
                  </div>
                </AnalyticsProvider>
                </IrisTransitionProvider>
                </SubjectChangeCelebrationProvider>
              </PlanckPassSeasonIntroProvider>
            </ProductGuideProvider>
            </TeacherAssignmentTrayProvider>
          </AuthProvider>
        </ErrorBoundary>
        <Analytics />
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "w6fmbttdrn");
          `}
        </Script>
      </body>
    </html>
  )
}
