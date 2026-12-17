"use client"
import { useActionState, useState, type ReactNode } from "react"
import { MaterialFields } from "./material-fields"
import { labels } from "./labels"
import { save } from "./actions"
import type { Student } from "./data"

export function Form({op,children,button="Salvează",entry,student,onSaved}:{onSaved?:()=>void,op:string,children?:ReactNode,button?:string,entry?:string,student?:string}) {
  const [message,action,pending] = useActionState(async (previous: string, data: FormData) => {
    const result = await save(previous, data)
    if (result === "Salvat.") onSaved?.()
    return result
  }, "")
  return <form action={action} className="my-2 flex flex-wrap items-end gap-2">
    {Object.entries({op,entry,student}).map(([name,value])=>value && <input key={name} type="hidden" name={name} value={value}/>)}
    {children}<button disabled={pending} className="rounded-lg bg-violet-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{pending?"Se salvează…":button}</button>
    <span role="status" className="text-sm">{message}</span>
  </form>
}
export function FileField(){return <label>PDF sau imagine · max. 4 MB<input name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp"/></label>}
export function CreateEntry({students,groups,today,initialKind="session",hour,onSaved}:{students:Student[],groups:string[],today:string,initialKind?:string,hour?:string,onSaved?:()=>void}) {
  const [kind,setKind] = useState(initialKind)
  const graded = kind==="exam" || kind==="estimate"
  return <Form onSaved={onSaved} op="create" button="Adaugă în fișă">
    {onSaved ? <input type="hidden" name="kind" value={kind}/> : <label>Tip<select name="kind" value={kind} onChange={e=>setKind(e.target.value)}>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>}
    <label>Destinatar<select name="target" required defaultValue=""><option disabled value="">Alege…</option>
      {students.map(s=><option key={s.id} value={"s:"+s.id}>{s.name}</option>)}
      {!graded && groups.map(g=><option key={g} value={"g:"+g}>Grupa {g}</option>)}</select></label>
    <label>{kind==="session"?"Lecția":"Titlu"}<input name="title" required placeholder={graded?"De exemplu, mecanică":"Capitol sau exerciții"}/></label>
    <label>{kind==="homework"?"Termen":"Data"}<input name="day" type="date" defaultValue={today} required/></label>
    {kind==="session" && <><label>Ora Bucureștiului<input type="time" name="hour" defaultValue={hour} required/></label><label>Număr de ședințe săptămânale<input type="number" min="1" max="52" defaultValue="1" name="weeks" required/></label></>}
    {kind==="material" && <MaterialFields/>}
    {graded && <label>Nota<input type="number" name="grade" min="1" max="10" step=".01" required/></label>}
    <label className="w-full">Instrucțiuni sau observații<textarea name="details" rows={2}/></label>
    <label>{kind==="session"?"Google Meet sau resursă pentru ședință":"Link către resursă"}<input name="link" type="url" placeholder="https://"/></label><FileField/>
  </Form>
}
