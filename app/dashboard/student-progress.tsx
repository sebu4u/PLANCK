import { DashboardGradeChart } from "@/components/dashboard/cards/dashboard-grade-chart"
import type { Entry } from "@/app/comunitate/meditatii/data"

export const grade = (n: number) => n.toLocaleString("ro-RO",{minimumFractionDigits:2})
export const shortDate = (day:string) => new Date(day+"T12:00Z").toLocaleDateString("ro-RO",{day:"numeric",month:"short",timeZone:"UTC"})

export function GradeHistory({scores,target}:{scores:Entry[],target:number|null}) {
  const values = scores.filter(e=>e.kind==="estimate" && e.grade!==null)
  if (!values.length) return <DashboardGradeChart className="shadow-[0_4px_14px_rgba(28,25,23,0.09)]"/>
  const latest = values[0]
  const points = values.slice(0,10).reverse()
  const exam = scores.find(e=>e.kind==="exam")
  const delta = Number(latest.grade) - Number(values[values.length-1].grade)
  return <section className="rounded-2xl shadow-[0_4px_14px_rgba(28,25,23,0.09)] border bg-white p-5">
    <h2 className="font-semibold">Evoluția notei</h2>
    <div className="mt-3 flex items-baseline gap-3">
      <strong className="text-4xl tracking-tight">{grade(Number(latest.grade))}</strong>
      {values.length>1 && <span className={delta<0?"text-orange-700":"text-emerald-700"}>{delta>0?"+":""}{grade(delta)}</span>}
    </div>
    <p className="mt-1 text-xs text-zinc-500">Estimarea profesorului · {shortDate(latest.day)}</p>
    {points.length>1 && <div className="mt-5 flex h-28 items-end gap-1">
      {points.map(e=><div key={e.id} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center" title={shortDate(e.day)+" · "+e.title}>
        <span className="text-[10px]">{e.grade?.toLocaleString("ro-RO")}</span>
        <div className="rounded-t-md bg-violet-500 hover:bg-violet-700" style={{height:Number(e.grade)*8+"%"}}/>
      </div>)}
    </div>}
    {points.length>1 && <div className="flex justify-between text-xs text-zinc-500"><span>{shortDate(points[0].day)}</span><span>{shortDate(latest.day)}</span></div>}
    <div className="mt-4 flex justify-between border-t pt-3 text-sm"><span>Ultima simulare</span><strong>{exam?.grade ? grade(exam.grade) : "—"}</strong></div>
    {target && <div className="mt-2 flex justify-between text-sm"><span>Obiectiv</span><strong>{grade(target)}</strong></div>}
  </section>
}
