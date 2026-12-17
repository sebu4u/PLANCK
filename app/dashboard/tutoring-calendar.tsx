import { Navigation } from "@/components/navigation"
import { WeekGrid } from "./week-grid"
import { identity, type Identity } from "@/app/comunitate/meditatii/data"


const zone = "Europe/Bucharest"
const columns = "id,day,hour,title,details,link,students"
const weekdays = ["Lun", "Mar", "Mie", "Joi", "Vin", "Sâm", "Dum"]

function offset(day: string, days: number) {
  const date = new Date(day + "T12:00Z")
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

async function schedule({ db, user }: Identity, requested?: string) {
  const now = new Date()
  const today = now.toLocaleDateString("sv-SE", { timeZone: zone })
  const hour = now.toLocaleTimeString("en-GB", { timeZone: zone }).slice(0,5)
  const anchor = requested && /^20\d{2}-\d{2}-\d{2}$/.test(requested) && Number.isFinite(Date.parse(requested)) ? requested : today
  const monday = offset(anchor, -((new Date(anchor + "T12:00Z").getUTCDay() + 6) % 7))
  const days = weekdays.map((_, i) => offset(monday, i))
  const sessions = () => db.from("tutor_entries").select(columns)
    .eq("owner_id", user.id).eq("kind", "session").not("hour", "is", null)
    .order("day").order("hour").order("id")
  const [week, future, roster] = await Promise.all([
    sessions().gte("day", monday).lte("day", days[6]),
    sessions().or(`day.gt.${today},and(day.eq.${today},hour.gte.${hour})`).limit(1),
    db.from("tutor_students").select("*").eq("owner_id", user.id),
  ])
  if (week.error || future.error || roster.error) throw new Error("Schedule unavailable")
  const next = future.data[0]
  const students = new Map(roster.data.map(s => [s.id, s]))
  const participants = (ids: string[]) => ids.map(id => students.get(id)).filter(Boolean)
  const people = roster.data
  const accounts = people.flatMap(s => s.account_id && !s.school_grade ? [s.account_id] : [])
  const grades = new Map<string,string>()
  if (accounts.length) {
    const { data } = await db.from("profiles").select("user_id,grade").in("user_id", accounts)
    for (const profile of data ?? []) if (profile.grade) grades.set(profile.user_id, profile.grade)
  }
  function event(session: NonNullable<typeof week.data>[number]) {
    const { id, day, hour, title, details, link } = session
    const attendees = participants(session.students).map(s => ({
      id: s.id, name: s.name, grade: s.school_grade || grades.get(s.account_id) || "", group: s.group_name,
    }))
    return { id, day, hour: hour.slice(0,5), title, details, link, attendees }
  }
  return <WeekGrid students={people.map(({id,name,group_name}) => ({id,name,group_name}))} days={days} today={today} time={hour} events={week.data.map(event)} next={next ? event(next) : null} />
}

export type CalendarParams = { searchParams: Promise<{ week?: string, tab?: string, month?: string, type?: string, chapter?: string }> }

export async function TutoringCalendar(params: CalendarParams["searchParams"], showNavigation: boolean) {
  const ctx = await identity("/dashboard")
  if (!ctx.admin) return null
  const { week } = await params
  const calendar = await schedule(ctx, week).catch(() => (
    <p className="p-6">Calendarul meditațiilor nu a putut fi încărcat. <a href="/dashboard" className="underline">Reîncearcă</a></p>
  ))
  return (
    <>
      {showNavigation && <Navigation />}
      <main className="mobile-bottom-nav-pad flex h-dvh flex-col bg-white pt-14 text-zinc-900 burger:pt-16">
        {calendar}
      </main>
    </>
  )
}
