// node --experimental-strip-types --test tests/circuite-electrice.test.mjs
import assert from "node:assert/strict"
import {readFileSync, existsSync} from "node:fs"
import {test} from "node:test"
import katex from "katex"
import sharp from "sharp"
import {parseTestContent} from "../lib/learning-path-test.ts"
import {labs, svg} from "../public/simulations/circuite-electrice/models.mjs"

const file = path => new URL("../" + path, import.meta.url)
const sql = readFileSync(file("supabase/migrations/20261218190000_circuite_electrice_bac.sql"),"utf8")
const course = JSON.parse(sql.split("$lessons$")[1])
const items = course.flatMap(l => l.items)

test("Lesson content, local assets, equations and PLANCK parsers", () => {
  assert.equal(new Set(course.map(l => l.slug)).size,14)
  assert.equal(items.length,133)
  const linked = []
  for (const lesson of course) {
    assert.ok(lesson.items.length && lesson.description && lesson.title)
    assert.ok(existsSync(file("public/images/learning-path/circuite-electrice/" + lesson.cover + ".webp")))
  }
  for (const {title,type,data} of items) {
    assert.ok(title && data)
    if (type === "poll") {
      assert.equal(data.options.length,4)
      assert.equal(new Set(data.options.map(o => o.label)).size,4)
      assert.equal(data.options.filter(o => o.id === data.correctAnswerId).length,1)
      assert.ok(data.question && data.options.every(o => o.feedback))
      if (data.imageSrc) assert.ok(data.imageAlt && existsSync(file("public" + data.imageSrc)))
    } else if (type === "custom_text") {
      assert.ok(data.body.startsWith("### " + title),title)
    } else if (type === "simulation") {
      const url = new URL(data.embedUrl)
      assert.equal(url.origin,"https://planck.academy")
      assert.ok(existsSync(file("public" + url.pathname)))
      linked.push(url.searchParams.get("lab"))
    } else if (type === "test") {
      const parsed = parseTestContent(data)
      assert.deepEqual(parsed.problems.map(p => p.correctOptionId),["b","c","a","d","b"])
    } else {
      assert.fail(type)
    }
    for (const str of [data.body,data.instructions,...(data.steps ?? []).map(s => s.content)].filter(Boolean)) {
      for (const [,path] of str.matchAll(/!\[[^\]]+\]\(([^)]+)\)/g)) assert.ok(existsSync(file("public" + path)),path)
      const rest = str.replace(/([$]{1,2})([^$]+)\1/g,(_,delim,math) => {
        katex.renderToString(math,{throwOnError:true,displayMode:delim.length===2})
        return ""
      })
      assert.ok(!rest.includes("$"),title)
    }
  }
  assert.deepEqual(linked.sort(),Object.keys(labs).sort())
})

test("All slider positions have finite results and a diagram", t => {
  let total=0
  for (const [id,lab] of Object.entries(labs)) {
    const ranges=lab.controls.map(([,unit,min,max,step,start])=>{
      const values=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>min+i*step)
      assert.ok(values.some(n=>Math.abs(n-start)<1e-8),id)
      if(Array.isArray(unit)) assert.equal(values.length,unit.length)
      return values
    })
    for (const x of ranges[0]) for (const y of ranges[1] ?? [undefined]) {
      const {drawing,values,note}=lab.run(x,y)
      assert.ok(drawing && values.length && note,id)
      assert.doesNotMatch(svg(drawing,lab.goal)+values.join()+note,/NaN|Infinity|undefined|<script/i,id)
      total++
    }
  }
  t.diagnostic(total+" configurations")
})

test("Every catalog slot has a valid fallback and topic filter", () => {
  assert.equal(items.filter(i=>i.bank==="problem").length,18)
  assert.equal(items.filter(i=>i.bank==="grila").length,8)
  for(const item of items.filter(i=>i.bank)){
    assert.equal(item.type,"poll")
    assert.ok(item.pattern && new RegExp(item.pattern,"i"))
    if(item.bank==="problem") assert.ok(item.category && new RegExp(item.category))
  }
})

test("Rasterize the diagrams at narrow phone widths, including both limits",async () => {
  for(const l of Object.values(labs)){
    for(const [index,width] of [[2,236],[5,288],[3,350]]) {
      const {drawing}=l.run(...l.controls.map(c=>c[index]))
      const {info}=await sharp(Buffer.from(svg(drawing,l.goal))).resize(width).png().toBuffer({resolveWithObject:true})
      assert.equal(info.width,width)
      assert.ok(Math.abs(info.height-width*162/312)<1)
    }
  }
})

test("Check electric quantities against circuit laws and teaching examples", () => {
  const values=(id,...args)=>labs[id].run(...args).values
  assert.deepEqual(values("sarcina",6,3),["I = 2 A","Q = 6 C"])
  assert.deepEqual(values("fir",20,2),["R = 0,17 Ω"])
  assert.deepEqual(values("temperatura",70),["R = 12 Ω","ΔR/R₀ = 20 %"])
  for(let a=1;a<=12;a++) for(let b=1;b<=12;b++){
    for(const id of ["serie","paralel"]){
      const [r,i]=values(id,a,b).map(s=>Number(s.split(" ")[2].replace(",",".")))
      assert.ok(Math.abs(r*i-12)<0.02)
      assert.ok(id==="serie"?r>Math.max(a,b):r<Math.min(a,b))
    }
  }
  for(const k of [0,1,2])assert.deepEqual(values("mixt",k,2),["R = 4 Ω","I = 3 A"])
  assert.deepEqual(values("ocolire",1),["I prin 4 Ω = 3 A","I prin 8 Ω = 0 A"])
  assert.deepEqual(values("sursa",6,2),["I = 1,5 A","u = 3 V"])
  assert.deepEqual(values("limite",2),["I = 6 A","U = 0 V"])
  assert.deepEqual(values("voltmetru",1,6),["U = 4 V","I prin V = 0,667 A"])
  assert.deepEqual(values("retea",3),["I₁ = 3,5 A","I₂ = -1 A","I₃ = 2,5 A"])
  assert.deepEqual(values("retea",6),["I₁ = 3 A","I₂ = 0 A","I₃ = 3 A"])
  assert.ok(values("opozitie",1,11).includes("I = -0,5 A"))
  assert.deepEqual(values("baterie",2),["E = 6 V","r = 0,75 Ω"])
  assert.deepEqual(values("joule",4,10),["P = 48 W","Q = 480 J"])
  assert.ok(values("energie",800,0.5).includes("W = 1440 kJ"))
  assert.ok(values("pierderi",6).includes("η = 75 %"))
  assert.deepEqual(values("maxim",3),["P = 12 W","η = 50 %"])
  assert.ok(values("condensator",5,500).includes("I = 0 mA"))
})
