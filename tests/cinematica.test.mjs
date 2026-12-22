import {parseTestContent} from "../lib/learning-path-test.ts"
import {scene} from "../public/simulations/cinematica/scene.mjs"
import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync, existsSync} from "node:fs"
import sharp from "sharp"
import katex from "katex"
import {withLessonIllustration} from "../lib/learning-path-images.ts"
import {labs} from "../public/simulations/cinematica/models.mjs"

const local = path => new URL("../"+path,import.meta.url)
const sql = readFileSync(local("supabase/migrations/20261222_cinematica_bac.sql"),"utf8")
const course = JSON.parse(sql.split("$lessons$")[1])
const all = course.flatMap(l=>l.items)
const chapter = {slug:"cinematica",is_personalized:false}

test("Twelve short lessons retain the five URLs, covers, original illustrations and playback files",async ()=>{
  const slugs = new Set(course.map(l=>l.slug))
  assert.equal(slugs.size,12)
  for(const slug of ["traiectoria-unui-corp","viteza-medie","miscarea-rectilinie-uniforma","miscarea-uniform-variata","caderea-libera"]){
    assert.ok(slugs.has(slug))
  }
  assert.equal(all.length,111)
  const linked = []
  const images = new Set()
  for(const {slug,items} of course){
    const lesson={slug,image_url:null}
    const {image_url}=withLessonIllustration(chapter,lesson)
    assert.equal(image_url,"/images/learning-path/cinematica/"+slug+".webp")
    assert.equal(withLessonIllustration({...chapter,is_personalized:true},lesson).image_url,null)
    const meta=await sharp(local("public"+image_url).pathname).metadata()
    assert.ok(meta.width>=256 && meta.height>=256)
    assert.ok(items.length>=6 && items.length<=10)
    assert.ok(items.filter(i=>i.type==="poll").length>=2)
    assert.equal(items.filter(i=>i.data.embedUrl?.includes("?lab=")).length,1)
    for(const {data} of items){
      if(data.imageSrc) images.add(data.imageSrc)
      for(const [,url] of (data.body||"").matchAll(/!\[[^\]]+\]\(([^)]+)\)/g)) images.add(url)
      if(!data.embedUrl) continue
      const url=new URL(data.embedUrl)
      assert.equal(url.origin,"https://planck.academy")
      assert.ok(existsSync(local("public"+url.pathname)))
      if(url.search) linked.push(url.searchParams.get("lab"))
    }
  }
  assert.deepEqual(linked,Object.keys(labs))
  assert.equal(all.filter(i=>i.type==="simulation").length,18)
  assert.equal(images.size,10)
  for(const url of images) if(url.startsWith("/")) await sharp(local("public"+url).pathname).png().toBuffer()
})

test("Math renders and catalog exercises can fall back to complete graded questions",()=>{
  for(const {type,data,grila,key,problem,values} of all){
    if(type==="custom_text"){
      assert.match(data.body,/^### /)
      const stripped=data.body.replace(/(\${1,2})([^$]+)\1/g,(_,sep,tex)=>{
        katex.renderToString(tex,{throwOnError:true,displayMode:sep.length===2})
        return ""
      })
      assert.ok(!stripped.includes("$"))
    }
    if(type!=="poll") continue
    assert.ok(data.question && data.options.every(o=>o.label && o.feedback))
    assert.equal(data.options.filter(o=>o.id===data.correctAnswerId).length,1)
    assert.equal(new Set(data.options.map(o=>o.label)).size,data.options.length)
    if(grila) {
      assert.match(grila,/^FIZ-IX-\d{3}$/)
      assert.equal(data.correctAnswerId.toUpperCase(),key)
    }
    if(problem) assert.ok(values.length && values.every(Number.isFinite))
  }
  assert.equal(new Set(all.map(i=>i.grila).filter(Boolean)).size,16)
  assert.equal(new Set(all.map(i=>i.problem).filter(Boolean)).size,7)
  const problems=parseTestContent(all.at(-2).data).problems
  assert.deepEqual(problems.map(p=>p.options.find(o=>o.id===p.correctOptionId).label),
    ["60","−2 m/s","3 m/s²","36 m","Se înjumătățește"])
  assert.doesNotMatch(sql,/delete from|(?:insert into|update) public\.(?:quiz_questions|problems)\b/i)
  assert.match(sql,/c.slug = 'cinematica' and c.materie = 'fizica'/)
  assert.match(sql,/not coalesce\(c.is_personalized,false\)/)
})

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+" vs "+b)
test("Check all control combinations, including return trips, apexes and stopping points",t=>{
  let count=0
  for(const [name,lab] of Object.entries(labs)){
    const ranges=lab.controls.map(([,unit,min,max,step])=>Array.isArray(unit)
      ? unit.map((_,i)=>i) : Array.from({length:1+(max-min)/step},(_,i)=>min+i*step))
    for(const a of ranges[0]) for(const b of ranges[1]??[undefined]){
      const run=lab.run([a,b])
      const {frame,duration}=run
      assert.ok(Number.isFinite(duration) && duration>0)
      for(const k of [0,.25,.5,.75,1]){
        const f=frame(duration*k)
        assert.equal(Object.keys(f.stats).length,2)
        assert.doesNotMatch(scene(name,run,f,duration*k),/NaN|undefined|Infinity|<script/)
        for(const v of [...Object.values(f),...Object.values(f.stats)]){
          if(typeof v==="number") assert.ok(Number.isFinite(v))
        }
      }
      const end=frame(duration), peak=frame(duration/2)
      if(name==="deplasare") {close(end.x,b);close(end.stats["Drum (m)"],2*a-b)}
      if(name==="pauza") close(end.stats["Medie (m/s)"],100/(30+a))
      if(name==="intalnire") close(end.a,end.b)
      if(name==="franare") {close(end.value,0);close(end.stats["Drum (m)"],a*a/(2*b))}
      if(name==="etape") {close(end.value,0);close(end.stats["Drum (m)"],25+10*a+5*b)}
      if(name==="cadere") close(end.stats["Viteză (m/s)"],Math.sqrt(2*a*b))
      if(name==="orizontala") close(end.x,a*Math.sqrt(2*b/10))
      if(name==="verticala"||name==="oblica") close(peak.vy,0)
      if(name==="oblica") close(end.x,b*b*Math.sin(a*Math.PI/90)/10)
      if("y" in end) close(end.y,0)
      count++
    }
  }
  t.diagnostic(count+" parameter combinations")
})
