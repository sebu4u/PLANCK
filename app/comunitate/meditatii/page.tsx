import { StudentSettings, SessionMaterial } from "./settings"
import { StudentRefresh } from "./student-refresh"
import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { bucket, identity, path, roster, loadEntries, type Entry } from "./data"
import { CreateEntry, FileField, Form } from "./forms"
import { labels } from "./labels"

const card = "rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5"
const dayLabel = (day:string) => new Date(day+"T12:00:00Z").toLocaleDateString("ro-RO",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})
function shift(day:string,n:number){const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}

export default async function Tutoring({searchParams}:{searchParams:Promise<{week?:string,student?:string}>}) {
  const ctx = await identity()
  const {admin,db,user} = ctx
  const students = await roster(ctx)
  const params = await searchParams
  const selected = students.find(s=>s.id===params.student) ?? (!admin ? students[0] : undefined)
  const ids = students.map(s=>s.id)
  const today = new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Bucharest"})
  const requested = params.week ?? ""
  const date = /^20\d\d-\d\d-\d\d$/.test(requested) && Number.isFinite(Date.parse(requested+"T12:00Z")) ? requested : today
  const monday = shift(date,-((new Date(date+"T12:00Z").getUTCDay()+6)%7))
  const groups = [...new Set(students.flatMap(s=>s.group_name?[s.group_name]:[]))]
  const {entries, responses} = await loadEntries(ctx, ids)
  const visible = selected ? entries.filter(e=>e.students.includes(selected.id)) : entries
  const week = Array.from({length:7},(_,i)=>shift(monday,i))
  const sessions = visible.filter(e=>e.kind==="session" && week.includes(e.day)).sort((a,b)=>(a.hour??"").localeCompare(b.hour??""))
  const records = visible.filter(e=>e.kind!=="session")
  const keys = [...new Set([...records,...sessions].flatMap(e=>e.attachment?[e.attachment]:[]).concat(responses.flatMap(r=>r.attachment?[r.attachment]:[])))]
  const signed = new Map<string,string>()
  if(keys.length){
    const {data,error}=await db.storage.from(bucket).createSignedUrls(keys,3600)
    if(error) throw error
    for(const f of data ?? []) if(f.path && f.signedUrl) signed.set(f.path,f.signedUrl)
  }
  const url=(week:string,id=selected?.id)=>path+"?"+new URLSearchParams({week,...(id?{student:id}:{})})
  const file=(key:string|null)=>key && signed.has(key) && <a className="text-violet-700 underline" href={signed.get(key)}>Deschide fișierul</a>
  function activity(e:Entry){
    const recipients=students.filter(s=>e.students.includes(s.id) && (!selected || s.id===selected.id))
    return <article id={"session-"+e.id} key={e.id} style={{scrollMarginTop:100}} className="space-y-2 border-t border-zinc-200 py-3 text-sm">
      <p className="text-zinc-500">{labels[e.kind]} · {e.hour?e.hour.slice(0,5):dayLabel(e.day)}</p>
      <h3 className="font-semibold">{e.title}{e.grade!==null && " · "+e.grade.toLocaleString("ro-RO")}</h3>
      {admin && <p>{recipients.map(s=>s.name).join(", ")}</p>}
      {e.details && <p className="whitespace-pre-wrap">{e.details}</p>}{e.link && <a className="mr-3 text-violet-700 underline" href={e.link}>Deschide resursa</a>}{file(e.attachment)}
      {admin && e.kind==="session" && <SessionMaterial id={e.id} today={today}/>}
      {admin && e.kind==="session" && <details><summary>Mută ședința</summary><Form op="move" entry={e.id}><label>Data<input name="day" type="date" defaultValue={e.day} required/></label><label>Ora<input name="hour" type="time" defaultValue={e.hour?.slice(0,5)} required/></label></Form></details>}
      {admin && e.grade!==null && <details><summary>Modifică nota</summary><Form op="grade" entry={e.id}><label>Nota<input type="number" name="grade" defaultValue={e.grade} min="1" max="10" step=".01" required/></label></Form></details>}
      {["homework","session"].includes(e.kind) && recipients.map(s=>{
        const r=responses.find(r=>r.student_id===s.id && r.entry_id===e.id)
        return <div key={s.id} className="space-y-1">
          {r && <p><strong>{admin?s.name+" · ":""}{r.status}</strong> {r.message} {file(r.attachment)} {r.feedback && <span>Observații profesor · {r.feedback}</span>}</p>}
          {admin && e.kind==="homework" && <details><summary>Verifică tema · {s.name}</summary><Form op="review" entry={e.id} student={s.id}><label>Observații<textarea name="feedback" defaultValue={r?.feedback??""}/></label></Form></details>}
          {!admin && e.kind==="homework" && <details><summary>Trimite rezolvarea sau întrebările</summary><Form op="Predată" entry={e.id} student={s.id} button="Predă tema"><label>Ce ai rezolvat? Unde te-ai blocat?<textarea name="message"/></label><FileField/></Form></details>}
          {!admin && e.kind==="session" && <><Form op="Confirmat" entry={e.id} student={s.id} button="Confirmă prezența"/><details><summary>Cere reprogramare</summary><Form op="Reprogramare" entry={e.id} student={s.id} button="Trimite cererea"><label>Când ai putea veni?<input name="message" required/></label></Form></details></>}
        </div>
      })}
    </article>
  }
  return <><Navigation/>{!admin && <StudentRefresh/>}<main className="mx-auto max-w-6xl space-y-5 px-4 pb-32 pt-24 text-zinc-900 [&_label]:block [&_label]:text-sm [&_input]:block [&_select]:block [&_textarea]:block [&_textarea]:w-full [&_input]:max-w-full [&_input]:rounded-lg [&_select]:rounded-lg [&_textarea]:rounded-lg [&_input]:border [&_select]:border [&_textarea]:border [&_input]:p-2 [&_select]:p-2 [&_textarea]:p-2 [&_summary]:cursor-pointer">
    <Link href="/comunitate" className="text-sm text-violet-700">← Comunitate</Link>
    <h1 className="text-3xl font-semibold">{admin?"Elevii mei":"Pregătirea mea"}</h1>
    {admin && <section className={card}><details open={!students.length}><summary className="font-semibold">Adaugă elev</summary><Form op="student" button="Adaugă elev"><label>Nume<input name="name" required/></label><label>E-mail PLANCK<input name="email" type="email" required/></label><label>Clasa<input name="school_grade" placeholder="a XII-a"/></label><label>Grupă (opțional)<input name="group" list="groups"/></label></Form></details>
    <datalist id="groups">{groups.map(g=><option key={g}>{g}</option>)}</datalist>
    {students.length>0 && <details><summary className="mt-3 font-semibold">Adaugă ședință, temă, material sau evaluare</summary><CreateEntry students={students} groups={groups} today={today}/></details>}</section>}
    {students.length>0 && <><nav aria-label="Fișe elevi" className="flex flex-wrap gap-2">
      {admin && <Link className="rounded-full border px-3 py-1" href={path}>Toți elevii</Link>}
      {students.map(s=><Link className={"rounded-full border px-3 py-1 "+(selected?.id===s.id?"bg-violet-100":"")} key={s.id} href={url(monday,s.id)}>{s.name}</Link>)}</nav>
    {selected && <section className={card}><h2 className="text-xl font-semibold">{selected.name}</h2><p>{selected.group_name?"Grupa "+selected.group_name:"Pregătire individuală"}</p>
      {admin && <StudentSettings key={selected.id} student={selected}/>}
      {admin && <details><summary>Modifică clasa și grupa</summary><Form op="group" student={selected.id}><label>Clasa<input name="school_grade" defaultValue={selected.school_grade??""}/></label><label>Grupă<input name="group" list="groups" defaultValue={selected.group_name??""}/></label></Form></details>}
      <div className="mt-3 grid grid-cols-2 gap-3">{(["exam","estimate"] as const).map(k=>{const e=records.find(e=>e.kind===k && e.day<=today);return <div key={k} className="rounded-xl bg-violet-50 p-3"><p>{k==="exam"?"Ultima simulare":"Nivel estimat"}</p><strong className="text-2xl">{e?.grade?.toLocaleString("ro-RO")??"—"}</strong>{e && <p>{dayLabel(e.day)}</p>}</div>})}</div></section>}
    <section className={card}><header className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Calendarul meditațiilor</h2><nav className="flex gap-3 text-sm text-violet-700"><Link href={url(shift(monday,-7))}>← Anterior</Link><Link href={url(today)}>Azi</Link><Link href={url(shift(monday,7))}>Următor →</Link></nav></header>
    <p className="my-2 text-sm text-zinc-500">{dayLabel(monday)} – {dayLabel(week[6])} · Ora Bucureștiului</p>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{week.map((d,i)=><div key={d} className="min-w-0 rounded-xl bg-zinc-50 p-3"><h3 className="font-medium">{["Luni","Marți","Miercuri","Joi","Vineri","Sâmbătă","Duminică"][i]} · {d.slice(8)}</h3>{sessions.filter(e=>e.day===d).map(activity)}{!sessions.some(e=>e.day===d)&&<small>Liber</small>}</div>)}</div></section>
    {(["homework","material","progress"] as const).map(k=>{const items=records.filter(e=>k==="progress"?e.grade!==null:e.kind===k);return <section className={card} key={k}><h2 className="text-xl font-semibold">{k==="homework"?"Teme":k==="material"?"Materiale":"Istoric simulări și nivel estimat"}</h2>{items.length?items.map(activity):<p className="mt-2 text-sm text-zinc-500">Nicio înregistrare.</p>}</section>})}</>}
    {!admin && !students.length && <p>Fișa de pregătire apare după ce profesorul te adaugă cu adresa de e-mail confirmată a contului tău.</p>}
  </main></>
}
