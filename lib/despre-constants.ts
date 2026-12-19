import { PLATFORM_STATS } from "@/lib/platform-marketing"

export const platformStats = [
  { label: "Utilizatori activi", value: PLATFORM_STATS.activeUsers },
  { label: "Grile rezolvate", value: PLATFORM_STATS.quizCount },
  { label: "Probleme explicate video", value: PLATFORM_STATS.videoSolutions },
  { label: "Lecții video", value: PLATFORM_STATS.videoLessons },
] as const

// Used by the two standalone landing pages.
export const teamMembers = [
  {
    name: "Mițurcă Sebastian",
    badge: "Premiant Olimpiada Națională de Fizică",
  },
] as const
