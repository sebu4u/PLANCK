export const mobileInsightPages = {
  "/dashboard": ["Întreabă Insight", "Unde am rămas?"],
  "/invata": ["Recomandă-mi o lecție", "Recomandă-mi o lecție"],
  "/exerseaza": ["Dă-mi o problemă", "Dă-mi o problemă"],
  "/teste": ["Testează-mă la fizică", "Pune-mi pe rând întrebări de fizică pentru BAC și explică-mi unde greșesc."],
  "/comunitate": ["Ajută-mă la teme", "Cum îmi organizez temele pentru săptămâna asta?"],
  "/profil": ["Analizează-mi progresul", "Cum am progresat în traseul meu?"],
} as const

export type MobileInsightPage = keyof typeof mobileInsightPages

export function mobilePage(value: unknown): MobileInsightPage | null {
  return typeof value === "string" && Object.hasOwn(mobileInsightPages, value) ? value as MobileInsightPage : null
}
