// node --experimental-strip-types --test tests/termodinamica.test.mjs
import assert from "node:assert/strict"
import {readFileSync, existsSync} from "node:fs"
import {test} from "node:test"
import katex from "katex"
import {parseInteractiveItemContent} from "../lib/learning-path-interactive-items.ts"
import {parseTestContent} from "../lib/learning-path-test.ts"
import {labs, figure} from "../public/simulations/termodinamica/models.mjs"

const file = path => new URL("../" + path, import.meta.url)
const sql = readFileSync(file("supabase/migrations/20261218_termodinamica_bac.sql"),"utf8")
const course = JSON.parse(sql.split("$lessons$")[1])
const items = course.flatMap(l => l.items)

test("Lesson content, local assets, equations and PLANCK parsers", () => {
  assert.equal(new Set(course.map(l => l.slug)).size,14)
  assert.equal(items.length,117)
  const linked = []
  for (const lesson of course) {
    assert.ok(lesson.items.length && lesson.description && lesson.title)
    assert.ok(existsSync(file("public/images/learning-path/termodinamica/" + lesson.cover + ".webp")))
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
      const parsed = parseInteractiveItemContent(type,data)
      assert.ok(parsed.ok,parsed.error)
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
      assert.ok(values.includes(start),id)
      if(Array.isArray(unit)) assert.equal(values.length,unit.length)
      return values
    })
    for (const x of ranges[0]) for (const y of ranges[1] ?? [undefined]) {
      const {drawing,alt,note}=lab.run(x,y)
      assert.ok(drawing && alt && note,id)
      assert.doesNotMatch(figure(drawing,alt),/NaN|Infinity|undefined|<script/i,id)
      total++
    }
  }
  t.diagnostic(total+" configurations")
})

test("Ideal gas invariants and energy balance", () => {
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+" vs "+b)
  for(const id of ["izocora","izobara","izoterma","adiabata"]) {
    const lab=labs[id]
    const [,,min,max,step]=lab.controls[0]
    for(let i=0;i<=Math.round((max-min)/step);i++) {
      const {p,v,t,work,du}=lab.run(min+i*step)
      close(p*v/t,200/300)
      close(du,t-300)
      if(id==="izocora") {close(work,0); close(v,2)}
      if(id==="izobara") {close(p,100); close(work,100*(v-2))}
      if(id==="izoterma") {close(du,0); close(work,200*Math.log(v/2))}
      if(id==="adiabata") {close(work+du,0); close(p*(v/2)**(5/3),100)}
    }
  }
  assert.match(labs.ciclu.run(4,0).alt,/L = 200 J. ΔU = 0 J. Q = 200 J/)
  assert.match(labs.ciclu.run(4,1).alt,/L = -200 J. ΔU = 0 J. Q = -200 J/)
  assert.match(labs.carnot.run(600,300).alt,/50 %/)
  assert.match(labs.motor.run(650).alt,/35 %/)
  assert.match(labs.rezervoare.run(250,1).drawing,/150 kPa/)
})
