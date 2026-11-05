"use client"

import {
  OnboardingChoiceCards,
  type OnboardingChoiceCard,
} from "@/components/onboarding/onboarding-choice-cards"

const GRADE_CARDS: OnboardingChoiceCard[] = [
  {
    id: "9",
    label: "Clasa a 9-a",
    wash: "linear-gradient(145deg, #60a5fa 0%, #dbeafe 42%, #ffffff 100%)",
    border: "#93c5fd",
    shadow: "0 18px 36px -18px rgba(37, 99, 235, 0.9)",
    icon: <BookIcon />,
  },
  {
    id: "10",
    label: "Clasa a 10-a",
    wash: "linear-gradient(145deg, #34d399 0%, #d1fae5 42%, #ffffff 100%)",
    border: "#6ee7b7",
    shadow: "0 18px 36px -18px rgba(5, 150, 105, 0.85)",
    icon: <PencilIcon />,
  },
  {
    id: "11",
    label: "Clasa a 11-a",
    wash: "linear-gradient(145deg, #fb923c 0%, #ffedd5 42%, #ffffff 100%)",
    border: "#fdba74",
    shadow: "0 18px 36px -18px rgba(234, 88, 12, 0.85)",
    icon: <BulbIcon />,
  },
  {
    id: "12",
    label: "Clasa a 12-a",
    wash: "linear-gradient(145deg, #a78bfa 0%, #ddd6fe 42%, #ffffff 100%)",
    border: "#c4b5fd",
    shadow: "0 18px 36px -18px rgba(124, 58, 237, 0.9)",
    icon: <CapIcon />,
  },
]

const GOAL_CARDS: OnboardingChoiceCard[] = [
  {
    id: "clasa",
    label: "Învăț pentru clasă",
    wash: "linear-gradient(145deg, #34d399 0%, #d1fae5 42%, #ffffff 100%)",
    border: "#6ee7b7",
    shadow: "0 18px 36px -18px rgba(5, 150, 105, 0.85)",
    icon: <ClassGoalIcon />,
  },
  {
    id: "bac",
    label: "Învăț pentru bac",
    wash: "linear-gradient(145deg, #f59e0b 0%, #fde68a 42%, #ffffff 100%)",
    border: "#fcd34d",
    shadow: "0 18px 36px -18px rgba(217, 119, 6, 0.9)",
    icon: <BacGoalIcon />,
  },
]

export function OnboardingGradeCards({
  selected,
  onSelect,
}: {
  selected: string | null
  onSelect: (grade: "9" | "10" | "11" | "12") => void
}) {
  return (
    <OnboardingChoiceCards
      cards={GRADE_CARDS}
      selected={selected}
      onSelect={(id) => onSelect(id as "9" | "10" | "11" | "12")}
      ariaLabel="Alege clasa"
      columns={4}
    />
  )
}

export function OnboardingGoalCards({
  selected,
  onSelect,
}: {
  selected: string | null
  onSelect: (goal: "clasa" | "bac") => void
}) {
  return (
    <OnboardingChoiceCards
      cards={GOAL_CARDS}
      selected={selected}
      onSelect={(id) => onSelect(id as "clasa" | "bac")}
      ariaLabel="De ce înveți"
      columns={2}
    />
  )
}

function BookIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <path d="M16 18h18c4 0 8 2 8 8v30c-4-4-8-5-12-5H16V18z" fill="#3b82f6" />
      <path d="M56 18H38c-4 0-8 2-8 8v30c4-4 8-5 12-5h14V18z" fill="#1d4ed8" />
      <path d="M22 28h10M22 34h8" stroke="#dbeafe" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <path d="M44 16l12 12-26 26H18V42L44 16z" fill="#10b981" />
      <path d="M40 20l12 12" stroke="#065f46" strokeWidth="2" />
      <path d="M18 54l8-2 2-8" fill="#6ee7b7" />
    </svg>
  )
}

function BulbIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <path d="M36 14c-10 0-16 8-16 16 0 6 3 10 7 13v5h18v-5c4-3 7-7 7-13 0-8-6-16-16-16z" fill="#fb923c" />
      <rect x="28" y="50" width="16" height="4" rx="2" fill="#ea580c" />
      <rect x="30" y="56" width="12" height="3" rx="1.5" fill="#fdba74" />
    </svg>
  )
}

function CapIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <path d="M8 32l28-12 28 12-28 12L8 32z" fill="#7c3aed" />
      <path d="M22 38v10c6 6 22 6 28 0V38" fill="none" stroke="#6d28d9" strokeWidth="3" />
      <path d="M58 34v14" stroke="#c4b5fd" strokeWidth="3" strokeLinecap="round" />
      <circle cx="58" cy="50" r="3" fill="#f59e0b" />
    </svg>
  )
}

function ClassGoalIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <rect x="16" y="14" width="40" height="46" rx="8" fill="#10b981" />
      <path d="M26 28h20M26 36h20M26 44h12" stroke="#ecfdf5" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

function BacGoalIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <circle cx="36" cy="32" r="16" fill="#f59e0b" />
      <circle cx="36" cy="32" r="8" fill="#fde68a" />
      <path d="M28 46l8 12 8-12" fill="#d97706" />
    </svg>
  )
}
