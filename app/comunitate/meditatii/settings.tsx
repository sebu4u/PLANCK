import { allPhysicsCatalogCategories } from "@/lib/physics-catalog-chapters"
import type { Student } from "./data"
import { Form, FileField } from "./forms"
import { MaterialFields } from "./material-fields"

export function StudentSettings({student}: {student: Student}) {
  return <details className="my-3 rounded-xl bg-zinc-50 p-3">
    <summary className="font-medium">Google Meet și programa de fizică</summary>
    <Form op="plan" student={student.id}>
      <label className="w-full">Link Google Meet al elevului
        <input className="w-full" name="meet" type="url" defaultValue={student.meet_url ?? ""} placeholder="https://meet.google.com/…"/>
      </label>
      <p className="text-sm">Introdu 0 pentru un capitol planificat, 1–99 pentru unul în lucru și 100 pentru unul finalizat. Lasă câmpul gol pentru a-l exclude.</p>
      <div className="max-h-80 w-full overflow-y-auto">
        {allPhysicsCatalogCategories().map(chapter => <label key={chapter} className="!flex items-center justify-between gap-2 border-b py-2">
          {chapter}
          <input className="w-20" type="number" min="0" max="100" placeholder="%" name={"chapter:"+chapter} defaultValue={student.study_plan?.[chapter] ?? ""}/>
        </label>)}
      </div>
    </Form>
  </details>
}

export function SessionMaterial({id,today}:{id:string,today:string}) {
  return <details>
    <summary>Adaugă material pentru participanții ședinței</summary>
    <Form op="create">
      <input type="hidden" name="kind" value="material"/>
      <input type="hidden" name="session" value={id}/>
      <input type="hidden" name="day" value={today}/>
      <label>Titlu<input required name="title"/></label>
      <MaterialFields/>
      <label>Notițe<textarea name="details"/></label>
      <label>Link<input type="url" name="link"/></label>
      <FileField/>
    </Form>
  </details>
}
