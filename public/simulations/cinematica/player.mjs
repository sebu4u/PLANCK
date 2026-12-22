import {fmt,scene} from "./scene.mjs"
import {labs} from "./models.mjs"

const $ = id => document.getElementById(id)
const key = new URLSearchParams(location.search).get("lab")
const lab = Object.hasOwn(labs, key) ? labs[key] : labs.reper
const values = lab.controls.map(c => c.at(-1))

// Keep the clock rate fixed within each experiment, so changing a parameter
// cannot make long and short trips look as though they take the same time.
const rate = ({pauza:4,intalnire:4,franare:2,etape:2,oblica:0.5,orizontala:0.5,verticala:0.5,cadere:0.5})[key] ?? 1
let run, progress=0, playing=false, last=0, raf
const stats=[...document.querySelectorAll(".stat")]
function render(){
  const t=progress*run.duration, f=run.frame(t)
  $("stage").innerHTML=scene(key,run,f,t)
  $("clock").textContent=fmt(t)+" / "+fmt(run.duration)+" s"
  $("time").value=progress
  $("time").setAttribute("aria-valuetext",$("clock").textContent)
  const labels=Object.entries(f.stats).map(([label,n],i)=>{
    stats[i].firstElementChild.textContent=label
    stats[i].lastElementChild.textContent=fmt(n)
    return label+" "+fmt(n)
  })
  $("stage").setAttribute("aria-label",labels.join(", "))
  $("play").textContent=playing?"Pauză":progress===1?"Reia":progress?"Continuă":"Pornește"
}
function pause(){
  cancelAnimationFrame(raf)
  playing=false
}
function jump(p){
  pause()
  progress=p
  render()
}
function tick(now){
  progress=Math.min(1,progress+(now-last)*rate/(1000*run.duration))
  last=now
  if(progress===1) pause()
  else raf=requestAnimationFrame(tick)
  render()
}
$("play").onclick=()=>{
  if(playing) return jump(progress)
  if(progress===1) progress=0
  playing=true
  last=performance.now()
  raf=requestAnimationFrame(tick)
  render()
}
$("time").oninput=e=>{
  const ratio=Number(e.target.value)
  const time=ratio*run.duration
  // Snap near whole seconds on touchscreens without sacrificing the endpoints.
  const second=Math.round(time)
  jump(e.target.matches(":active") && ratio!==1 && second>0 && second<run.duration && Math.abs(time-second)<0.06
    ? second/run.duration : ratio)
}
$("peak").hidden=!["verticala","oblica"].includes(key)
$("peak").onclick=()=>jump(.5)
document.addEventListener("visibilitychange",()=>{if(document.hidden) jump(progress)})
$("prompt").textContent=lab.prompt
function refresh(){
  run=lab.run(values)
  jump(progress)
}
if(rate!==1) $("speed").textContent=" · "+fmt(rate)+"×"
function setup(){
  $("params").replaceChildren()
  lab.controls.forEach(([label,unit,min,max,step,initial],i)=>{
    if(Array.isArray(unit)){
      const field=document.createElement("fieldset")
      field.innerHTML=`<legend>${label}</legend><div class="row"></div>`
      unit.forEach((name,j)=>{
        const btn=document.createElement("button")
        btn.textContent=name
        btn.setAttribute("aria-pressed",j===values[i])
        btn.onclick=()=>{
          values[i]=j
          for(const b of field.querySelectorAll("button")) b.setAttribute("aria-pressed",b===btn)
          refresh()
        }
        field.lastElementChild.append(btn)
      })
      $("params").append(field)
    } else {
      const group=document.createElement("div")
      group.innerHTML=`<label for="p${i}">${label}<output>${initial} ${unit}</output></label>
        <input id="p${i}" type="range" min="${min}" max="${max}" step="${step}" value="${initial}">`
      group.lastElementChild.oninput=e=>{
        values[i]=Number(e.target.value)
        group.querySelector("output").textContent=values[i]+" "+unit
        refresh()
      }
      $("params").append(group)
    }
  })
  refresh()
}
$("reset").onclick=()=>{
  progress=0
  lab.controls.forEach((c,i)=>values[i]=c.at(-1))
  setup()
}
setup()
