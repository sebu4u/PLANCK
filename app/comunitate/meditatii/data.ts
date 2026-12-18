import { cache } from "react"
import type { labels } from "./labels"
import "server-only"
import { redirect } from "next/navigation"
import { getVerifiedRequestUser } from "@/lib/supabase/server"
import { getServiceRoleSupabase } from "@/lib/supabaseServiceRole"

export const path = "/comunitate/meditatii"
export const bucket = "private-tutoring"
export const identity = cache(async (returnPath = path) => {
  const { supabase: client, user } = await getVerifiedRequestUser()
  if (!user) redirect("/login?redirect=" + returnPath)
  const { data } = await client.from("profiles").select("is_admin,is_dev,is_mentor,user_type").eq("user_id",user.id).maybeSingle()
  const admin = data?.is_admin === true || user.app_metadata.role === "admin" ||
    !!process.env.ADMIN_EMAILS?.split(",").some(e => e.trim().toLowerCase() === user.email?.toLowerCase())
  return { user, admin, profile: data, get db() { return getServiceRoleSupabase() } }
})
export type Identity = Awaited<ReturnType<typeof identity>>
export type Student = { id:string, name:string, group_name:string|null, school_grade?:string|null, meet_url?:string|null, study_plan?:Record<string,number> }
export async function roster({user,admin,db}:Identity):Promise<Student[]> {
  if (!admin && user.email_confirmed_at && user.email) {
    const { error } = await db.from("tutor_students").update({account_id:user.id})
      .eq("email",user.email.toLowerCase()).is("account_id",null)
    if (error) throw error
  }
  const {data,error} = await db.from("tutor_students").select("*")
    .eq(admin ? "owner_id" : "account_id",user.id).order("name")
  if (error) throw error
  return (data ?? []).map(({ id, name, group_name, school_grade, meet_url, study_plan }) => ({ id, name, group_name, school_grade, meet_url, study_plan }))
}

export type Entry = {session_id?:string,chapter?:string,material_type?:string,id:string,kind:keyof typeof labels,title:string,details:string,day:string,hour:string|null,students:string[],grade:number|null,link:string|null,attachment:string|null}
export type Response = {entry_id:string,student_id:string,status:string,message:string,feedback:string|null,attachment:string|null}

export async function loadEntries({db,admin,user}:Identity, ids:string[]) {
  let entries:Entry[] = [], responses:Response[] = []
  if (ids.length) {
    // Fetch in pages so older simulations stay visible after a year of group lessons.
    for(let start=0;;start+=500){
      let q=db.from("tutor_entries").select("*").order("day",{ascending:false}).order("created_at",{ascending:false}).order("id").range(start,start+499)
      if(admin) q=q.eq("owner_id",user.id)
      else q=q.overlaps("students",ids)
      const {data,error}=await q
      if(error) throw error
      entries.push(...data)
      if(data.length<500) break
    }
    for(let start=0;;start+=500){
      const {data,error}=await db.from("tutor_responses").select("*").in("student_id",ids).order("entry_id").order("student_id").range(start,start+499)
      if(error) throw error
      responses.push(...data)
      if(data.length<500) break
    }
  }
  return { entries, responses }
}
