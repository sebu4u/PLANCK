"use client"

import { useActionState, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CLASSROOM_GRADE_LABELS, CLASSROOM_GRADE_LEVELS } from "@/lib/classrooms/constants"
import { submitPhysicsTutoringRequest, type TutoringRequestState } from "./actions"

const initialState: TutoringRequestState = { status: "idle" }

export function TutoringForm() {
  const [state, submit, pending] = useActionState(submitPhysicsTutoringRequest, initialState)

  const [fullName, setFullName] = useState("")
  const [grade, setGrade] = useState("")
  const [phone, setPhone] = useState("")

  if (state.status === "success") {
    return <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{state.message}</p>
  }

  return (
    <form action={submit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="tutoring-name">Nume</Label>
        <Input id="tutoring-name" name="fullName" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={100} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tutoring-grade">Clasă</Label>
        <select
          id="tutoring-grade"
          name="grade"
          required
          value={grade}
          onChange={(event) => setGrade(event.target.value)}
          className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-violet-500"
        >
          <option value="" disabled>Alege clasa</option>
          {CLASSROOM_GRADE_LEVELS.map((grade) => (
            <option key={grade} value={grade}>{CLASSROOM_GRADE_LABELS[grade]}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tutoring-phone">Număr de telefon</Label>
        <Input id="tutoring-phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required maxLength={30} />
      </div>
      {state.status === "error" ? <p role="alert" className="text-sm text-red-700">{state.message}</p> : null}
      <Button type="submit" disabled={pending} className="w-full bg-violet-600 text-white hover:bg-violet-700">
        {pending ? "Se trimite…" : "Trimite cererea"}
      </Button>
    </form>
  )
}
