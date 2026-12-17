import { allPhysicsCatalogCategories } from "@/lib/physics-catalog-chapters"

export function MaterialFields() {
  return <>
    <label>Capitol<select className="max-w-full" name="chapter">
      <option value="">General</option>
      {allPhysicsCatalogCategories().map(chapter => <option key={chapter}>{chapter}</option>)}
    </select></label>
    <label>Tip material<select name="material_type">
      <option value="">Altele</option>
      {["Formule","Teorie","Probleme","Subiecte","Rezolvări","Notițe","Înregistrări"].map(type => <option key={type}>{type}</option>)}
    </select></label>
  </>
}
