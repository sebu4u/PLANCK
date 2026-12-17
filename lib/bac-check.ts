export const subjects = ["fizica", "matematica", "informatica"] as const
export type Subject = typeof subjects[number]
export const grades = ["9", "10", "11", "12"] as const
export const goals = {
  bac: "BAC",
  clasa: "Note mai bune la clasă",
  admitere: "Admitere",
  aprofundare: "Aprofundare",
}
export const goalInstructions = {
  bac: "După recapitulare, rezolvă un subiect de BAC la cronometru și verifică-l cu baremul.",
  clasa: "Refă exemplele din caiet pentru primul capitol din listă, apoi încearcă două exerciții fără ajutor.",
  admitere: "Compară temele de mai jos cu programa facultății și exersează pe un model de admitere.",
  aprofundare: "Încearcă o a doua metodă de rezolvare și explică de ce funcționează.",
}
export const labels = { fizica: "Fizică", matematica: "Matematică", informatica: "Informatică" }
export const course = { fizica: "fizica", matematica: "mate", informatica: "info-cpp" }
export type CheckPlan = {
  subject: Subject
  grade: typeof grades[number]
  goal: keyof typeof goals
  answers: number[]
  hints: boolean[]
}
export type CheckResult = Pick<CheckPlan, "subject" | "answers" | "hints">
export const PLAN_KEY = "planck_bac_check_v1"
export const checkUrl = "/evaluare-bac?subject=fizica"

type Question = {
  topic: string
  prompt: string
  options: string[]
  correct: number
  hint: string
  explanation: string
  practice: string
  lesson: RegExp
}

export const questions: Record<Subject, Question[]> = {
  fizica: [
    {
      topic: "Cinematică", lesson: /miscarea-rectilinie|viteza|cinematica/,
      prompt: "O mașină merge cu viteza constantă de 72 km/h. Ce distanță parcurge în 10 secunde?",
      options: ["72 m", "100 m", "200 m", "720 m"], correct: 2,
      hint: "Transformă viteza în m/s înainte de a o înmulți cu timpul.",
      explanation: "72 ÷ 3,6 = 20 m/s. În 10 secunde, mașina parcurge 20 × 10 = 200 m.",
      practice: "Transformă viteze din km/h în m/s și aplică relația d = v · t.",
    },
    {
      topic: "Dinamică", lesson: /principiul-fundamental|legea-a-doua|forta-de-frecare|dinamica/,
      prompt: "Un corp de 4 kg este tras orizontal cu 18 N. Frecarea se opune mișcării cu 6 N. Ce accelerație are corpul?",
      options: ["1,5 m/s²", "3 m/s²", "4,5 m/s²", "6 m/s²"], correct: 1,
      hint: "Calculează mai întâi forța rezultantă pe orizontală.",
      explanation: "Forța rezultantă este 18 − 6 = 12 N. Accelerația este 12 ÷ 4 = 3 m/s².",
      practice: "Desenează forțele și scrie legea a doua a lui Newton pe fiecare axă.",
    },
    {
      topic: "Circuite electrice", lesson: /gruparea-rezistoarelor|legea-lui-ohm|circuite-electrice/,
      prompt: "Două rezistoare de 6 Ω și 3 Ω sunt legate în paralel la o tensiune de 12 V. Cât este curentul total?",
      options: ["6 A", "2 A", "4 A", "1,33 A"], correct: 0,
      hint: "Tensiunea este aceeași pe ambele ramuri. Adună curenții.",
      explanation: "Prin ramuri trec 12/6 = 2 A și 12/3 = 4 A. Curentul total este 6 A.",
      practice: "Compară curenții și tensiunile în grupări serie și paralel.",
    },
  ],
  matematica: [
    {
      topic: "Funcții", lesson: /functia-de-gradul|functii/, prompt: "Dacă f(x) = 2x² − 3x + 1, cât este f(−2)?",
      options: ["3", "15", "−1", "9"], correct: 1,
      hint: "Pune numărul negativ între paranteze înainte de ridicarea la pătrat.",
      explanation: "f(−2) = 2 · 4 + 6 + 1 = 15.",
      practice: "Calculează valorile unei funcții de gradul al doilea pentru argumente negative.",
    },
    {
      topic: "Progresii", lesson: /progresii-aritmetice|progresii/, prompt: "O progresie aritmetică are primul termen 5 și rația 3. Care este al zecelea termen?",
      options: ["30", "35", "33", "32"], correct: 3,
      hint: "Câte salturi faci de la primul termen la al zecelea?",
      explanation: "Adaugi rația de 9 ori. Obții 5 + 9 · 3 = 32.",
      practice: "Scrie termenul general și află rația din doi termeni cunoscuți.",
    },
    {
      topic: "Derivate", lesson: /derivat|tangent/, prompt: "Care este panta tangentei la graficul lui f(x) = x³ − 2x în punctul de abscisă 2?",
      options: ["4", "12", "10", "6"], correct: 2,
      hint: "Panta tangentei în x este f′(x).",
      explanation: "f′(x) = 3x² − 2, deci f′(2) = 3 · 4 − 2 = 10.",
      practice: "Derivează un polinom și scrie ecuația tangentei într-un punct.",
    },
  ],
  informatica: [
    {
      topic: "Expresii C++", lesson: /operatori-aritmetici|expresii|operatori/, prompt: "Ce valoare are expresia 27 / 5 + 27 % 5 în C++?",
      options: ["7", "7,4", "5", "2"], correct: 0,
      hint: "Ambii operanzi sunt întregi. Operatorul % calculează restul.",
      explanation: "Împărțirea întreagă dă 5 și restul este 2. Suma este 7.",
      practice: "Folosește împărțirea întreagă și restul pentru a extrage cifrele unui număr.",
    },
    {
      topic: "Structuri repetitive", lesson: /structuri-repetitive|instructiunea-for|structura-repetitiva/, prompt: "Ce se afișează după executarea secvenței C++?\nint s = 0;\nfor (int i = 1; i <= 4; ++i) s += i;\ncout << s;",
      options: ["4", "10", "15", "8"], correct: 1,
      hint: "Adună succesiv valorile lui i, inclusiv 4.",
      explanation: "Variabila s acumulează 1 + 2 + 3 + 4 = 10.",
      practice: "Urmărește într-un tabel cum se modifică variabilele la fiecare iterație.",
    },
    {
      topic: "Vectori", lesson: /vectori|tablouri-unidimensionale/, prompt: "Pentru vectorul C++ int v[] = {2, 0, 3, 1}, cât este v[v[0]] + v[3]?",
      options: ["1", "2", "3", "4"], correct: 3,
      hint: "Indexarea începe de la 0. Calculează întâi indicele interior.",
      explanation: "v[0] = 2, deci v[v[0]] = v[2] = 3. Adaugi v[3] = 1 și obții 4.",
      practice: "Rezolvă exerciții cu indici compuși și verifică limitele vectorului.",
    },
  ],
}

export function isSubject(value: unknown): value is Subject {
  return subjects.some(subject => subject === value)
}

// Rebuild from known fields only. Browser storage and user metadata are editable.
export function parseResult(value: unknown): CheckResult | null {
  if (!value || typeof value !== "object") return null
  const { subject, answers, hints } = value as CheckResult
  if (!isSubject(subject) || !Array.isArray(answers) || !Array.isArray(hints) ||
      answers.length !== questions[subject].length || hints.length !== answers.length ||
      !questions[subject].every((q, i) => Number.isInteger(answers[i]) && answers[i] >= 0 &&
        answers[i] < q.options.length && typeof hints[i] === "boolean")) return null
  return { subject, answers, hints }
}

export function parsePlan(value: unknown): CheckPlan | null {
  const result = parseResult(value)
  if (!result) return null
  const { grade, goal } = value as CheckPlan
  if (!grades.includes(grade) || typeof goal !== "string" || !Object.hasOwn(goals, goal)) return null
  return { ...result, grade, goal }
}

export function planSteps(plan: CheckPlan) {
  return questions[plan.subject].map((q, i) => ({
    ...q, correctAnswer: q.correct === plan.answers[i],
    priority: q.correct !== plan.answers[i] ? 0 : plan.hints[i] ? 1 : 2,
  })).sort((a, b) => a.priority - b.priority)
}

export function readPendingResult() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(PLAN_KEY) ?? "null")
    const result = parseResult(draft)
    const startedAt = Number(draft?.startedAt)
    return result && Number.isSafeInteger(startedAt) ? { result, startedAt } : null
  } catch {
    return null
  }
}
