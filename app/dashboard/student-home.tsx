import { TextReview } from "@/components/physics-text/review"
import { StudentMonth } from "./student-month"
import Link from "next/link"
import { BookOpen, CalendarDays, ClipboardList, FileText, GraduationCap, History, Home, NotebookPen, Paperclip, Sparkles, TrendingUp, Video, Timer, ChartColumn } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Navigation } from "@/components/navigation"
import { CLASSROOM_COVER_FILENAMES, classroomCoverPublicPath } from "@/lib/classrooms/cover-images"
import { bucket, identity, loadEntries, roster, type Entry } from "@/app/comunitate/meditatii/data"
import { FileField, Form } from "@/app/comunitate/meditatii/forms"
import { StudentRefresh } from "@/app/comunitate/meditatii/student-refresh"
import { GradeHistory, grade, shortDate } from "./student-progress"

const tabs = [
  ["home","Acasă",Home], ["tasks","Temele mele",ClipboardList], ["files","Materiale",FileText],
  ["exams","Simulări",GraduationCap], ["progress","Progres",TrendingUp], ["calendar","Calendar",CalendarDays],
  ["journal","Jurnalul ședințelor",History], ["mistakes","Caiet de greșeli",NotebookPen], ["report","Raport lunar",ChartColumn],
] as const
const covers = CLASSROOM_COVER_FILENAMES.filter(name => name.endsWith(".webp"))
const descriptions = {
  home: "Următoarea meditație",
  tasks: "Termene și feedback",
  files: "Fișe și resurse",
  exams: "Rezultate și observații",
  progress: "Note și capitole",
  calendar: "Ședințe programate",
  journal: "Lecții și notițe",
  mistakes: "Probleme de reluat",
  report: "Activitatea lunii",
  insight: "Ajutor la rezolvare",
}
const navigation = [...tabs, ["insight", "Insight AI", Sparkles]] as const

const panel = "rounded-2xl shadow-[0_4px_14px_rgba(28,25,23,0.09)] border border-zinc-200 bg-white p-4 sm:p-5"
const zone = "Europe/Bucharest"
const monthName = (month:string) => new Date(month+"-01T12:00Z").toLocaleDateString("ro-RO",{month:"long",year:"numeric"})
type Filters = {tab?:string, month?:string, chapter?:string, type?:string}

export async function StudentHome(filters: Filters) {
  const ctx = await identity("/dashboard")
  if (ctx.admin) return null
  const students = await roster(ctx).catch(error => {
    if (error.message?.startsWith("Missing NEXT_PUBLIC_SUPABASE_URL") || error.code==="PGRST205" || error.code==="42P01") return []
    throw error
  })
  if (!students.length) return null
  const {db,user} = ctx
  const tab = filters.tab === "recapitulare" ? "mistakes" : tabs.find(t=>t[0]===filters.tab)?.[0] ?? "home"
  const home = tab==="home"
  const now = new Date()
  const today = now.toLocaleDateString("sv-SE",{timeZone:zone})
  const time = now.toLocaleTimeString("en-GB",{timeZone:zone}).slice(0,5)
  const clock = Date.parse(today+"T"+time+"Z")
  const bacDays = (Date.parse("2027-06-17")-Date.parse(today))/86400000
  const { entries, responses } = await loadEntries(ctx,students.map(s=>s.id))
  const student = (e:Entry) => students.find(s=>e.students.includes(s.id))!
  const response = (e:Entry) => responses.find(r=>r.entry_id===e.id && r.student_id===student(e).id)
  const start = (e:Entry) => Date.parse(e.day+"T"+e.hour?.slice(0,5)+"Z")
  const sessions = entries.filter(e=>e.kind==="session" && e.hour).sort((a,b)=>start(a)-start(b))
  const upcoming = sessions.filter(e=>start(e)+7200000>clock)
  const next = upcoming[0]
  const history = sessions.filter(e=>start(e)+7200000<=clock).reverse()
  const tasks = entries.filter(e=>e.kind==="homework")
  const open = tasks.filter(e=>!response(e)).reverse()
  const materials = entries.filter(e=>e.kind==="material" || (e.kind==="session" && e.attachment))
  const scores = entries.filter(e=>e.grade!==null && e.day<=today)
  const chapters = students.flatMap(s=>Object.entries(s.study_plan ?? {}))
  const {data:profile} = await db.from("profiles").select("onboarding_target_grade").eq("user_id",user.id).maybeSingle()
  const keys = [...new Set([...entries,...responses].flatMap(e=>e.attachment?[e.attachment]:[]))]
  const urls = new Map<string,string>()
  if (keys.length) {
    const {data} = await db.storage.from(bucket).createSignedUrls(keys,3600)
    for (const item of data ?? []) if (item.path && item.signedUrl) urls.set(item.path,item.signedUrl)
  }
  function file(key:string|null) {
    if (!key) return null
    return urls.has(key) ? <a href={urls.get(key)} className="inline-flex items-center gap-1 font-medium text-violet-700"><Paperclip size={15}/> Deschide fișierul</a> : <span>Fișier indisponibil momentan</span>
  }
  function resources(e:Entry) {
    return <div className="flex flex-wrap gap-3 text-sm">
      {file(e.attachment)}
      {e.link && !e.link.startsWith("https://meet.google.com/") && <a className="text-violet-700 underline" href={e.link}>Deschide resursa</a>}
    </div>
  }
  function material(e:Entry) {
    const session = sessions.find(s=>s.id===e.session_id)
    return <article key={e.id} className="space-y-1 border-t py-3 text-sm">
      <p className="text-xs text-zinc-500">{[shortDate(e.day),e.material_type,e.chapter,session?.title].filter(Boolean).join(" · ")}</p>
      <h3 className="font-semibold">{e.title}</h3>
      <p className="whitespace-pre-wrap">{e.details}</p>{resources(e)}
    </article>
  }
  function homework(e:Entry) {
    const r = response(e)
    const late = !r && e.day<today
    return <details key={e.id} id={"task-"+e.id} className="scroll-mt-24 border-t py-3 text-sm">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
        <span><strong className="block">{e.title}</strong><span className="text-xs text-zinc-500">Termen · {shortDate(e.day)}</span></span>
        <span className={"rounded-full px-3 py-1 text-xs "+(late?"bg-red-50 text-red-700":r?.status==="Verificată"?"bg-emerald-50 text-emerald-700":r?"bg-blue-50 text-blue-700":"bg-amber-50 text-amber-800")}>{r?.status ?? (late?"Termen depășit":"De rezolvat")}</span>
      </summary>
      <p className="my-2 whitespace-pre-wrap">{e.details}</p>{resources(e)}
      {r && <div className="my-2 rounded-xl bg-zinc-50 p-3">{r.message} {file(r.attachment)}{r.feedback && <p className="mt-2"><strong>Feedback · </strong>{r.feedback}</p>}</div>}
      {!r && <Form op="Predată" entry={e.id} student={student(e).id} button="Predă tema">
        <label className="w-full">Rezolvare sau întrebări<textarea name="message" rows={3}/></label><FileField/>
      </Form>}
    </details>
  }
  function meeting(e:Entry) {
    const person = student(e)
    const meet = e.link?.startsWith("https://meet.google.com/") ? e.link : person.meet_url
    const delay = Math.round((start(e)-clock)/60000)
    const status = response(e)?.status
    const cover = classroomCoverPublicPath(covers[parseInt(e.id.slice(0,2),16) % covers.length])
    const dateLabel = new Date(e.day+"T12:00Z").toLocaleDateString("ro-RO", {
      weekday:"long", day:"numeric", month:"long", timeZone:zone,
    })
    const sessionMaterials = materials.filter(m=>m.session_id===e.id)
    const meetLink = meet && (
      <a className="relative z-10 inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-violet-50"
        target="_blank" rel="noreferrer" href={meet}>
        <Video size={17}/>Intră pe Google Meet
      </a>
    )
    return <Sheet key={e.id}>
      <section className={panel+" relative isolate overflow-hidden !p-0"}>
        <div className="flex min-h-52 flex-col justify-between gap-5 bg-cover bg-center p-5 text-white sm:p-7"
          style={{backgroundImage:"linear-gradient(100deg,rgba(17,12,43,.78),rgba(22,16,50,.16)),url("+cover+")"}}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2"><CalendarDays size={17}/>{delay<=0?"Ședință în curs":e===next?"Următoarea meditație":"Meditație"}</span>
            {delay>0 && <span className="rounded-full bg-black/55 px-3 py-1">În {delay>=1440?Math.floor(delay/1440)+" zile ":""}{Math.floor(delay%1440/60)} h {delay%60} min</span>}
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{e.title}</h2>
            <p className="mt-1">{dateLabel} · {e.hour?.slice(0,5)} · 2 ore</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {meetLink}
            <SheetTrigger aria-label={"Detalii meditație · "+e.title}
              className="cursor-pointer rounded-full bg-black/35 px-4 py-2 text-sm font-semibold after:absolute after:inset-0 hover:bg-black/50 focus-visible:after:ring-4 focus-visible:after:ring-inset focus-visible:after:ring-violet-300">
              Detalii →
            </SheetTrigger>
          </div>
        </div>
      </section>
      <SheetContent side="right" overlayClassName="!z-[400] bg-black/30"
        className="!z-[401] w-full overflow-y-auto overscroll-contain break-words bg-white text-zinc-900 sm:max-w-md [&_input]:mt-2 [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:p-2">
        <SheetTitle className="pr-8 text-2xl font-semibold">{e.title}</SheetTitle>
        <SheetDescription className="mt-2">{dateLabel} · {e.hour?.slice(0,5)} · 2 ore</SheetDescription>
        <div className="mt-5 space-y-5 text-sm">
          {meet && <div className="rounded-2xl bg-violet-50 p-4">
            {meetLink}
            <p className="mt-2 break-all text-xs text-violet-800">{meet}</p>
          </div>}
          {e.details && <p className="whitespace-pre-wrap">{e.details}</p>}
          <div>
            <h3 className="mb-2 flex items-center gap-2 font-semibold"><Paperclip size={16}/>Materialele ședinței</h3>
            {resources(e)}
            {sessionMaterials.map(material)}
            {!sessionMaterials.length && !e.attachment && (!e.link || e.link===meet) &&
              <p className="text-zinc-500">Nu ai încă materiale pentru această ședință.</p>}
          </div>
        <div className="flex flex-wrap items-center gap-x-4">
          {status && <strong className="text-violet-700">{status==="Reprogramare"?"Reprogramare cerută":status}</strong>}
          {delay>0 && status!=="Confirmat" && <Form op="Confirmat" entry={e.id} student={person.id} button="Confirmă prezența"/>}
          {delay>0 && <details><summary className="cursor-pointer">Cere reprogramare</summary>
            <Form op="Reprogramare" entry={e.id} student={person.id} button="Trimite"><label>Propune o dată și o oră<input required name="message"/></label></Form>
          </details>}
        </div>
        </div>
      </SheetContent>
    </Sheet>
  }
  const months = [...new Set([today.slice(0,7),...entries.filter(e=>e.day<=today).map(e=>e.day.slice(0,7))])]
  const month = months.find(m=>m===filters.month) ?? months[0]
  const inMonth = (e:Entry) => e.day.startsWith(month)
  const monthly = scores.filter(inMonth)
  const monthlyGrades = monthly.filter(e=>e.kind==="estimate")
  const mistakes = tab==="mistakes" ? await db.from("tutor_mistakes").select("*").eq("account_id",user.id).order("created_at",{ascending:false}) : null
  const filtered = materials.filter(e=>(!filters.chapter || e.chapter===filters.chapter) && (!filters.type || e.material_type===filters.type))
  const taskList = home ? open.slice(0,3) : [...open,...tasks.filter(response)]
  const feedback = tasks.filter(e=>response(e)?.feedback)
  const agenda = [
    ...sessions.map(e=>({
      day:e.day,
      title:e.hour?.slice(0,5)+" · "+e.title,
      url:"/comunitate/meditatii?week="+e.day+"&student="+student(e).id+"#session-"+e.id,
    })),
    ...tasks.map(e=>({day:e.day,title:"Temă · "+e.title,url:"/dashboard?tab=tasks#task-"+e.id})),
  ]
  const heading = (title:string, destination:string) => <div className="mb-3 flex items-center justify-between gap-2">
    <h2 className="font-semibold">{title}</h2>{home && <Link className="text-sm text-violet-700" href={"?tab="+destination}>Vezi toate →</Link>}
  </div>
  return <>
    <Navigation disableShadow/><StudentRefresh/>
    <main className="relative h-dvh overflow-hidden bg-white pt-14 text-zinc-900 burger:pt-16 [&_input]:block [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:p-2 [&_textarea]:block [&_textarea]:w-full [&_textarea]:rounded-lg [&_textarea]:border [&_textarea]:p-2 [&_label]:max-w-full [&_summary]:cursor-pointer">
      <div className="flex h-full min-h-0 flex-col lg:flex-row">
        <aside className="shrink-0 bg-white lg:fixed lg:bottom-0 lg:left-0 lg:top-16 lg:z-30 lg:flex lg:w-[260px] lg:flex-col">
          <div className="catalog-sidebar-scroll min-h-0 flex-1 overflow-auto p-2 lg:px-4 lg:py-5">
            <nav aria-label="Pregătire" className="flex gap-1 lg:block lg:space-y-1">
              <p className="mb-4 hidden text-xs font-semibold uppercase tracking-[0.18em] text-[#2c2f33]/55 lg:block">
                Navigare
              </p>
              {navigation.map(([id,title,Icon]) => {
                const active = tab === id
                return (
                  <Link key={id} href={id === "insight" ? "/insight/chat" : "?tab="+id}
                    aria-current={active ? "page" : undefined}
                    className={"flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left transition-colors lg:w-full lg:gap-3 lg:py-3 " +
                      (active ? "bg-[#f5f4f2] text-[#0b0c0f]" : "text-[#2c2f33]/80 hover:bg-[#faf9f7] hover:text-[#0b0c0f]")}>
                    <span className={"inline-flex shrink-0 items-center justify-center rounded-lg lg:size-9 " +
                      (active ? "lg:bg-white" : "lg:bg-[#f5f4f2] lg:text-[#2c2f33]")}>
                      <Icon className="size-4"/>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        {title}
                        {id==="tasks" && open.length>0 && (
                          <span className="inline-flex min-w-5 justify-center rounded-full bg-[#0b0c0f] px-1.5 py-0.5 text-[10px] font-bold text-white">{open.length}</span>
                        )}
                      </span>
                      <span className="hidden truncate text-xs text-[#2c2f33]/60 lg:block">{descriptions[id]}</span>
                    </span>
                  </Link>
                )
              })}
            </nav>
          </div>
        </aside>
        <div className="relative min-h-0 min-w-0 flex-1 lg:ml-[260px] lg:h-full">
          <div className="absolute inset-0 overflow-hidden bg-[#f5f4f2] lg:inset-[3px] lg:rounded-xl">
            <div key={tab} className="catalog-problems-scroll mobile-bottom-nav-pad h-full overflow-y-auto burger:pb-12">
              <div className="mx-auto max-w-[1290px] p-4 sm:p-6 xl:p-8">
          <h1 className="mb-5 text-2xl font-semibold tracking-tight">{home?"Pregătirea mea":tabs.find(t=>t[0]===tab)?.[1]}</h1>
          <div className="grid items-start gap-5 break-words xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-5">
              {(home || tab==="calendar") && (next ? (home?[next]:upcoming).map(meeting) : <p className={panel}>Nu ai meditații programate.</p>)}
              {(home || tab==="tasks") && <section className={panel}>{heading("Teme"+(open.length?" · "+open.length:""),"tasks")}{taskList.length ? taskList.map(homework) : <p className="text-sm text-zinc-500">Nu ai teme în așteptare.</p>}</section>}
              {home && <div className="xl:hidden"><GradeHistory scores={scores} target={profile?.onboarding_target_grade}/></div>}
              {home && feedback.length>0 && <section className={panel}>{heading("Feedback de la profesor","tasks")}{feedback.slice(0,2).map(e=><div className="border-t py-3 text-sm" key={e.id}><strong>{e.title}</strong><p>{response(e)?.feedback}</p></div>)}</section>}
              {(home || tab==="files") && <section className={panel}>{heading("Materiale","files")}
                {!home && <form className="mb-3 flex flex-wrap gap-2 text-sm"><input type="hidden" name="tab" value="files"/>
                  {(["chapter","material_type"] as const).map(field=><select key={field} className="max-w-full rounded-lg border p-2" name={field==="chapter"?"chapter":"type"} defaultValue={field==="chapter"?filters.chapter:filters.type}>
                    <option value="">{field==="chapter"?"Toate capitolele":"Toate tipurile"}</option>
                    {[...new Set(materials.map(e=>e[field]).filter(Boolean))].map(v=><option key={v}>{v}</option>)}
                  </select>)}<button className="text-violet-700">Filtrează</button></form>}
                {filtered.length ? (home?filtered.slice(0,3):filtered).map(material) : <p className="text-sm text-zinc-500">Niciun material disponibil.</p>}
              </section>}
              {tab==="journal" && (history.length ? history.map(e=><section className={panel} key={e.id}>{material(e)}{materials.filter(m=>m.session_id===e.id).map(material)}</section>) : <p className={panel}>Aici apar ședințele încheiate.</p>)}
              {tab==="mistakes" && <section className={panel}>
                <TextReview />
                <Form op="mistake" button="Adaugă în caiet">
                  <label className="w-full">Problema sau linkul ei<input name="problem" required/></label>
                  <label className="w-full">Unde ai greșit și cum poți corecta?<textarea name="notes" required/></label>
                </Form>
                {mistakes?.error && <p>Caietul nu a putut fi încărcat.</p>}
                {mistakes?.data?.map(m=><article key={m.id} className="border-t py-3">
                  <strong>{m.resolved?"✓ ":""}{m.problem}</strong><p className="whitespace-pre-wrap text-sm">{m.notes}</p>
                  <Form op="resolve" entry={m.id} button={m.resolved?"Reia problema":"Am înțeles"}><input name="resolved" type="hidden" value={m.resolved?"no":"yes"}/></Form>
                </article>)}
              </section>}
              {tab==="report" && <section className={panel}>
                <div className="mb-4 flex flex-wrap gap-2">{months.map(m=><Link className={"rounded-full border px-3 py-1 text-sm "+(m===month?"bg-violet-100":"")} key={m} href={"?tab=report&month="+m}>{monthName(m)}</Link>)}</div>
                <p>Ședințe programate încheiate · {history.filter(inMonth).length}</p>
                <p>Teme predate sau verificate · {tasks.filter(inMonth).filter(response).length} din {tasks.filter(inMonth).length} cu termen în această lună</p>
                <p>Simulări · {monthly.filter(e=>e.kind==="exam").length}</p>
                {monthlyGrades.length>0 && <p>Nivel estimat · {grade(Number(monthlyGrades.at(-1)?.grade))} → {grade(Number(monthlyGrades[0].grade))}</p>}
                {feedback.filter(inMonth).map(e=><p key={e.id} className="mt-3 border-t pt-3">{e.title} · {response(e)?.feedback}</p>)}
              </section>}
              {(tab==="progress" || tab==="exams") && <section className={panel}>
                <h2 className="mb-3 font-semibold">Istoricul evaluărilor</h2>
                {scores.filter(e=>tab==="progress" || e.kind==="exam").map(e=><article key={e.id} className="border-t py-3">
                  <p className="text-xs text-zinc-500">{shortDate(e.day)} · {e.kind==="exam"?"Simulare":"Nivel estimat"}</p>
                  <strong>{e.title} · {grade(Number(e.grade))}</strong><p>{e.details}</p>{resources(e)}
                </article>)}
                {!scores.some(e=>tab==="progress" || e.kind==="exam") && <p>Încă nu ai rezultate înregistrate.</p>}
              </section>}
            </div>
            <aside className="space-y-5">
              <div className={home?"hidden xl:block":""}><GradeHistory scores={scores} target={profile?.onboarding_target_grade}/></div>
              {bacDays>=0 && <section className="flex items-center gap-3 rounded-2xl shadow-[0_4px_14px_rgba(28,25,23,0.09)] bg-violet-950 p-5 text-white"><Timer size={26}/><div><strong>{bacDays?bacDays+" zile până la BAC":"Astăzi ai proba de fizică"}</strong><p className="text-xs text-violet-200">Fizică · 17 iunie 2027</p></div></section>}
              <StudentMonth today={today} events={agenda}/>
              <section className={panel}>
                <h2 className="mb-3 flex items-center gap-2 font-semibold"><BookOpen size={18}/>Programa mea</h2>
                {!chapters.length && <p className="text-sm text-zinc-500">Capitolele vor apărea după ce profesorul îți stabilește programa.</p>}
                {(tab==="progress"?chapters:chapters.slice(0,4)).map(([name,value],i)=><div key={i} className="mb-3 text-sm">
                  <div className="flex justify-between gap-2"><span>{name}</span><strong>{value}%</strong></div>
                  <progress value={value} max={100} className="h-2 w-full accent-violet-600" aria-label={name}/>
                </div>)}
                {chapters.length>4 && tab!=="progress" && <Link href="?tab=progress" className="text-sm text-violet-700">Toate capitolele →</Link>}
              </section>
            </aside>
          </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </>
}
