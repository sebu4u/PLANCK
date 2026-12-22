// node --experimental-strip-types --test tests/calorimetrie.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync, existsSync} from "node:fs"
import katex from "katex"
import sharp from "sharp"
import {getActiveAnswerEntries, verifyQuizSelection} from "../lib/quiz-question-utils.ts"
import {withChapterIllustration, withLessonIllustration} from "../lib/learning-path-images.ts"
import {labs} from "../public/simulations/calorimetrie/models.mjs"

const file = path => new URL("../"+path,import.meta.url)
const sql = readFileSync(file("supabase/migrations/20261222_calorimetrie_bac.sql"),"utf8")
const course = JSON.parse(sql.split("$lessons$")[1])
const all = course.flatMap(l=>l.items)
const chapter = {slug:"calorimetrie",is_personalized:false,icon_url:null}

test("All nine lessons have separate art, three catalog quizzes, a lab and a solved problem", async () => {
  const covers = new Set([withChapterIllustration(chapter).icon_url])
  const links = []
  assert.equal(course.length,9)
  assert.equal(all.length,85)
  for(const l of course) {
    const {image_url} = withLessonIllustration(chapter,{slug:l.slug,image_url:null})
    assert.equal(image_url,"/images/learning-path/calorimetrie/"+l.slug+".webp")
    covers.add(image_url)
    assert.ok(l.items.length>=6 && l.items.length<=10)
    assert.equal(l.items.filter(i=>i.type==="grila").length,3)
    assert.equal(l.items.filter(i=>i.type==="problem").length,1)
    assert.equal(l.items.at(-2).type,"problem")
    assert.equal(l.items.at(-1).type,"custom_text")
    const sims=l.items.filter(i=>i.type==="simulation")
    assert.equal(sims.length,1)
    const url=new URL(sims[0].data.embedUrl)
    assert.equal(url.origin+url.pathname,"https://planck.academy/simulations/calorimetrie/index.html")
    assert.ok(existsSync(file("public"+url.pathname)))
    links.push(url.searchParams.get("lab"))
  }
  assert.deepEqual(links.sort(),Object.keys(labs).sort())
  assert.equal(covers.size,10)
  for (const cover of covers) {
    const meta=await sharp(readFileSync(file("public"+cover))).metadata()
    assert.equal(meta.format,"webp")
    assert.equal(meta.width,meta.height)
    assert.ok(meta.width>=320)
    if(cover.endsWith("traseu.webp")) assert.ok(meta.hasAlpha)
  }
  const personal={...chapter,is_personalized:true}
  assert.equal(withChapterIllustration(personal),personal)
  assert.equal(withLessonIllustration(personal,course[0]),course[0])
})

test("Catalog answer keys, seeded questions and KaTeX", () => {
  const ids=new Set()
  const keys=["BDC","ADB","CBA","DAB","ACA","BDA","CDC","BDA","CBD"]
  for(const [index,l] of course.entries()){
    const quizzes=l.items.filter(i=>i.type==="grila")
    for(const [j,q] of quizzes.entries()){
      const entries=getActiveAnswerEntries(q.answers)
      assert.ok([4,6].includes(entries.length))
      assert.equal(new Set(entries.map(([,text])=>text)).size,entries.length)
      assert.ok(entries.some(([key])=>key===keys[index][j]))
      assert.ok(verifyQuizSelection([keys[index][j]],q),q.title)
      if(q.source){
        const path=q.source.startsWith("FIZ-IX-")?"9-batch2":"10-difficult"
        const seed=readFileSync(file("supabase/quiz-class-"+path+".sql"),"utf8").split("'"+q.source+"'")[1].split("::jsonb")
        assert.ok(seed[0].includes(q.statement))
        assert.deepEqual(JSON.parse(seed[0].split("'").at(-2)),q.answers)
        assert.equal(seed[1].split("'")[1],q.correct_answer)
      }
    }
  }
  for(const item of all){
    assert.ok(item.title)
    if(item.id){ assert.ok(!ids.has(item.id)); ids.add(item.id) }
    if(item.type==="custom_text") assert.ok(item.data.body.startsWith("### "+item.title+"\n\n"))
    for(const text of [item.data?.body,item.statement,...Object.values(item.answers??{})].filter(Boolean)){
      const rest=text.replace(/([$]{1,2})([^$]+)\1/g,(_,sep,math)=>{
        katex.renderToString(math,{throwOnError:true,displayMode:sep.length===2,strict:"error"})
        return ""
      })
      assert.ok(!rest.includes("$"),item.title)
    }
  }
  assert.equal(ids.size,36)
})

test("Numeric answer subpoints agree with the energy balances", () => {
  assert.deepEqual(all.filter(i=>i.type==="problem" && i.source).map(i=>i.source),["T82","T77","T50","T78"])
  const expected=[
    [67+273,37-67,-900],
    [2400/12,200*(23-28)],
    [3600/10,3600/0.4/10],
    [(90+50)/2,0.5*385*20,0.5*385*20],
    [100*0.39*75/(200*5)],
    [96/32,3*21,3*21*20],
    [300+1662/(2*8.31),1.5*1662,2.5*1662],
    [0-(-15),0.2*2100*15],
    [Number((0.2*4185*50/(2260000+4185*30)).toFixed(6))]
  ]
  for(const [i,l] of course.entries()){
    const problem=l.items.find(x=>x.type==="problem")
    assert.equal(problem.subpoints.length,expected[i].length)
    for(const [j,point] of problem.subpoints.entries()){
      assert.ok(point.label && point.text_before && point.text_after)
      assert.ok(Math.abs(point.correct_value-expected[i][j])<1e-8,problem.title)
    }
  }
})

test("Every slider position produces a finite diagram and explanation", async t=>{
  let count=0
  for(const lab of Object.values(labs)){
    const ranges=lab.controls.map(([,unit,min,max,step,start])=>{
      const values=Array.from({length:Math.round((max-min)/step)+1},(_,i)=>Number((min+i*step).toFixed(2)))
      assert.ok(values.includes(start))
      if(Array.isArray(unit)) assert.equal(values.length,unit.length)
      return values
    })
    for(const a of ranges[0]) for(const b of ranges[1]??[undefined]){
      const {drawing,result,note}=lab.run(a,b)
      assert.ok(drawing && result && note)
      assert.doesNotMatch(drawing+result+note,/NaN|undefined|Infinity|<script/)
      count++
    }
    const {drawing}=lab.run(...lab.controls.map(c=>c[5]))
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="304" height="152">'+drawing+'</svg>'
    await sharp(Buffer.from(svg)).resize(258).png().toBuffer()
  }
  t.diagnostic(count+" configurations")
  assert.match(labs.amestec.run(3,2).result,/38 °C/)
  assert.match(labs.topire.run(2.1).result,/· 0 °C/)
  assert.match(labs.topire.run(35.5).result,/· 0 °C/)
  assert.match(labs.topire.run(46).result,/25 °C/)
  assert.match(labs.gheata.run(100,20).result,/49,7 g/)
  assert.match(labs.gheata.run(100,80).result,/Rămân 0 g/)
  assert.match(labs.piston.run(1,40).result,/831 J/)
})
