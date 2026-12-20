import assert from "node:assert/strict"
import { test } from "node:test"
import {
  canContinue, classes, admissions, dailyOptions, initialAnswers, firstWeek, readDraft, stepNames, targetFeedback,
} from "../lib/physics-onboarding.ts"
import { renewalReminder, renewalWindow } from "../lib/subscription-reminders.ts"
import { parseAllowedCheckoutPath, buildCheckoutCancelUrl } from "../lib/stripe-checkout-paths.ts"

const answers = { ...initialAnswers, name: "Alex", exam: "bac" }

test("Exam details are required only for class and admission", () => {
  assert.equal(canContinue(1, { ...answers, name: "  a " }), false)
  assert.equal(canContinue(2, initialAnswers), false)
  assert.equal(canContinue(2, answers), true)
  for (const [exam, key, values] of [["admitere", "admission", admissions], ["clasa", "school", classes]]) {
    assert.equal(canContinue(2, { ...answers, exam }), false)
    for (const value of values) assert.equal(canContinue(2, { ...answers, exam, [key]: value }), true)
  }
})

test("All eleven steps survive reload, invalid responses cannot bypass the form", () => {
  assert.equal(stepNames.length, 11)
  for (let step = 1; step <= 11; step++) {
    const draft = { step, answers, freeSignup: step === 11 }
    assert.deepEqual(readDraft(JSON.stringify(draft)), draft)
  }
  for (const bad of [{ exam: null }, { current: 11 }, { target: 5 }, { minutes: "0" }, { mood: -1 }, { name: "" }]) {
    assert.equal(readDraft(JSON.stringify({ step: 11, answers: { ...answers, ...bad } })).step, 1)
  }
  assert.equal(readDraft("garbage").step, 1)
})

test("Pacing reacts to both grades and available time", () => {
  assert.deepEqual(dailyOptions.map(minutes => targetFeedback({ ...answers, minutes }).label),
    ["Ambițios", "Posibil cu efort", "Realist"])
  assert.equal(targetFeedback({ ...answers, current: 8.5 }).label, "Realist")
  assert.equal(targetFeedback({ ...answers, target: 10 }).label, "Ambițios")
  assert.equal(targetFeedback({ ...answers, current: 10, target: 10 }).label, "Consolidare")
})

test("Week incorporates study preferences", () => {
  const week = firstWeek({ ...answers, exam: "admitere", minutes: "60", mood: 0 })
  assert.equal(week.length, 7)
  assert.match(week[2], /fără cronometru/)
  assert.match(week[3], /5 probleme/)
  assert.match(week[4], /admitere/)
  assert.match(firstWeek(answers)[4], /BAC/)
})

test("Cancel can return to the diagnostic on PLANCK only", () => {
  assert.equal(parseAllowedCheckoutPath("/test-initial"), "/test-initial")
  assert.equal(buildCheckoutCancelUrl("https://example.org", "/test-initial"), "https://example.org/test-initial?checkout=canceled")
  assert.equal(parseAllowedCheckoutPath("//bad.example/test-initial"), null)
})

const window = renewalWindow(new Date("2026-12-20T08:13:00Z"))
const sub = {
  status: "trialing", livemode: true, trial_end: window.gte, metadata: { campaign: "onboarding_trial" },
  collection_method: "charge_automatically", items: { data: [{ current_period_end: window.gte + 30 }] },
  customer: { email: "student@example.invalid" },
}
const message = patch => renewalReminder({ ...sub, ...patch }, window, "https://example.org/")

test("Consecutive reminder runs cover all seconds once and exclude cancellations", () => {
  assert.equal(window.lt, renewalWindow(new Date("2026-12-21T08:01:00Z")).gte)
  assert.match(message({}).subject, /gratuită/)
  assert.match(message({ status: "active" }).subject, /plată/)
  assert.match(message({}).text, /https:\/\/example.org\/pricing/)
  for (const skip of [
    { status: "canceled" }, { status: "past_due" }, { metadata: {} }, { cancel_at_period_end: true },
    { cancel_at: window.gte }, { pause_collection: {} }, { livemode: false }, { trial_end: window.lt },
    { trial_end: window.gte - 1 }, { collection_method: "send_invoice" },
  ]) assert.equal(message(skip), null)
})
