const ink="#383258", purple="#6340cd", teal="#087d70", orange="#ce5619", gray="#b9b3d2"
const nf = new Intl.NumberFormat("ro-RO",{maximumFractionDigits:2})
export const fmt = n => typeof n === "number" ? nf.format(Math.abs(n)<1e-8 ? 0 : n) : n
const line = (x,y,u,v,c=gray,w=2,dash="") =>
  `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-linecap="round"/>`
const text = (x,y,label,c=ink,anchor="middle") =>
  `<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}" font-size="15" font-weight="650">${label}</text>`
const dot = (x,y,c=purple,r=7) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="white" stroke-width="2"/>`
const rect = (x,y,w,h,c,r=5) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const path = (pts,c=purple,fill="none",dash="") =>
  `<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="${fill}" stroke="${c}" stroke-width="3" stroke-linejoin="round" stroke-dasharray="${dash}"/>`

function graph(run, f, t) {
  const ys=run.points.map(p=>p[1])
  const low=Math.min(0,...ys), high=Math.max(0,...ys) || (low ? 0 : 1)
  const X=u=>49+260*u/run.duration, Y=v=>36+100*(high-v)/(high-low)
  const pts=run.points.map(([u,v])=>[X(u),Y(v)])
  const x=X(t), y=Y(f.value)
  const trail=pts.filter(p=>p[0]<x).concat([[x,y]])
  let s=text(13,20,run.axis,ink,"start")+text(311,20,"t (s)",ink,"end")
  if(run.shade) s+=path([[49,Y(0)],...trail,[x,Y(0)]],"none","#cfc3ff")
  for(const v of new Set([high,low,0])) {
    s+=line(49,Y(v),309,Y(v),v===0?ink:gray,1.5)
    if(v===0 || Math.abs(Y(v)-Y(0))>=15) s+=text(41,Y(v)+5,fmt(v),ink,"end")
  }
  s+=line(49,31,49,139,ink,1.5)+text(49,160,0)+text(309,160,fmt(run.duration))
  let lastLabel=49
  for(const [u] of run.points.slice(1,-1)) {
    if(X(u)<286 && X(u)-lastLabel>=21) {
      s+=text(X(u),160,fmt(u))
      lastLabel=X(u)
    }
    s+=line(X(u),36,X(u),136,gray,1,"3 4")
  }
  return s+path(pts,gray,"none","5 4")+path(trail)+line(x,y,x,Y(0),teal,2,"4 4")+dot(x,y)
}

function flight(key,run,f) {
  const scale=Math.min(113/run.height,248/(run.width||1))
  const X=x=>(run.width?37:161)+x*scale, Y=y=>143-y*scale
  const x=X(f.x), y=Y(f.y)
  const pos=t=>{const p=run.frame(t);return [X(p.x),Y(p.y)]}
  let s=rect(9,150,322,7,"#bde6d9")+text(330,173,"sol",teal,"end")
  s+=path(Array.from({length:51},(_,i)=>pos(run.duration*i/50)),gray,"none","4 5")
  if(key==="orizontala") {
    s+=line(X(0),Y(run.height),X(0),143,orange,2,"3 4")+line(X(0),y,x,y,teal,2,"3 4")
    s+=dot(X(0),y,orange,9)+text(170,20,"Aceeași înălțime",teal)
  } else if(key==="cadere") {
    let previous=-20
    for(let i=0;i<run.duration;i++) {
      const [u,v]=pos(i)
      s+=dot(u,v,teal,4)
      if(v-previous>15) {
        s+=text(u+19,v+5,i+" s",teal,"start")
        previous=v
      }
    }
    s+=text(140,Y(run.height)+5,fmt(run.height)+" m",ink,"end")
  } else {
    if(key==="verticala") s+=text(138,35,fmt(run.height)+" m",ink,"end")
    const multiplier=key==="verticala"?26/(run.duration*5):1.12
    const dx=(f.vx||0)*multiplier, dy=-f.vy*multiplier
    if(Math.hypot(dx,dy)>3) {
      const angle=Math.atan2(dy,dx)
      const tip=a=>[x+dx-7*Math.cos(a),y+dy-7*Math.sin(a)]
      s+=line(x,y,x+dx,y+dy,orange,3)+path([tip(angle-.55),[x+dx,y+dy],tip(angle+.55)],orange)
    }
    if(key==="oblica") s+=text(330,20,"vᵧ = "+fmt(f.vy)+" m/s",orange,"end")
  }
  return s+dot(x,y,purple,key==="orizontala" && f.x===0?5:8)
}

function vehicle(x,y,color,dir=1) {
  return `<g transform="translate(${x} ${y}) scale(${dir} 1)">`+
    rect(-15,-17,24,16,color,7)+rect(-10,-14,14,10,"#dff6ff",3)+rect(-21,-7,42,14,color)+
    dot(-12,7,ink,5)+dot(12,7,ink,5)+rect(15,-4,5,4,"#ffe066",1)+"</g>"
}

export function scene(key,run,f,t) {
  if(run.axis) return graph(run,f,t)
  if(run.height) return flight(key,run,f)
  if(key==="intalnire"){
    const X=d=>31+278*d/run.length, a=X(f.a), b=X(f.b)
    return text(14,24,"6 m/s →",purple,"start")+text(326,24,run.same?"4 m/s →":"← 4 m/s",teal,"end")+
      line(15,77,325,77)+line(15,143,325,143)+line(a,79,a,105,purple,2,"3 4")+
      line(a,105,b,105,orange,3)+line(b,105,b,116,teal,2)+vehicle(a,65,purple)+vehicle(b,131,teal,run.same?1:-1)
  }
  if(key==="deplasare"){
    const X=d=>24+29*d
    let s=line(24,118,314,118)+text(17,25,"Dus →",purple,"start")+text(323,25,"← Întors",teal,"end")
    for(let i=0;i<=10;i++) s+=line(X(i),115,X(i),123)+text(X(i),143,i)
    return s+text(320,165,"m")+path([[24,55],[X(f.peak),55],[X(f.peak),88],[X(f.end),88]],gray,"none","4 5")+
      line(24,55,X(Math.min(t,f.peak)),55,purple,5)+(f.returning?line(X(f.peak),88,X(f.x),88,teal,5):"")+
      line(X(f.x),f.returning?88:55,X(f.x),117,ink,1,"3 4")+dot(X(f.x),f.returning?88:55,f.returning?teal:purple)
  }
  if(key==="pauza"){
    const x=31+2.78*f.d
    return text(170,30,f.phase,purple)+line(31,103,309,103)+line(31,103,x,103,teal,5)+
      [0,60,100].map(d=>text(31+2.78*d,131,d+" m")).join("")+vehicle(x,90,purple)+text(198,158,"Pauză "+f.pause+" s",teal)
  }
  const station=209+28*f.station, train=110+28*f.train
  let s=line(8,145,332,145,ink,4)+rect(station-3,46,6,90,teal)+rect(station-39,15,78,35,teal)+text(station,38,"Gară","white")
  s+=rect(train-46,68,92,62,purple,13)+rect(train-36,76,72,37,"#dbf0ff")
  return s+dot(train,88,orange,9)+rect(train-10,98,20,15,orange,5)+dot(train-26,134,ink,10)+dot(train+26,134,ink,10)
}
