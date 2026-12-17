"use client"

import { useEffect } from "react"
import { rememberClassroom } from "@/lib/classrooms/recent-classroom"

export function RememberClassroomVisit({ userId, classroomId }: { userId: string; classroomId: string }) {
  useEffect(() => {
    rememberClassroom(userId, classroomId)
  }, [userId, classroomId])

  return null
}
