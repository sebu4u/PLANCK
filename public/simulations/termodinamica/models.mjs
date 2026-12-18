// All inputs come from bounded controls. kPa × L = J.
const ink = "#292142", violet = "#7341d9", blue = "#116699", hot = "#c34521", green = "#00715c"
export const fmt = x => (+x.toFixed(2)).toString().replace(".", ",")
const text = (x,y,s,color=ink,size=15,anchor="middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${s}</text>`
const box = (x,y,w,h,fill,r=6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
const dot = (x,y,r=5,color=violet) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const line = (points,color=ink,width=2,fill="none") =>
  `<polyline points="${points.map(p=>p.join(",")).join(" ")}" fill="${fill}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
export const figure = (drawing,alt) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 184" width="360" height="184" role="img" aria-label="${alt}" font-family="system-ui,sans-serif" font-weight="650">${box(0,0,360,184,"#f6f4fd",15)}${drawing}</svg>`
function result(drawing, values, note) {
  const alt = values.join(". ")
  const column = 360/values.length
  const row = values.map((s,i)=>text(column*(i+.5),169,s,violet,14)).join("")
  return {drawing:drawing+box(8,148,344,30,"#ebe4ff",9)+row,alt,note}
}
function bars(values, maximum) {
  return values.map(([label,value,unit,color],i) => {
    const y = 16+i*43
    return text(14,y+11,label,color,14,"start")+box(100,y,156,12,"#e3def0")+
      box(100,y,156*Math.abs(value)/maximum,12,color)+text(345,y+11,fmt(value)+" "+unit,color,14,"end")
  }).join("")
}
function cylinder(v, n, temp) {
  const top = 133-26*v
  let scene = box(26,top,148,133-top,temp>300?"#ffe2ce":"#dcecff",0)
  for(let i=0;i<n;i++) {
    const x = 39+((i*37)%128), y = top+7+((i*0.618)%1)*(126-top-7)
    scene += line([[x,y],[x+(i%2?1:-1)*6*Math.sqrt(temp/300),y]],"#9f8ac8")+dot(x,y,3.8,violet)
  }
  return scene+line([[24,14],[24,134],[176,134],[176,14]],ink,4)+
    box(95,0,10,top,ink,0)+box(27,top-7,146,8,ink,2)
}
const sample = (a,b,f) => Array.from({length:61},(_,i)=>{
  const x = a+(b-a)*i/60
  return [x,f(x)]
})
function graph(paths, xmax, ymax, xLabel="V (L)", yLabel="p (kPa)") {
  const xy = ([x,y])=>[39+262*x/xmax,126-98*y/ymax]
  let g = line([[39,14],[39,126],[320,126]])+text(48,17,yLabel,ink,13,"start")+
    text(348,141,xLabel,ink,13,"end")+text(28,140,"0",ink,12)
  for (const {points,color=violet,shade=false,markers=[]} of paths) {
    const ps = points.map(xy)
    if(shade) g += line([[ps[0][0],126],...ps,[ps.at(-1)[0],126]],"none",0,"#ddd0fa")
    g += line(ps,color,3)
    for (const [x,y,label,dx=0,dy=-9] of markers) {
      const [a,b]=xy([x,y])
      g += dot(a,b,4,color)+text(a+dx,b+dy,label,color,13)
    }
  }
  return g
}
function processLab(kind,goal) {
  const fixed = kind==="izocora"
  const power = {izobara:0,izoterma:1,adiabata:5/3}[kind]
  return {
    goal, controls:[fixed?["Temperatura","K",150,600,15,450]:["Volumul final","L",1,4,0.1,3]],
    run(x) {
      // Start from 2 L, 100 kPa, 300 K. Monoatomic, reversible.
      const v = fixed?2:x
      const pressure = z=>100*(2/z)**power
      const p = fixed?100*x/300:pressure(v)
      const t = 300*p*v/200
      const du = 1.5*(p*v-200)
      const work = fixed?0:power===0?100*(v-2):power===1?200*Math.log(v/2):-du
      const points = fixed?[[2,100],[2,p]]:sample(2,v,pressure)
      const paths = [{points,shade:true,markers:[[2,100,"A",-10,15],[v,p,"B",10,-7]]}]
      if(kind==="adiabata") paths.unshift({points:sample(1,4,z=>200/z),color:"#9991af"})
      const label = `${fmt(p)} kPa · ${fmt(t)} K`
      const drawing = graph(paths,4,kind==="adiabata"?340:220)+text(341,16,label,ink,13,"end")
      return {...result(drawing,["L = "+fmt(work)+" J","ΔU = "+fmt(du)+" J","Q = "+fmt(du+work)+" J"],
        "A are 2 L, 100 kPa și 300 K. "+(fixed?"Pistonul e blocat.":kind==="adiabata"?"Curba gri este izoterma prin A.":"Aria dă modulul lucrului mecanic.")),p,v,t,du,work}
    }
  }
}
export const labs = {
  echilibru:{
    goal:"Pune în contact două porții egale de apă. Unde se întâlnesc temperaturile?",
    controls:[["Apa caldă","°C",40,90,5,80],["Progres până la echilibru","%",0,100,5,0]],
    run(t,f) {
      const d=(t-20)*f/200, a=t-d,b=20+d
      const glass=(x,u,c)=>box(x,40,96,92,"#fff")+box(x+6,46,84,80,c)+
        text(x+48,30,fmt(u)+" °C")+line([[x,36],[x,133],[x+96,133],[x+96,36]],ink,3)
      return result(glass(40,a,`hsl(${210-(a-20)*3},80%,79%)`)+glass(224,b,`hsl(${210-(b-20)*3},80%,79%)`)+
        text(180,92,f===100?"=":"→",violet,34),["Diferență de temperatură  "+fmt(a-b)+" K"],
        f===100?"Transferul net de căldură s-a oprit.":"Apa caldă pierde exact cât primește cea rece. Sistemul este izolat.")
    }
  },
  mol:{
    goal:"Cântărește aceeași masă de heliu și de oxigen. Care probă are mai multe particule?",
    controls:[["Gaz",["He","O₂"],0,1,1,1],["Masa","g",4,32,4,16]],
    run(i,m) {
      const mu=i?32:4, n=m/mu
      let g=text(180,24,"μ = "+mu+" g/mol")
      for(let j=0;j<n*8;j++) g+=dot(37+j%16*19,46+Math.floor(j/16)*25,6,i?blue:violet)
      return result(g,["ν = "+fmt(n)+" mol",fmt(6.02*n)+" × 10²³ particule"],"Un punct reprezintă ⅛ mol. Unitatea numărată este atomul de He sau molecula de O₂.")
    }
  },
  piston:{
    goal:"Înjumătățește volumul la 300 K. Apoi mărește temperatura fără să miști pistonul.",
    controls:[["Volum","L",1,4,0.25,4],["Temperatură","K",150,600,25,300]],
    run(v,t) {
      const p=400*t/(300*v)
      return result(cylinder(v,22,t)+text(260,60,"Presiune")+text(260,90,fmt(p)+" kPa",violet,20),
        ["pV = "+fmt(p*v)+" J"],"Aceleași particule într-un spațiu mai mic lovesc mai des pereții. Liniuțele sugerează viteza.")
    }
  },
  scapari:{
    goal:"Dintr-o butelie rigidă se pierde gaz. Poți readuce presiunea la 100 kPa prin încălzire?",
    controls:[["Gaz rămas","%",25,100,5,50],["Temperatură","K",300,600,15,300]],
    run(f,t) {
      const p=f*t/300
      return result(cylinder(4,f/5,t)+text(260,54,"La început")+text(260,80,"100 kPa",ink,19)+text(260,105,"300 K"),
        ["Acum  "+fmt(p)+" kPa"],"La volum fix presiunea urmează produsul dintre cantitatea de gaz și temperatura absolută.")
    }
  },
  izocora:processLab("izocora","Gaz monoatomic la volum fix. Dublează temperatura și compară Q cu ΔU."),
  izobara:processLab("izobara","Gaz monoatomic la presiune fixă. Mută B la stânga lui A și urmărește semnul lui L."),
  izoterma:processLab("izoterma","Gaz ideal la 300 K. Compară lucrul mecanic la 1 L și la 4 L, pornind de la 2 L."),
  adiabata:processLab("adiabata","Comprimă lent un gaz monoatomic izolat termic. Care curbă urcă mai repede?"),
  coordonate:{
    goal:"Păstrează presiunea constantă și dublează volumul. Schimbă axele. Unde apare o dreaptă prin origine?",
    controls:[["Volum","L",1,4,0.25,2],["Diagramă",["p–V","V–T","p–T"],0,2,1,0]],
    run(v,i) {
      const t=150*v
      const [x,y,a,b,xl,yl]=[[v,100,4,150,"V (L)","p (kPa)"],[t,v,600,4,"T (K)","V (L)"],[t,100,600,150,"T (K)","p (kPa)"]][i]
      const points=[[a/4,i===1?1:100],[a,i===1?4:100]]
      return result(graph([{points:[[0,i===1?0:100],points[0]],color:"#bfb5da"},{points,markers:[[x,y,"A",14,0]]}],a,b,xl,yl),
        ["V = "+fmt(v)+" L","T = "+fmt(t)+" K","p = 100 kPa"],"Punctul A reprezintă aceeași stare în toate cele trei diagrame. Linia pală este o extrapolare.")
    }
  },
  lucru:{
    goal:"Gazul merge din A în B pe un segment. Obține 300 J, apoi inversează sensul.",
    controls:[["Presiunea în B","kPa",50,250,10,200],["Sens",["A → B","B → A"],0,1,1,0]],
    run(p,d) {
      const l=(100+p)*(d?-1:1)
      return result(graph([{points:[[1,100],[3,p]],shade:true,markers:[[1,100,"A",-14,0],[3,p,"B",14,0]]}],3.6,260)+
        text(112,141,"1 L",ink,12)+text(257,141,"3 L",ink,12),
        ["p medie = "+fmt((p+100)/2)+" kPa","L = "+l+" J"],"A are 1 L și 100 kPa. B are 3 L. Aria trapezului e aceeași în ambele sensuri.")
    }
  },
  bilant:{
    goal:"Gazul primește 200 J. Ce lucru trebuie să efectueze ca energia internă să rămână constantă?",
    controls:[["Căldura Q","J",-300,300,25,200],["Lucrul gazului L","J",-300,300,25,75]],
    run(q,l) {
      return result(bars([["Q",q,"J",hot],["L",l,"J",blue],["ΔU",q-l,"J",violet]],600),
        ["ΔU = Q − L = "+(q-l)+" J"],"Lungimile arată modulele. "+(q===l?"Energia internă rămâne constantă.":q>l?"Gazul câștigă energie internă.":"Gazul pierde energie internă."))
    }
  },
  caloric:{
    goal:"Încălzește un mol cu 20 K. Compară vasul rigid cu pistonul la presiune constantă.",
    controls:[["Tip de gaz",["Monoatomic","Diatomic","Poliatomic neliniar"],0,2,1,0],["Creștere","K",10,50,5,20]],
    run(i,t) {
      const l=8.31*t,u=[1.5,2.5,3][i]*l
      return result(bars([["Q la V fix",u,"J",violet],["Q la p fix",u+l,"J",hot],["Diferență",l,"J",blue]],1700),
        ["ΔU = "+fmt(u)+" J"],"Pentru același salt de temperatură, diferența dintre cele două călduri acoperă lucrul pistonului.")
    }
  },
  ciclu:{
    goal:"Parcurge cele patru laturi. Compară lucrul total în sens orar și în sens invers.",
    controls:[["Etape parcurse","",0,4,1,1],["Sens",["Orar","Antiorar"],0,1,1,0]],
    run(k,d) {
      const points=[[1,100],[1,200],[3,200],[3,100],[1,100]]
      const markers=points.slice(0,4).map(([v,p],i)=>[v,p,"ABCD"[i],v===1?-13:13,3])
      if(d) points.reverse()
      const [v,p]=points[k]
      const l=(d?[0,200,200,-200,-200]:[0,0,400,400,200])[k]
      const u=1.5*(v*p-100)
      return result(graph([{points,markers,color:"#b9adce"},{points:points.slice(0,k+1),markers:[[v,p,""]]}],3.7,240)+
        text(195,17,fmt(v)+" L · "+p+" kPa"),
        ["L = "+l+" J","ΔU = "+u+" J","Q = "+(l+u)+" J"],"Totaluri de la A pentru un gaz monoatomic. La întoarcere ΔU se anulează.")
    }
  },
  motor:{
    goal:"Motorul primește 1000 J pe ciclu. Reglează căldura cedată pentru un randament de 35%.",
    controls:[["Căldură cedată","J",300,950,25,700]],
    run(q) {
      const l=1000-q
      return result(text(180,30,"1000 J primiți",hot,18)+box(20,54,320,34,blue)+box(20,54,.32*l,34,green)+
        text(88,117,l+" J utili",green)+text(268,117,q+" J cedați",blue),
        ["η = "+fmt(l/10)+" %"],"Bara verde reprezintă energia livrată ca lucru mecanic. Restul ajunge la sursa rece.")
    }
  },
  carnot:{
    goal:"Caută două perechi de temperaturi diferite pentru care limita Carnot este 50%.",
    controls:[["Sursă caldă","K",500,1000,25,600],["Sursă rece","K",250,450,25,300]],
    run(h,c) {
      const eta=1-c/h
      return result(bars([["Caldă",h,"K",hot],["Rece",c,"K",blue],["Diferență",h-c,"K",violet]],1000),
        ["η maxim = "+fmt(100*eta)+" %"],"Raportul temperaturilor în kelvini fixează limita. Un motor ireversibil rămâne sub ea.")
    }
  },
  otto:engine(false),
  diesel:engine(true),
  rezervoare:{
    goal:"Două vase rigide de 2 L și 4 L au aceeași temperatură. Deschide robinetul și verifică presiunea finală.",
    controls:[["Presiune inițială în A","kPa",100,400,25,250],["Robinet",["Închis","Deschis · echilibru"],0,1,1,0]],
    run(p,open) {
      const mean=(2*p+400)/6,a=open?mean:p,b=open?mean:100
      const tank=(x,w,n,u)=>box(x,36,w,88,"#e3dbfc",10)+box(x+4,120-80*u/400,w-8,80*u/400,"#c0a9fa")+
         text(x+w/2,24,n)+text(x+w/2,85,fmt(u)+" kPa",ink,14)
      return result(box(100,72,60,8,open?green:ink)+box(122,63,12,26,open?green:hot)+tank(10,100,"A · 2 L",a)+tank(150,200,"B · 4 L",b),
        ["p₁V₁ + p₂V₂ = "+(2*p+400)+" J"],"Umplerea barelor indică presiunea. Temperatura finală este aceeași ca la început.")
    }
  }
}

// Dimensionless p–V coordinates, compression ratio 4, gamma 1.4.
// Set p3/p2 = 2 for Otto, V3/V2 = 2 for Diesel.
function engine(diesel) {
  const gamma=1.4, p2=4**gamma, v3=diesel?2:1, p3=diesel?p2:2*p2
  const p4=p3*(v3/4)**gamma
  const states=[[4,1],[1,p2],[v3,p3],[4,p4]]
  const legs=[sample(4,1,v=>(4/v)**gamma),states.slice(1,3),sample(v3,4,v=>p3*(v3/v)**gamma),[states[3],states[0]]]
  return {
    goal:"Urmărește ciclul "+(diesel?"Diesel":"Otto")+". Ce mărime rămâne fixă la primirea căldurii?",
    controls:[["Etapă",["1 → 2","2 → 3","3 → 4","4 → 1"],0,3,1,0]],
    run(i) {
      const paths=legs.map(points=>({points,color:"#b6a8d7"}))
      paths.push({points:legs[i],color:[violet,hot,green,blue][i],markers:states.map(([v,p],j)=>[v,p,j+1,j===0||j===3?15:-15,j===0?10:1])})
      return result(graph(paths,4.6,p3*1.1,"V/V₂","p/p₁"),
        [["Comprimare adiabatică",diesel?"Încălzire izobară":"Încălzire izocoră","Destindere adiabatică","Răcire izocoră"][i]],
        ["Pistonul comprimă gazul. Temperatura crește fără aport de căldură.",diesel?"Gazul primește căldură și împinge pistonul la presiune constantă.":"Gazul primește căldură la volum fix. Presiunea crește.","Gazul efectuează lucru mecanic pe seama energiei interne.","Gazul cedează căldură și revine la starea 1."][i])
    }
  }
}
