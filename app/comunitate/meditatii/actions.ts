"use server"
import { allPhysicsCatalogCategories } from "@/lib/physics-catalog-chapters"
import { revalidatePath } from "next/cache"
import { identity, roster, bucket, path } from "./data"

export async function save(_:string, form:FormData):Promise<string> {
  const ctx = await identity()
  const {user, admin, db} = ctx
  const val = (k:string) => String(form.get(k) ?? "").trim()
  const op = val("op")
  const schoolGrade = val("school_grade")
  const gradeFields = schoolGrade ? {school_grade:schoolGrade} : {}
  let uploaded:string|null = null
  try {
    const students = await roster(ctx)
    const sid = val("student")
    const id = val("entry")
    const grade = Number(val("grade"))
    const validGrade = Number.isFinite(grade) && grade >= 1 && grade <= 10
    async function attachment() {
      const file = form.get("file")
      if (!(file instanceof File) || !file.size) return null
      if (file.size > 4194304 || !["application/pdf","image/png","image/jpeg","image/webp"].includes(file.type))
        throw new Error("Alege un PDF sau o imagine de maximum 4 MB.")
      const key = user.id + "/" + crypto.randomUUID()
      const {error} = await db.storage.from(bucket).upload(key,file,{contentType:file.type})
      if (error) throw error
      uploaded = key
      return key
    }
    const owned = () => db.from("tutor_entries").update(
      op === "move" ? {day:val("day"),hour:val("hour")} : {grade}
    ).eq("owner_id",user.id).eq("id",id)
    if (admin && op === "plan") {
      const meet = val("meet")
      if (meet && !/^https:\/\/meet\.google\.com\/[^\s]+$/i.test(meet)) return "Introdu un link Google Meet valid."
      const plan: Record<string,number> = {}
      for (const chapter of allPhysicsCatalogCategories()) {
        const value = val("chapter:"+chapter)
        if (!value) continue
        const score = Number(value)
        if (!Number.isInteger(score) || score<0 || score>100) return "Progresul trebuie să fie între 0 și 100."
        plan[chapter] = score
      }
      const {error} = await db.from("tutor_students").update({meet_url:meet || null,study_plan:plan})
        .eq("owner_id",user.id).eq("id",sid).select("id").single()
      if (error) throw error
    } else if (!admin && students.length && op === "mistake") {
      if (!val("problem") || !val("notes")) return "Completează problema și observațiile."
      const {error} = await db.from("tutor_mistakes").insert({account_id:user.id,problem:val("problem"),notes:val("notes")})
      if (error) throw error
    } else if (!admin && students.length && op === "resolve") {
      const {error} = await db.from("tutor_mistakes").update({resolved:val("resolved")==="yes"})
        .eq("account_id",user.id).eq("id",id).select("id").single()
      if (error) throw error
    } else if (admin && op === "student") {
      const email = val("email").toLowerCase()
      if (!val("name") || !/^\S+@\S+\.\S+$/.test(email)) return "Completează numele și e-mailul."
      const {error} = await db.from("tutor_students").insert({...gradeFields,owner_id:user.id,email,name:val("name"),group_name:val("group") || null})
      if (error?.code === "23505") return "Elevul există deja."
      if (error) throw error
    } else if (admin && op === "group") {
      const {error} = await db.from("tutor_students").update({...(schoolGrade || students.find(s => s.id === sid)?.school_grade ? {school_grade:schoolGrade || null} : {}),group_name:val("group") || null}).eq("owner_id",user.id).eq("id",sid).select("id").single()
      if (error) throw error
    } else if (admin && op === "create") {
      const target = val("target"), kind = val("kind")
      let recipients = students.filter(s => target === "s:"+s.id || (s.group_name && target === "g:"+s.group_name)).map(s=>s.id)
      const sessionId = kind==="material" ? val("session") : ""
      if (sessionId) {
        const {data} = await db.from("tutor_entries").select("students").eq("owner_id",user.id)
          .eq("kind","session").eq("id",sessionId).single()
        if (!data) return "Ședința nu este disponibilă."
        recipients = students.filter(s => data.students.includes(s.id)).map(s=>s.id)
      }
      if (!recipients.length || !val("title")) return "Alege destinatarul și completează titlul."
      if (["estimate","exam"].includes(kind) && (!validGrade || !target.startsWith("s:"))) return "Alege un elev și o notă între 1 și 10."
      if (val("link") && !/^https?:\/\//i.test(val("link"))) return "Introdu un link HTTP sau HTTPS."
      const day = val("day"), count = kind === "session" ? Number(val("weeks")) : 1
      if (!Number.isInteger(count) || count<1 || count>52 || (kind==="session" && !val("hour"))) return "Verifică ora și numărul de ședințe."
      const file = await attachment()
      const rows = Array.from({length:count},(_,i)=>{
        const date = new Date(day+"T12:00:00Z")
        date.setUTCDate(date.getUTCDate()+7*i)
        return {
          ...(sessionId ? {session_id:sessionId} : {}),
          ...(kind==="material" && val("chapter") ? {chapter:val("chapter")} : {}),
          ...(kind==="material" && val("material_type") ? {material_type:val("material_type")} : {}),
          owner_id:user.id,students:recipients,kind,title:val("title"),details:val("details"),link:val("link")||null,attachment:file,
          day:date.toISOString().slice(0,10),hour:kind==="session"?val("hour"):null,grade:["exam","estimate"].includes(kind)?grade:null}
      })
      const {error} = await db.from("tutor_entries").insert(rows)
      if (error) throw error
    } else if (admin && (op==="move" || (op==="grade" && validGrade))) {
      let update = owned().in("kind",op==="move"?["session"]:["exam","estimate"])
      if (op === "move" && val("originalDay")) {
        update = update.eq("day", val("originalDay")).eq("hour", val("originalHour"))
      }
      const {error} = await update.select("id").single()
      if (error) throw error
    } else {
      if (!students.some(s=>s.id===sid)) return "Elev indisponibil."
      let query = db.from("tutor_entries").select("kind").eq("id",id).contains("students",[sid])
      if (admin) query = query.eq("owner_id",user.id)
      const {data:entry,error} = await query.single()
      if (error || !entry) return "Activitatea nu este disponibilă."
      if (admin && op==="review" && entry.kind==="homework") {
        const {error} = await db.from("tutor_responses").upsert({entry_id:id,student_id:sid,status:"Verificată",feedback:val("feedback")})
        if (error) throw error
      } else if (!admin && ((entry.kind==="session" && ["Confirmat","Reprogramare"].includes(op)) || (entry.kind==="homework" && op==="Predată"))) {
        const submission = form.get("file")
        if (op==="Predată" && !val("message") && !(submission instanceof File && submission.size)) return "Adaugă rezolvarea sau scrie o întrebare."
        const {error} = await db.from("tutor_responses").upsert({entry_id:id,student_id:sid,status:op,message:val("message"),
          ...(entry.kind==="homework" ? {attachment:await attachment(),feedback:null} : {})})
        if (error) throw error
      } else return "Acțiune indisponibilă."
    }
    uploaded = null
    revalidatePath(path)
    revalidatePath("/dashboard", "layout")
    return "Salvat."
  } catch (error) {
    if (uploaded) await db.storage.from(bucket).remove([uploaded])
    return error instanceof Error && error.message.startsWith("Alege un PDF") ? error.message : "Salvarea a eșuat. Verifică datele și încearcă din nou."
  }
}
