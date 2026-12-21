// node --experimental-strip-types --test tests/magnetism.test.mjs
import assert from "node:assert/strict"
import {readFileSync, existsSync} from "node:fs"
import {test} from "node:test"
import katex from "katex"
import sharp from "sharp"
import {parseTestContent} from "../lib/learning-path-test.ts"
import {labs, svg} from "../public/simulations/magnetism/models.mjs"

const file = path => new URL("../" + path, import.meta.url)
const sql = readFileSync(file("supabase/migrations/20261221_magnetism_itemi.sql"),"utf8")
const course = JSON.parse(sql.split("$lessons$")[1])
const items = course.flatMap(l => l.items)

test("Lesson content, local assets, equations and PLANCK parsers", () => {
  assert.equal(new Set(course.map(l => l.slug)).size,8)
  assert.equal(items.length,90)
  const linked = []
  for (const lesson of course) {
    assert.ok(lesson.items.some(i=>i.type==="simulation") && lesson.items.some(i=>i.type==="custom_text") && lesson.items.some(i=>i.type==="poll"))
    assert.ok(existsSync(file("public/images/learning-path/magnetism-si-fenomene-magnetice/" + lesson.slug + ".webp")))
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
      assert.deepEqual(parsed.problems.map(p => p.correctOptionId),["b","d","a","c","b","d"])
    } else {
      assert.fail(type)
    }
    for (const str of [data.body].filter(Boolean)) {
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
  assert.equal(items.filter(i=>i.bank==="problem").length,7)
  assert.equal(items.filter(i=>i.bank==="grila").length,4)
  for(const item of items.filter(i=>i.bank)){
    assert.equal(item.type,"poll")
    assert.ok(item.pattern && new RegExp(item.pattern,"i"))
    assert.ok(["grila","problem"].includes(item.bank))
  }
})

test("Rasterize the diagrams at narrow phone widths, including both limits",async () => {
  for(const l of Object.values(labs)){
    for(const [index,width] of [[2,236],[5,288],[3,350]]) {
      const {drawing}=l.run(...l.controls.map(c=>c[index]))
      const {info}=await sharp(Buffer.from(svg(drawing,l.goal))).resize(width).png().toBuffer({resolveWithObject:true})
      assert.equal(info.width,width)
      assert.ok(Math.abs(info.height-width*180/320)<1)
    }
  }
})

test("Only add to the existing magnetism lessons, keeping URLs and order",()=>{
  const registry=readFileSync(file("lib/learning-path-images.ts"),"utf8")
  const known=[...registry.matchAll(/"magnetism-si-fenomene-magnetice\/([a-z-]+)"/g)].map(m=>m[1])
  assert.deepEqual(course.map(l=>l.slug),known)
  const commands=sql.split("$lessons$")[2]
  assert.doesNotMatch(commands,/\b(update|delete from|truncate)\s+(public\.)?\w+_|\binsert into public\.(?:fizica|learning_path)_(?:chapters|lessons)\b/i)
  assert.match(commands,/max\(i.order_index\)/)
  assert.match(commands,/if installed_count = expected_count then continue/)
  assert.match(commands,/raise exception 'Lecții lipsă/)
})

const values=(key,...args)=>labs[key].run(...args).values
test("Directions and magnitudes for magnets, currents and particles",()=>{
  assert.equal(values("poli",0)[0],"Atracție")
  assert.equal(values("busola",0,0)[0],"B spre stânga")
  assert.equal(values("fir",1,1)[0],"B spre dreapta")
  assert.deepEqual(values("distanta",5,5),["B = 20 µT"])
  assert.deepEqual(values("distanta",2,3),values("distanta",4,6))
  assert.equal(values("spira",0,4)[0],"B = 31,4159 µT")
  assert.deepEqual(values("unghi",30),["F = 0,5 mN"])
  assert.deepEqual(values("unghi",180),["F = 0 mN"])
  assert.equal(values("semn",1,0)[0],"Forța în jos")
  assert.equal(values("semn",0,0)[0],values("semn",1,1)[0])
  assert.deepEqual(values("orbita",100,200),values("orbita",200,400))
  assert.equal(values("elice",0)[0],"Dreaptă")
  assert.equal(values("elice",90)[0],"Cerc văzut oblic")
  assert.deepEqual(values("laplace",-3),["F = 0,3 N","În jos"])
  assert.deepEqual(values("fire",1,2),["Respingere","F/ℓ = 250 µN/m"])
  assert.deepEqual(values("suma",0,4),["B = 0 µT","Câmp nul"])
  assert.deepEqual(values("suma",1,4),["B = 40 µT","În sus"])
  assert.equal(values("densitate",400,2)[1],"B = 2,5133 mT")
})

test("Flux orientation, induction, energy and time constants",()=>{
  assert.equal(values("flux",120)[0],"Φ = -1 mWb")
  assert.equal(values("flux",90)[0],"Φ = 0 mWb")
  assert.equal(values("arie",200,50)[0],"Φ = 1 mWb")
  assert.deepEqual(values("lenz",0,0),values("lenz",2,1))
  assert.deepEqual(values("lenz",1,0),["Curent nul"])
  assert.deepEqual(values("faraday",5,60),["ΔΦ = 3 mWb","e = -5 V"])
  assert.deepEqual(values("bara",-4),["|e| = 0,8 V","Orar"])
  assert.equal(values("generator",90)[1].trim(),"e/emax = 1")
  assert.equal(values("auto",1,100)[1],"e = 2 V")
  assert.equal(values("auto",2,100)[1],"e = 0 V")
  assert.equal(values("energie",2,200)[0],"W = 400 mJ")
  assert.equal(values("tranzitoriu",0,20)[0],"I = 0,6321 A")
  assert.equal(values("tranzitoriu",1,20)[0],"I = 0,3679 A")
})
