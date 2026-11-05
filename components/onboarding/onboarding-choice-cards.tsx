"use client"

import type { ReactNode } from "react"
import { motion, stagger, useReducedMotion } from "framer-motion"

const SPRING = { type: "spring" as const, visualDuration: 0.4, bounce: 0.32 }
const IDLE_GRADIENT = "linear-gradient(145deg, #d8dbe2 0%, #eef0f3 34%, #ffffff 68%)"
const IDLE_SHADOW = "0 12px 28px -20px rgba(15, 17, 21, 0.55)"
const IDLE_BORDER = "rgba(15, 17, 21, 0.06)"

export type OnboardingChoiceCard = {
  id: string
  label: string
  wash: string
  border: string
  shadow: string
  icon: ReactNode
}

const listVariants = {
  hidden: {},
  show: {
    transition: { delayChildren: stagger(0.07, { startDelay: 0.06 }) },
  },
}

const cardVariants = {
  hidden: { opacity: 0, y: 28, scale: 0.9 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, visualDuration: 0.48, bounce: 0.34 },
  },
}

const columnClassName = {
  2: "max-w-[520px] grid-cols-2",
  3: "max-w-[720px] grid-cols-3",
  4: "max-w-[920px] grid-cols-2 sm:grid-cols-4",
} as const

export function OnboardingChoiceCards({
  cards,
  selected,
  onSelect,
  ariaLabel,
  columns,
}: {
  cards: OnboardingChoiceCard[]
  selected: string | null
  onSelect: (id: string) => void
  ariaLabel: string
  columns: 2 | 3 | 4
}) {
  const reduceMotion = useReducedMotion()

  return (
    <motion.div
      role="group"
      aria-label={ariaLabel}
      className={`mx-auto grid w-full gap-3 sm:gap-5 ${columnClassName[columns]}`}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      variants={reduceMotion ? undefined : listVariants}
    >
      {cards.map((card) => {
        const isSelected = selected === card.id
        return (
          <motion.div
            key={card.id}
            variants={reduceMotion ? undefined : cardVariants}
            className={isSelected ? "relative z-10 min-w-0" : "relative z-0 min-w-0"}
          >
            <motion.button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(card.id)}
              initial={false}
              animate={{
                y: reduceMotion ? 0 : isSelected ? -6 : 0,
                scale: reduceMotion ? 1 : isSelected ? 1.035 : 1,
                borderColor: isSelected ? card.border : IDLE_BORDER,
                boxShadow: isSelected ? card.shadow : IDLE_SHADOW,
              }}
              whileHover={
                reduceMotion
                  ? undefined
                  : { y: isSelected ? -8 : -4, scale: isSelected ? 1.05 : 1.025 }
              }
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              transition={reduceMotion ? { duration: 0 } : SPRING}
              className="relative flex h-[156px] w-full flex-col items-center justify-center gap-2.5 overflow-hidden rounded-[22px] border bg-white px-2 text-[#111111] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] sm:h-[180px] sm:gap-3 sm:rounded-[28px] sm:px-3"
              style={{ backgroundImage: IDLE_GRADIENT }}
            >
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{ backgroundImage: card.wash }}
                initial={false}
                animate={{ opacity: isSelected ? 1 : 0 }}
                transition={reduceMotion ? { duration: 0 } : SPRING}
              />
              <motion.span
                className="relative flex items-center justify-center"
                initial={false}
                animate={
                  reduceMotion
                    ? { scale: 1, rotate: 0 }
                    : { scale: isSelected ? 1.1 : 1, rotate: isSelected ? -6 : 0 }
                }
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", visualDuration: 0.42, bounce: 0.46 }
                }
              >
                {card.icon}
              </motion.span>
              <span className="relative text-center text-[13px] font-semibold leading-tight sm:text-base">
                {card.label}
              </span>
            </motion.button>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
