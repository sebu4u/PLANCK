import type { StudentDailyTimeOption } from "./student-onboarding-plan"

export const admissions = ["Politehnică", "Medicină", "Facultatea de Fizică", "Academia Tehnică Militară", "Altă facultate"] as const
export const classes = ["9", "10", "11", "12"] as const
export const exams = ["bac", "clasa", "admitere"] as const
export const dailyOptions = ["15", "30", "60"] as const satisfies readonly StudentDailyTimeOption[]
export const stepNames = ["name", "exam", "emotion", "emotion_feedback", "reviews", "current_grade", "time", "target_grade", "first_week", "trial_offer", "trial_details"] as const

export type Answers = {
  name: string
  exam: typeof exams[number] | null
  school: typeof classes[number] | null
  admission: typeof admissions[number] | null
  mood: number
  current: number
  minutes: StudentDailyTimeOption
  target: number
}

export const initialAnswers: Answers = {
  name: "", exam: null, school: null, admission: null, mood: 2, current: 7, minutes: "30", target: 9,
}

export const moods = [
  { title: "Mă simt copleșit", color: "#bc365d", fill: "#ff899d", heading: "O singură problemă e de ajuns pentru început.", tip: "Alege o problemă scurtă. Scrie doar ce știi din enunț și ce trebuie să afli. Abia apoi caută formula." },
  { title: "Sunt stresat", color: "#b54b1a", fill: "#ffb27b", heading: "Începe fără cronometru.", tip: "Rezolvă un exemplu cu explicațiile la vedere. Acoperă soluția și încearcă din nou, în ritmul tău." },
  { title: "Am emoții", color: "#a56605", fill: "#ffda79", heading: "Începe cu ceva familiar.", tip: "Alege un exercițiu pe care l-ai mai făcut. Schimbă o valoare și vezi cum se modifică rezultatul." },
  { title: "Sunt liniștit", color: "#087a70", fill: "#75e1cc", heading: "E un moment bun să verifici ce știi.", tip: "Rezolvă câteva grile fără să te uiți în caiet. Notează ideile la care ai ezitat și revino la ele mâine." },
  { title: "Am încredere", color: "#4852b4", fill: "#abb5ff", heading: "Încearcă o provocare nouă.", tip: "Alege o problemă cu două etape. După ce o rezolvi, explică de ce ai ales fiecare formulă." },
]

export function examLabel(a: Answers) {
  if (a.exam === "clasa") return "Clasa a " + a.school + "-a"
  if (a.exam === "admitere") return "Admitere · " + a.admission
  return "BAC la fizică"
}

export function canContinue(step: number, a: Answers) {
  if (step === 1) return a.name.trim().length >= 2
  if (step === 2) return Boolean(a.exam === "bac" || (a.exam === "clasa" && a.school) || (a.exam === "admitere" && a.admission))
  return true
}

export function readDraft(raw: string | null): { answers: Answers; step: number; freeSignup: boolean } {
  const empty = { answers: initialAnswers, step: 1, freeSignup: false }
  if (!raw) return empty
  try {
    const { answers: a, step, freeSignup } = JSON.parse(raw)
    if (!a || typeof a.name !== "string" || a.name.length > 60 ||
      !Number.isInteger(step) || step < 1 || step > stepNames.length ||
      (a.exam !== null && !exams.includes(a.exam)) || (a.school !== null && !classes.includes(a.school)) ||
      (a.admission !== null && !admissions.includes(a.admission)) ||
      !Number.isInteger(a.mood) || !moods[a.mood] || !dailyOptions.includes(a.minutes) ||
      !Number.isFinite(a.current) || a.current < 4 || a.current > 10 ||
      !Number.isFinite(a.target) || a.target < Math.max(5, a.current) || a.target > 10 ||
      (step > 1 && !canContinue(1, a)) || (step > 2 && !canContinue(2, a))) return empty
    return { answers: a, step, freeSignup: step >= 10 && freeSignup === true }
  } catch {
    return empty
  }
}

export function grade(value: number) {
  return value.toLocaleString("ro-RO", { maximumFractionDigits: 1 })
}

// A pacing hint, not a prediction of the result or time to the exam.
export function targetFeedback(a: Answers) {
  const gap = Math.round((a.target - a.current) * 10) / 10
  const realistic = { "15": 0.7, "30": 1.3, "60": 2 }[a.minutes]
  if (!gap) return { label: "Consolidare", tip: "Păstrează-ți nivelul cu exerciții variate." }
  if (gap <= realistic) return { label: "Realist", tip: "Ai timp și pentru recapitulare, și pentru exerciții." }
  if (gap <= realistic + 1) return { label: "Posibil cu efort", tip: "Rezervă timp zilnic pentru a reface ce ai greșit." }
  return { label: "Ambițios", tip: "Începe cu un punct în plus și verifică-ți progresul săptămânal." }
}

export function firstWeek(a: Answers) {
  const tasks = a.minutes === "60" ? 5 : a.minutes === "30" ? 3 : 1
  const focus = a.exam === "clasa" ? "din lecția de la clasă" : a.exam === "admitere" ? "dintr-un model de admitere" : "dintr-un subiect de BAC"
  return [
    "Testul inițial de fizică",
    a.current < 6 ? "Mărimi și unități de măsură" : "Recapitulează prima noțiune la care ai ezitat",
    a.mood < 2 ? "Refă un exemplu fără cronometru" : "Verifică o formulă într-o simulare",
    tasks === 1 ? "Rezolvă o problemă cu explicații" : "Rezolvă " + tasks + " probleme cu explicații",
    "Alege exerciții " + focus,
    a.target >= 9 ? "Încearcă o problemă în două etape" : "Repetă formulele prin grile",
    "Refă exercițiile greșite și compară rezultatele",
  ]
}
