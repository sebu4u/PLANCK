// Diagrams use screen coordinates (positive y down). Each control is
// [label, unit or choices, minimum, maximum, step, initial value].
const ink="#262041", blue="#3051b5", red="#c93b38", teal="#007664", violet="#7139cf", grey="#b9b6d2"
const rad=a=>a*Math.PI/180
export const format=x=>String(Number(x.toFixed(4))).replace(".",",")
const val=(name,x,unit)=>name+" = "+format(x)+" "+unit
const esc=s=>s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;")
const text=(x,y,s,c=ink,z=16)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${z}">${s}</text>`
const path=(d,c=ink,w=2.5,fill="none")=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}"/>`
const line=(x,y,u,v,c,w)=>path(`M${x} ${y}L${u} ${v}`,c,w)
const rect=(x,y,w,h,c,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const ellipse=(x,y,a,b,c,fill="none",w=2)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" stroke="${c}" stroke-width="${w}" fill="${fill}"/>`
const dot=(x,y,r,c)=>ellipse(x,y,r,r,c,c,0)
const arrow=(x,y,u,v,c=teal,w=3)=>{
  const a=Math.atan2(v-y,u-x),len=Math.min(9,Math.hypot(u-x,v-y)*0.45)
  const dx=len*Math.cos(a),dy=len*Math.sin(a)
  return line(x,y,u,v,c,w)+path(`M${u-dx+dy*.6} ${v-dy-dx*.6}L${u} ${v}L${u-dx-dy*.6} ${v-dy+dx*.6}`,c,w)
}
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("")
const magnet=(x,y,nRight,w=94)=>rect(x,y,w,34,nRight?red:blue)+rect(x,y,w/2+2,34,nRight?blue:red)+
  text(x+w*.25,y+23,nRight?"S":"N","white",18)+text(x+w*.75,y+23,nRight?"N":"S","white",18)
const cross=(x,y,out,c=blue,r=12)=>ellipse(x,y,r,r,c,"white")+(out?dot(x,y,r*.33,c):
  line(x-r*.48,y-r*.48,x+r*.48,y+r*.48,c,2)+line(x+r*.48,y-r*.48,x-r*.48,y+r*.48,c,2))
const range=(name,unit,min,max,start,step=1)=>[name,unit,min,max,step,start]
const pick=(name,choices,start=0)=>[name,choices,0,choices.length-1,1,start]
const lab=(goal,controls,run)=>({goal,controls,run})
const view=(drawing,values,note,alt)=>({drawing,values,note,alt})
export const svg=(drawing,alt="")=>`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180" role="img" aria-label="${esc(alt)}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="650">${rect(0,0,320,180,"#f6f5fd",16)}${drawing}</svg>`
const direction=pick("Sensul curentului",["Iese din pagină","Intră în pagină"])
const field=pick("Câmpul B",["Intră în pagină","Iese din pagină"])
const charge=pick("Semnul sarcinii",["Pozitivă","Negativă"])
const angle=range("Unghi","°",0,180,60,15)
const induction=range("Inducție","mT",0,500,200,50)
const turns=range("Spire","",100,500,200,100)
const compass=(x,y,a)=>{
  const dx=23*Math.cos(a),dy=23*Math.sin(a)
  return ellipse(x,y,28,28,ink,"white")+arrow(x,y,x+dx,y+dy,red,4)+line(x,y,x-dx*.8,y-dy*.8,blue,4)+dot(x,y,3,ink)
}
const wireField=(x,y,out)=>repeat(3,i=>ellipse(x,y,23+18*i,23+18*i,grey))+cross(x,y,out)
const gauge=(x,y,a)=>ellipse(x,y,39,39,ink,"white")+text(x,y-20,"0",ink,13)+text(x-26,y+1,"−")+text(x+26,y+1,"+")+
  arrow(x,y+17,x+23*Math.sin(a),y+17-29*Math.cos(a),red)+dot(x,y+17,4,ink)
const bars=(a,b,max,unit)=>repeat(2,i=>{
  const y=43+i*72,v=i?b:a,c=i?teal:violet
  return text(58,y,i?"Final":"Inițial",c)+text(233,y,format(v)+" "+unit,c)+rect(22,y+10,276,15,"#e3e1f3")+rect(22,y+10,276*v/max,15,c)
})
export const labs={
  poli:lab("Întoarce al doilea magnet. Urmărește ce poli se află față în față și cum se schimbă forțele.",[pick("Magnetul din dreapta",["S spre primul","N spre primul"])],same=>{
    const d=same?-1:1
    return view(magnet(30,72,true)+magnet(196,72,!same)+arrow(77,53,77+53*d,53)+arrow(243,53,243-53*d,53)+
      text(160,143,same?"N lângă N":"N lângă S"),[same?"Respingere":"Atracție"],"Săgețile verzi arată forțele asupra magneților. Au aceeași mărime și sensuri opuse.")
  }),
  busola:lab("Mută busola deasupra și lângă magnet. Apoi întoarce magnetul. Unde arată vârful roșu?",
    [pick("Locul busolei",["Deasupra","La dreapta","Dedesubt","La stânga"]),pick("Polul din dreapta",["N","S"])],(k,flip)=>{
      const x=[160,272,160,48][k],y=[37,90,143,90][k],right=Boolean(k%2)!==Boolean(flip)
      const g=repeat(2,i=>path(i?"M216 90C309 90 247 37 160 37S11 90 104 90":"M216 90C309 90 247 143 160 143S11 90 104 90",grey,2))+
        line(12,90,308,90,grey)+magnet(104,73,!flip,112)+compass(x,y,right?0:Math.PI)
      return view(g,[right?"B spre dreapta":"B spre stânga"],"Capătul nordic, roșu, indică sensul câmpului local. În exteriorul magnetului urmărești liniile de la N spre S.")
    }),
  fir:lab("Privește firul în secțiune. Mută punctul de observație pe cerc și inversează curentul.",[direction,pick("Punctul P",["Dreapta","Sus","Stânga","Jos"])],(k,p)=>{
    const a=rad(90*p),x=160+59*Math.cos(a),y=90-59*Math.sin(a),s=k?1:-1
    return view(wireField(160,90,!k)+dot(x,y,5,violet)+arrow(x,y,x+39*s*Math.sin(a),y+39*s*Math.cos(a))+text(x+18,y+18,"P",violet),
      ["B spre "+["sus","stânga","jos","dreapta"][(p+2*k)%4],k?"Sens orar":"Sens antiorar"],"Degetul mare al mâinii drepte arată sensul curentului. Celelalte degete se curbează în sensul câmpului.")
  }),
  distanta:lab("Dublează distanța față de fir, apoi dublează și curentul. Compară cu valoarea inițială.",[range("Curent","A",1,10,4),range("Distanță","cm",1,10,3)],(i,r)=>{
    const b=20*i/r,x=64+20*r
    return view(cross(64,101,true)+line(64,121,x,121,grey)+text((64+x)/2,150,r+" cm")+dot(x,101,5,violet)+arrow(x,101,x,101-8-4.5*Math.sqrt(b))+text(160,23,"Fir lung în aer"),
      [val("B",b,"µT")],"B este proporțional cu I/r. Săgeata indică sensul, iar valoarea numerică arată modulul inducției magnetice.")
  }),
  spira:lab("Privește spira din față. Schimbă sensul curentului și apoi raza. Ce se modifică în centru?",
    [pick("Curent de 2 A",["Antiorar","Orar"]),range("Rază","cm",2,8,4)],(k,r)=>{
      const a=25+5*r
      return view(ellipse(160,90,a,a,violet,"none",4)+arrow(160+(k?-10:10),90-a,160+(k?10:-10),90-a,violet)+cross(160,90,!k,teal)+text(160,90+a+19,"I = 2 A",violet,14),
        [val("B",40*Math.PI/r,"µT"),k?"B intră":"B iese"],"În aer, pentru o spiră circulară, B în centru este μ₀I/(2R). Închide degetele în sensul curentului. Degetul mare arată B.")
    }),
  semn:lab("Viteza inițială este spre dreapta. Inversează pe rând sarcina și câmpul. Când revii la forța inițială?",[charge,field],(q,b)=>{
    const up=q===b
    return view(repeat(4,i=>repeat(3,j=>cross(40+80*i,32+j*58,b,grey,8)))+arrow(160,90,234,90,violet)+text(238,78,"v",violet)+
      arrow(160,90,160,up?29:151)+text(176,up?32:155,"F",teal)+dot(160,90,14,q?blue:red)+text(160,96,q?"−":"+","white",19),
      [up?"Forța în sus":"Forța în jos",b?"B iese":"B intră"],"Pentru q pozitiv folosești v × B. Schimbarea unui singur sens inversează forța. Două inversări se compensează.")
  }),
  unghi:lab("O sarcină de 2 µC se deplasează cu 1 000 m/s în 0,5 T. Caută toate unghiurile pentru care forța dispare.",[angle],a=>{
    const t=rad(a)
    return view(arrow(160,120,271,120,blue)+text(285,127,"B",blue)+
      arrow(160,120,160+75*Math.cos(t),120-75*Math.sin(t),violet)+text(160+91*Math.cos(t),112-82*Math.sin(t),"v",violet)+dot(160,120,5,ink)+text(160,156,"α = "+a+"°"),
      [val("F",Math.sin(t),"mN")],"Contează componenta vitezei perpendiculară pe B. Pentru 0° și 180° ea este zero. La 90° întreaga viteză este perpendiculară.")
  }),
  orbita:lab("Urmărește un proton lansat perpendicular pe B. Dublează viteza și observă cum se schimbă raza cercului.",
    [range("Viteză","km/s",100,400,200,100),range("Inducție","mT",100,400,200,100)],(v,b)=>{
      const r=1.67/1.6*v/b,a=9+11*r
      return view(ellipse(138,84,a,a,violet)+dot(138,84,3,ink)+dot(138,84+a,5,red)+arrow(138,84+a,206,84+a,violet)+text(220,90+a,"v",violet)+
        arrow(138,84+a,138,84+a-Math.min(36,a))+text(138-a-16,89,"F",teal)+cross(272,41,false)+text(272,73,"B",blue)+text(154,165,"Traiectoria protonului",ink,14),
        [val("R",r,"cm")],"Raza desenată este orientativă. B intră în pagină. Forța schimbă direcția vitezei. Folosim m = 1,67 × 10⁻²⁷ kg și q = 1,6 × 10⁻¹⁹ C.")
    }),
  elice:lab("Schimbă direcția inițială a vitezei față de B, păstrând modulul ei. Compară 0°, 45° și 90°.",[range("Unghi","°",0,90,45,15)],a=>{
    const v=Math.cos(rad(a)),u=Math.sin(rad(a))
    // Oblique projection of a helix, with the axis along the magnetic field.
    const points=Array.from({length:301},(_,i)=>{
      const t=6*Math.PI*i/300
      return [160+(i-150)*.8*v+22*u*Math.cos(t),99+44*u*Math.sin(t)]
    })
    return view(arrow(48,22,272,22,teal)+text(289,28,"B",teal)+line(24,99,296,99,grey,1)+
      path("M"+points.join("L"),violet,3)+dot(...points[0],5,red),
      [a===0?"Dreaptă":a===90?"Cerc văzut oblic":"Elice",val("v∥/v",v,"")],
      "Punctul roșu marchează pornirea. Componenta paralelă determină avansul de-a lungul axei, iar cea perpendiculară determină raza.")
  }),
  laplace:lab("Un fir de 20 cm este perpendicular pe B = 0,5 T, orientat în pagină. Inversează curentul prin fir.",[range("Curent","A",-5,5,2)],i=>{
    const g=repeat(4,n=>repeat(2,j=>cross(45+77*n,38+103*j,false,grey,10)))+line(23,90,297,90,"#cc8d56",9)
    return view(g+(i?arrow(160,90,160+Math.sign(i)*85,90,violet,4)+arrow(160,90,160,90-12*i,teal,3)+text(177,95-12*i,"F",teal):""),
      [val("F",Math.abs(i)/10,"N"),i===0?"Fără curent":i>0?"În sus":"În jos"],"Săgeata mov indică sensul convențional al curentului. La un curent negativ săgeata se întoarce, iar forța își schimbă și ea sensul.")
  }),
  fire:lab("Două fire lungi sunt parcurse de curenți de 5 A fiecare. Schimbă sensul celui de-al doilea curent, apoi distanța.",[pick("Curenții",["Același sens","Sensuri opuse"]),range("Distanță","cm",2,12,6)],(op,d)=>{
    const a=35+5*d,s=op?-1:1
    return view(repeat(2,k=>{
      const x=160+(k?1:-1)*a,down=op&&k
      return line(x,19,x,150,"#d69457",8)+arrow(x,down?32:67,x,down?67:32,violet,4)+arrow(x,101,x+(k?-1:1)*s*(14+40/d),101)+text(x,170,k?"I₂":"I₁")
    })+text(160,142,d+" cm",ink,14),[op?"Respingere":"Atracție",val("F/ℓ",500/d,"µN/m")],"Fiecare fir se află în câmpul celuilalt. Chiar și pentru curenți inegali, forțele pe lungimi egale sunt egale în modul și opuse.")
  }),
  suma:lab("Două fire aflate la 8 cm unul de altul au câte 4 A. Mută punctul P între ele. Poți anula câmpul?",[pick("Curenți",["Ambii ies","Al doilea intră"]),range("De la firul 1","cm",1,7,4)],(op,d)=>{
    const x=40+30*d,b1=80/d,b2=(op?1:-1)*80/(8-d),b=b1+b2
    return view(cross(40,91,true)+cross(280,91,!op)+line(56,91,264,91,grey)+text(40,127,"1")+text(280,127,"2")+
      dot(x,91,5,ink)+arrow(x-9,91,x-9,91-5*Math.sqrt(b1),violet)+arrow(x+9,91,x+9,91-Math.sign(b2)*5*Math.sqrt(Math.abs(b2)),teal)+
      text(x,28,"P")+text(160,160,"B₁ mov   •   B₂ verde",ink,14),
      [val("B",Math.abs(b),"µT"),b>0?"În sus":b<0?"În jos":"Câmp nul"],"Aduni vectorii în P. Între curenți de același sens câmpurile se opun. Între curenți de sensuri contrare câmpurile se adună în modul.")
  }),
  solenoid:lab("Privește o bobină dinspre capătul stâng. Găsește sensul curentului pentru care acest capăt devine nord.",[pick("Privit din stânga",["Antiorar","Orar"])],k=>{
    const g=repeat(12,i=>ellipse(80+i*14.5,91,13,39,violet,"none",3))+
      path("M255 90 C307 90 300 24 160 24 S13 90 66 90 M255 90 C307 90 300 156 160 156 S13 90 66 90",grey)+
      line(62,91,258,91,"#f6f5fd",10)+arrow(k?70:250,91,k?250:70,91)+arrow(k?187:133,24,k?133:187,24,teal)+
      text(24,49,k?"S":"N",k?blue:red,19)+text(297,49,k?"N":"S",k?red:blue,19)
    return view(g,[k?"Stânga este S":"Stânga este N",k?"B spre dreapta":"B spre stânga"],"În interior, B este orientat de la S la N. Privit dinspre polul nord, curentul prin spire circulă antiorar.")
  }),
  densitate:lab("Bobina lungă are 40 cm și miez de aer. Obține același câmp folosind de două ori mai multe spire.",[turns,range("Curent","A",0,4,2,0.5)],(n,i)=>{
    const count=n/20
    return view(repeat(count,k=>ellipse(46+k*228/(count-1),89,12,42,violet,"none",2.5))+
      line(30,89,290,89,"#f6f5fd",10)+(i?arrow(45,89,45+13+200*n*i/2000,89,teal,3):"")+text(160,27,"1 buclă desenată = 20 spire",ink,14)+text(160,160,"ℓ = 0,40 m"),
      [val("n",n/.4,"spire/m"),val("B",Math.PI*.001*n*i,"mT")],"În centrul unui solenoid lung, B ≈ μ₀NI/ℓ. Câmpul depinde de produsul NI dacă lungimea și mediul rămân aceleași.")
  }),
  miez:lab("Compară domeniile dintr-un miez de fier moale când curentul este oprit, apoi când îl inversezi.",[pick("Curent",["Oprit","Sens direct","Sens invers"])],k=>{
    const g=rect(15,35,290,110,"#e7e2f5",12)+repeat(18,i=>{
      const x=42+i%6*47,y=55+Math.floor(i/6)*35
      const a=k===0?i*Math.PI/3:(k===1?0:Math.PI)+.24*Math.sin(i)
      const dx=12*Math.cos(a),dy=12*Math.sin(a)
      return arrow(x-dx,y-dy,x+dx,y+dy,violet,2.4)
    })
    return view(g+text(160,21,"Domenii magnetice",ink,15)+(k?arrow(k===1?74:246,161,k===1?246:74,161):""),
      [k===0?"Efect net mic":k===1?"Spre dreapta":"Spre stânga"],
      "Model calitativ. Săgețile mov reprezintă magnetizarea locală. Într-un miez real unele domenii cresc în detrimentul altora și poate rămâne magnetizare după oprire.")
  }),
  flux:lab("Rotește suprafața de 100 cm² în câmpul uniform de 0,2 T. Unghiul este măsurat între B și normala n.",[angle],a=>{
    const t=rad(a),x=Math.cos(t),y=Math.sin(t)
    const g=repeat(5,k=>arrow(20,33+30*k,300,33+30*k,grey,2))+text(290,22,"B",blue)+
      line(160-68*y,90-68*x,160+68*y,90+68*x,violet,7)+arrow(160,90,160+56*x,90-56*y,teal)+text(160+75*x,95-75*y,"n",teal)+
      dot(160,90,4,ink)+text(45,170,a+"°")
    return view(g,[val("Φ",2*x,"mWb")],"Linia mov este suprafața privită din lateral. Săgeata verde este perpendiculară pe ea. Semnul se schimbă la trecerea prin 90°.")
  }),
  arie:lab("Câmpul este perpendicular pe suprafață. Modifică aria și inducția astfel încât fluxul să rămână 1 mWb.",[induction,range("Arie","cm²",10,100,50,10)],(b,s)=>{
    const a=12*Math.sqrt(s)
    return view(rect(160-a/2,90-a/2,a,a,"#e1d4ff")+repeat(7,i=>repeat(5,j=>b?cross(40+40*i,22+34*j,true,blue,3+b/110):"")),
      [val("Φ",b*s*.0001,"mWb")],"În această orientare Φ = BS. Fiecare cm² înseamnă 10⁻⁴ m². Cercurile indică un câmp orientat spre tine.")
  }),
  lenz:lab("Apropie și îndepărtează magnetul de bobina închisă. Ce indică aparatul atunci când magnetul stă pe loc?",
    [pick("Mișcarea magnetului",["Apropiere","Repaus","Îndepărtare"]),pick("Pol spre bobină",["N","S"])],(k,p)=>{
      const s=(1-k)*(p?-1:1)
      return view(magnet(24,78,!p,80)+(s?arrow(k===0?28:99,56,k===0?99:28,56):"")+
        repeat(6,i=>ellipse(150+11*i,94,12,34,violet))+text(163,42,s>0?"N indus":s<0?"S indus":"I = 0",ink,14)+
        gauge(268,95,s)+text(160,160,"Privim bobina dinspre magnet",ink,14),
        [s>0?"Curent antiorar":s<0?"Curent orar":"Curent nul"],s?"La apropiere bobina prezintă un pol de același fel. La îndepărtare prezintă polul opus. Deviația arată sensul curentului.":"Există flux, dar acesta este constant. După stabilizare nu se mai induce tensiune.")
    }),
  faraday:lab("Fluxul printr-o spiră pornește de la 2 mWb. Compară aceeași schimbare realizată în intervale diferite.",[range("Flux final","mWb",0,6,5),range("Durată","ms",20,100,60,10)],(p,t)=>{
    const e=-100*(p-2)/t
    return view(path("M45 31V144H296",ink,2)+text(65,19,"Φ (mWb)",ink,14)+text(299,161,"ms",ink,13)+
      line(45,110,45+2.2*t,144-17*p,violet,4)+dot(45,110,4,teal)+dot(45+2.2*t,144-17*p,5,teal)+text(25,115,"2")+text(45+2.2*t,163,t,teal,13)+text(236,19,"100 spire",ink,14),
      [val("ΔΦ",p-2,"mWb"),val("e",e,"V")],"e = −NΔΦ/Δt. Linia dreaptă arată un ritm constant de variație. Raportul mWb/ms are aceeași valoare numerică în Wb/s.")
  }),
  bara:lab("Bara de 50 cm se deplasează pe șine într-un câmp de 0,4 T orientat în pagină. Inversează viteza.",[range("Viteză","m/s",-5,5,2)],v=>{
    const g=repeat(6,i=>repeat(2,j=>cross(57+40*i,66+50*j,false,grey,9)))+path("M287 37H29V145H287")+
      line(156,31,156,151,violet,9)+(v?arrow(156,91,156+23*v,91)+text(155,24,v>0?"+":"−",red,19)+text(155,174,v>0?"−":"+",red,19):"")
    return view(g,[val("|e|",.2*Math.abs(v),"V"),v>0?"Antiorar":v<0?"Orar":"I = 0"],
      "Săgeata indică viteza. Spre dreapta crește aria circuitului, deci crește fluxul în pagină. Curentul indus produce un câmp spre tine. Neglijăm autoinducția.")
  }),
  generator:lab("Urmărește o rotație uniformă a spirei. Compară fluxul maxim cu momentul în care tensiunea este maximă în modul.",[range("Rotație","°",0,360,90,15)],a=>{
    const x=30+a*260/360,phi=Math.cos(rad(a)),e=Math.sin(rad(a))
    const curve=(fn,c)=>path("M"+Array.from({length:121},(_,i)=>[30+260*i/120,85-45*fn(rad(i*3))]).join("L"),c)
    const g=line(30,85,290,85,grey)+line(x,30,x,139,ink,1)+curve(Math.cos,blue)+curve(Math.sin,red)+
      dot(x,85-45*phi,5,blue)+dot(x,85-45*e,5,red)+text(75,21,"Flux",blue)+text(229,21,"Tensiune",red)+text(160,164,a+"°")
    return view(g,[val("Φ/Φmax",phi,""),val("e/emax",e,"")],"Fiecare mărime este raportată la maximul ei. Când fluxul trece prin zero se schimbă cel mai repede. Tensiunea își inversează sensul la fiecare jumătate de tură.")
  }),
  auto:lab("Bobina de 200 mH pornește de la 2 A. Fă tensiunea autoindusă pozitivă, apoi adu-o la zero.",[range("Curent final","A",0,5,4),range("Durată","ms",20,200,100,20)],(i,t)=>{
    const e=-200*(i-2)/t
    return view(bars(2,i,5,"A"),[val("ΔI",i-2,"A"),val("e",e,"V")],i===2?"Curentul constant creează câmp, dar fluxul propriu nu se schimbă.":"Presupunem o variație liniară. e = −LΔI/Δt. Tensiunea se opune schimbării curentului, inclusiv atunci când acesta scade.")
  }),
  energie:lab("Dublează curentul prin bobină. Compară energia finală cu cea de la 1 A.",[range("Curent","A",0,5,2,.5),range("Inductanță","mH",100,500,200,100)],(i,l)=>{
    const w=l*i*i/2
    return view(bars(l/2,w,Math.max(w,l/2),"mJ"),[val("W",w,"mJ"),"Raport "+format(i*i)],"La 1 A energia este "+format(l/2)+" mJ. Energia câmpului este proporțională cu pătratul curentului.")
  }),
  tranzitoriu:lab("Un circuit cu R = 10 Ω și L = 0,2 H este conectat la 10 V sau lăsat să se descarce prin rezistor. Compară primele 20 ms.",
    [pick("Regim",["Conectare","Descărcare"]),range("Timp","ms",0,100,20,5)],(k,t)=>{
      const f=x=>k?Math.exp(-x/20):1-Math.exp(-x/20)
      const g=path("M43 32V140H285",ink,2)+text(32,19,"I (A)",ink,14)+text(305,160,"ms",ink,12)+text(24,46,"1")+text(24,145,"0")+
        path("M"+Array.from({length:101},(_,j)=>[43+2.3*j,140-100*f(j)]).join("L"),violet,3)+line(43+2.3*t,140,43+2.3*t,140-100*f(t),grey,2)+dot(43+2.3*t,140-100*f(t),5,teal)+text(43+2.3*t,161,t,teal,14)
      return view(g,[val("I",f(t),"A"),"τ = 20 ms"],k?"Cu un drum închis prin rezistor, curentul scade treptat de la 1 A. Energia câmpului se transformă în căldură.":"Curentul pornește de la zero și se apropie de 1 A. În timpul τ = L/R ajunge la circa 63% din valoarea finală.")
    })
}
