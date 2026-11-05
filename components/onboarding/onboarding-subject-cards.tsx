"use client"

import type { OnboardingSubjectId } from "@/lib/onboarding"
import {
  OnboardingChoiceCards,
  type OnboardingChoiceCard,
} from "@/components/onboarding/onboarding-choice-cards"

const SUBJECT_CARDS: OnboardingChoiceCard[] = [
  {
    id: "fizica",
    label: "Fizică",
    wash: "linear-gradient(145deg, #60a5fa 0%, #dbeafe 42%, #ffffff 100%)",
    border: "#93c5fd",
    shadow: "0 18px 36px -18px rgba(37, 99, 235, 0.9)",
    icon: <PhysicsIcon />,
  },
  {
    id: "matematica",
    label: "Matematică",
    wash: "linear-gradient(145deg, #f87171 0%, #fecaca 42%, #ffffff 100%)",
    border: "#fca5a5",
    shadow: "0 18px 36px -18px rgba(220, 38, 38, 0.85)",
    icon: <MathIcon />,
  },
  {
    id: "informatica",
    label: "Informatică",
    wash: "linear-gradient(145deg, #a78bfa 0%, #ddd6fe 42%, #ffffff 100%)",
    border: "#c4b5fd",
    shadow: "0 18px 36px -18px rgba(124, 58, 237, 0.9)",
    icon: <InformaticsIcon />,
  },
]

type SubjectCardId = "fizica" | "matematica" | "informatica"

export function OnboardingSubjectCards({
  selected,
  onSelect,
}: {
  selected: OnboardingSubjectId | null
  onSelect: (subject: SubjectCardId) => void
}) {
  return (
    <OnboardingChoiceCards
      cards={SUBJECT_CARDS}
      selected={selected}
      onSelect={(id) => onSelect(id as SubjectCardId)}
      ariaLabel="Alege materia"
      columns={3}
    />
  )
}

function PhysicsIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <ellipse cx="36" cy="36" rx="24" ry="10" fill="none" stroke="#1d4ed8" strokeWidth="3.2" transform="rotate(62 36 36)" />
      <ellipse cx="36" cy="36" rx="24" ry="10" fill="none" stroke="#60a5fa" strokeWidth="3.2" transform="rotate(-62 36 36)" />
      <ellipse cx="36" cy="36" rx="24" ry="10" fill="none" stroke="#2563eb" strokeWidth="3.2" />
      <circle cx="36" cy="36" r="7.5" fill="#1d4ed8" />
      <circle cx="33.2" cy="33.4" r="2.2" fill="#ffffff" opacity="0.85" />
      <circle cx="54" cy="26" r="3.2" fill="#38bdf8" />
    </svg>
  )
}

function MathIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <rect x="10" y="12" width="52" height="48" rx="12" fill="#ffe4e6" stroke="#fda4af" strokeWidth="1.5" />
      <path d="M22 24h28M22 34h28M22 44h28M28 18v36M40 18v36" stroke="#fecaca" strokeWidth="1.4" />
      <path d="M20 46c6-2 8-10 14-14 5-3.2 8-3 12-8" fill="none" stroke="#ef4444" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M43 20l5.2 4.2L42.5 28" fill="none" stroke="#dc2626" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function InformaticsIcon() {
  return (
    <svg viewBox="0 0 72 72" className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden>
      <rect x="12" y="14" width="48" height="40" rx="12" fill="#7c3aed" />
      <rect x="18" y="22" width="36" height="22" rx="6" fill="#2e1064" />
      <circle cx="24" cy="20" r="1.5" fill="#f5d0fe" />
      <circle cx="29" cy="20" r="1.5" fill="#ddd6fe" />
      <path d="M24 30h10M24 36h16" stroke="#c4b5fd" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M40 29l4 4-4 4" fill="none" stroke="#f0abfc" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="28" y="54" width="16" height="3.5" rx="1.5" fill="#6d28d9" />
    </svg>
  )
}
