// SI unless the control specifies a prefix. SVG coordinates use a 312 × 162 grid.
const ink="#2b2544", purple="#6c38ce", teal="#007564", red="#ba3c1a", pale="#e8ddff"
export const format=x=>Number(x.toFixed(3)).toString().replace(".",",")
const txt=(x,y,s,c=ink,z=16)=>`<text x="${x}" y="${y}" font-size="${z}" fill="${c}">${s}</text>`
const path=(d,c=ink,w=3,fill="none")=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`
const rect=(x,y,w,h,c,stroke="none",r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}" stroke-width="2"/>`
const dot=(x,y,r=4,c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const arrow=(x,y,c=teal)=>path(`M${x-6} ${y-6}l7 6 -7 6`,c)
const resistor=(x,y,label,c=purple)=>rect(x-34,y-12,68,24,"white",c,2)+txt(x,y+5,label,c,15)
const meter=(x,y,name)=>dot(x,y,17,ink)+dot(x,y,14,"white")+txt(x,y+6,name)
export const svg=(drawing,alt)=>`<svg xmlns="http://www.w3.org/2000/svg" width="312" height="162" viewBox="0 0 312 162" role="img" aria-label="${alt}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="650">${rect(0,0,312,162,"#f7f5fe","none",14)}${drawing}</svg>`
const range=(name,unit,min,max,start,step=1)=>[name,unit,min,max,step,start]
const choose=(name,options,start=0)=>[name,options,0,options.length-1,1,start]
const lab=(goal,controls,run)=>({goal,controls,run})
const view=(drawing,values,note)=>({drawing,values,note})
const val=(name,n,unit)=>name+" = "+format(n)+" "+unit
const amps=i=>val("I",i,"A"), volts=u=>val("U",u,"V"), ohms=r=>val("R",r,"Ω"), watts=p=>val("P",p,"W")
const R=range("Rezistență","Ω",1,20,6), U=range("Tensiune","V",0,12,6)
const resistors=[range("R₁","Ω",1,12,4),range("R₂","Ω",1,12,6)]
const battery=(x,y)=>path(`M${x-15} ${y-6}h30M${x-8} ${y+6}h16`)+txt(x-19,y-11,"+",red)+txt(x-19,y+15,"−",teal)
const loop=(e,top,bottom="",closed=true)=>path("M36 71V36H105M145 36H276V130H36V83")+
  path(closed?"M105 36H145":"M105 36L139 15")+battery(36,77)+txt(71,83,e,ink,14)+top+bottom
const simple=(e,r,inner,flow=true)=>loop(e,resistor(190,36,r)+(flow?arrow(250,36):""),inner?resistor(175,130,inner,red):"")
const branches=(a,b,extra="",open=false)=>loop("12 V",path("M123 36V96H138M170 96H254V36")+
  path(open?"M138 96L166 75":"M138 96H170")+dot(123,36)+dot(254,36)+resistor(188,36,a)+resistor(211,96,b,teal)+extra)
function bars(rows){
  const max=Math.max(1,...rows.map(r=>Math.abs(r[1])))
  return rows.map(([s,x,u],i)=>{
    const y=12+i*49,c=[purple,teal,red][i]
    return txt(72,y+14,s,c,14)+txt(236,y+14,format(x)+" "+u,c)+rect(16,y+21,280,10,"#e5e0f0")+rect(16,y+21,280*Math.abs(x)/max,10,c)
  }).join("")
}
function graph(xmax,ymax,x,y,y0,y1,xLabel,yLabel){
  const px=45+225*x/xmax,py=124-91*y/ymax
  return path("M45 18V124H289",ink,2)+txt(20,14,yLabel,ink,12)+txt(289,157,xLabel,ink,12)+
    txt(25,142,"0",ink,13)+path("M45 "+(124-91*y0/ymax)+"L270 "+(124-91*y1/ymax),purple)+
    path("M45 "+py+"H"+px+"V124","#a598bc",1)+dot(px,py,5,teal)+
    (y?txt(21,py+4,format(y),teal,12):"")+(x?txt(px,140,format(x),teal,13):"")
}
export const labs={
  circuit:lab("Închide întrerupătorul. Urmărește traseul de la borna + până la borna −.",[choose("Întrerupător",["Deschis","Închis"])],on=>
    view(loop("6 V",dot(105,36)+dot(145,36)+dot(211,36,19,ink)+dot(211,36,16,on?"#ffdb68":"white")+
      path("M201 26L221 46M221 26L201 46",ink,2)+(on?arrow(166,36)+path("M270 83L276 90L282 83",teal):""),"",on),
    [on?"Bec aprins":"Bec stins",amps(on*0.5)],on?"Curentul convențional circulă prin circuitul exterior de la + la −. Becul este modelat ca rezistor de 12 Ω.":"Întreruperea oprește curentul în tot circuitul. Sursa păstrează tensiunea între borne.")),
  sarcina:lab("Obține 0,5 A în două moduri. Modifică sarcina și intervalul de timp.",[range("Sarcina trecută","C",1,12,4),range("Durată","s",1,12,4)],(q,t)=>{
    let g=rect(14,56,284,54,"#e4dbff")+path("M156 33V132",teal,3)+txt(156,23,"Secțiune de măsură",teal,15)
    for(let i=0;i<q;i++)g+=dot(25+21*i,83,7,purple)
    return view(g+arrow(289,83)+txt(156,149,"1 punct = 1 C"),[amps(q/t),val("Q",q,"C")],"Punctele reprezintă sarcina totală care trece în intervalul ales. I = Q / t.")
  }),
  tensiune:lab("Dublează sarcina la aceeași tensiune. Câtă energie primește consumatorul?",[U,range("Sarcină","C",1,6,2)],(u,q)=>
    view(simple(u+" V","Sarcină",null,u>0)+txt(198,88,u+" J pentru 1 C",teal),[volts(u),val("W",u*q,"J")],"Tensiunea arată energia transferată pentru fiecare coulomb. Înmulțește cu numărul de coulombi.")),
  ohm:lab("Reglează circuitul la 2 A. Poți păstra același curent dacă dublezi și U, și R?",[U,R],(u,r)=>
    view(simple(u+" V",r+" Ω",null,u>0)+txt(191,88,amps(u/r),teal,21),[volts(u),ohms(r)],"I = U / R. La tensiune constantă, o rezistență mai mare reduce curentul.")),
  panta:lab("Compară două drepte la 1 A. Pe ce dreaptă ai nevoie de tensiunea mai mare?",[range("Intensitate","A",0,3,1,0.5),range("Rezistență","Ω",1,6,3)],(i,r)=>
    view(graph(3,18,i,r*i,0,3*r,"I (A)","U (V)"),[volts(i*r),ohms(r)],"În U în funcție de I, panta este ΔU / ΔI = R. La origine folosește un al doilea punct.")),
  invers:lab("Compară la 6 V curenții pentru 2 Ω și 6 Ω. Ce rezistență corespunde dreptei mai abrupte?",[U,range("Rezistență","Ω",2,6,3)],(u,r)=>
    view(graph(12,6,u,u/r,0,12/r,"U (V)","I (A)"),[amps(u/r),val("Panta",1/r,"A/V")],"Acum I este pe verticală. Panta ΔI / ΔU este 1/R. Când R scade, dreapta se înclină mai mult față de orizontală.")),
  fir:lab("Dublează lungimea unui fir de cupru, apoi dublează și secțiunea. Revii la rezistența inițială?",[range("Lungime","m",10,100,40,10),range("Arie","mm²",0.5,4,1,0.5)],(l,s)=>{
    const w=2.5*l,h=26*Math.sqrt(s)
    return view(rect(156-w/2,80-h/2,w,h,"#e59255","#9f4b24",2)+txt(156,30,l+" m")+txt(156,140,format(s)+" mm²",red),
      [ohms(0.017*l/s)],"R = ρℓ / S. Aici ρ = 0,017 Ω·mm²/m. Grosimea desenată urmărește diametrul, proporțional cu √S.")
  }),
  temperatura:lab("Încălzește virtual firul de la 20 °C la 70 °C. Cu ce procent crește rezistența?",[range("Temperatura","°C",0,120,20,5)],t=>{
    const f=1+0.004*(t-20)
    return view(graph(120,15,t,10*f,9.2,14,"t (°C)","R (Ω)"),[ohms(10*f),val("ΔR/R₀",100*(f-1),"%")],"La 20 °C ai 10 Ω. Aproximăm dimensiunile constante și α = 0,004 K⁻¹. Rezistivitatea crește în același raport.")
  }),
  serie:lab("La 12 V, alege două rezistențe care împart tensiunea în 4 V și 8 V.",resistors,(a,b)=>{
    const i=12/(a+b)
    return view(loop("12 V",resistor(125,36,a+" Ω")+resistor(220,36,b+" Ω")+txt(134,67,format(i*a)+" V",purple,14)+txt(225,67,format(i*b)+" V",purple,14)+arrow(270,36)),
      [ohms(a+b),amps(i)],"Un singur drum. Curentul este același, iar căderile de tensiune se adună la 12 V.")
  }),
  paralel:lab("Obține un curent de două ori mai mare sus decât jos. Ce rezistor alegi pentru ramura de sus?",resistors,(a,b)=>
    view(branches(a+" Ω",b+" Ω",txt(183,22,format(12/a)+" A",purple,14)+txt(209,80,format(12/b)+" A",teal,14)),[ohms(a*b/(a+b)),amps(12/a+12/b)],"Ambele ramuri au 12 V. Prin rezistorul mai mic trece un curent mai mare.")),
  comutator:lab("Deschide ramura de jos. Se schimbă curentul prin rezistorul de sus?",[choose("Ramura de jos",["Închisă","Deschisă"])],open=>
    view(branches("6 Ω","3 Ω",txt(183,22,"2 A",purple,14),open),[amps(open?2:6),ohms(open?6:2)],"Sursa este ideală. Sus ai mereu 12 V și 2 A. Jos trec 4 A numai când ramura este închisă.")),
  mixt:lab("Redu schema în două etape. Compară curentul total înainte și după fiecare înlocuire.",[choose("Etapă",["Schema inițială","Redu paralelul","Redu seria"]),range("Rezistor serie","Ω",1,8,2)],(k,r)=>{
    const g=k===0?branches("6 Ω","3 Ω","")+resistor(175,130,r+" Ω",red):simple("12 V",(k===1?2:2+r)+" Ω",k===1?r+" Ω":null)
    return view(g,[ohms(r+2),amps(12/(r+2))],["Rezistoarele de 6 Ω și 3 Ω au aceleași două noduri. Rezistorul de jos, roșu, este pe drumul comun.","6 × 3 / (6 + 3) = 2 Ω. Acest bloc este în serie cu rezistorul roșu.","Ai înlocuit rețeaua cu un singur rezistor. Curentul cerut sursei a rămas același."][k])
  }),
  ocolire:lab("Închide întrerupătorul aflat peste rezistorul de 8 Ω. Observă curentul prin fiecare rezistor.",[choose("Întrerupător",["Deschis","Închis"])],on=>{
    const g=loop("12 V",resistor(210,36,"8 Ω")+path("M135 36V89H178M222 89H259V36")+
      dot(135,36)+dot(259,36)+dot(178,89)+dot(222,89)+path(on?"M178 89H222":"M178 89L211 63",teal),resistor(176,130,"4 Ω",red))
    return view(g,[val("I prin 4 Ω",on?3:1,"A"),val("I prin 8 Ω",on?0:1,"A")],
      on?"Prin firul ideal căderea de tensiune este zero, deci și pe rezistorul de 8 Ω ai 0 V.":"Cei doi rezistori sunt în serie, iar prin întrerupător nu trece curent.")
  }),
  sursa:lab("Sursa are E = 12 V. Schimbă rezistența interioară până când la borne rămân 9 V.",[R,range("Rezistență internă","Ω",0,6,1,0.5)],(r,s)=>{
    const i=12/(r+s)
    return view(simple("12 V",r+" Ω","r = "+format(s))+txt(180,82,volts(i*r),teal),[amps(i),val("u",i*s,"V")],"Rezistorul roșu modelează interiorul sursei, în Ω. Tensiunea utilă U plus căderea internă u dau 12 V.")
  }),
  limite:lab("Compară extremele doar în modelul virtual. Urmărește tensiunea la borne și curentul.",[choose("Circuit",["Deschis","Consumator","Scurtcircuit"],1)],k=>{
    const i=[0,2,6][k]
    return view(loop("12 V",(k===2?"":resistor(201,36,"4 Ω"))+dot(105,36)+dot(145,36),resistor(172,130,"r = 2 Ω",red),k!==0),
      [amps(i),volts(12-2*i)],["La mers în gol nu ai cădere internă. U = E.","Rezistența totală este 4 + 2 = 6 Ω.","În modelul de scurtcircuit, R = 0 și I = E/r. Un scurtcircuit real poate supraîncălzi sursa."][k])
  }),
  grafic:lab("Citește tensiunea la I = 0, apoi găsește punctul în care U = 0.",[range("Curent","A",0,6,2,0.5)],i=>
    view(graph(6,12,i,12-2*i,12,0,"I (A)","U (V)"),[volts(12-2*i),amps(i)],"U = E − rI. La fiecare amper în plus, tensiunea scade cu 2 V. Modulul pantei este 2 Ω.")),
  aparate:lab("Alege aparatul. Observă dacă este introdus pe traseul curentului sau între două puncte.",[choose("Aparat",["Ampermetru","Voltmetru"])],v=>
    view(simple("12 V","6 Ω",null,false)+(v?path("M133 36V95H248V36")+dot(133,36)+dot(248,36)+meter(190,95,"V"):meter(108,36,"A")),
      [v?"Indică 12 V":"Indică 2 A"],v?"Voltmetrul ideal este conectat în paralel. Prin el nu trece curent.":"Ampermetrul ideal se conectează în serie și are rezistența zero.")),
  masurare:lab("La 12 V, consumatorul de 6 Ω ar primi 2 A. Cum modifică ampermetrul real indicația?",[range("Rezistența aparatului","Ω",0,6,0,0.5)],a=>
    view(simple("12 V","6 Ω",null,false)+meter(108,36,"A"),[amps(12/(6+a)),val("U pe R",72/(6+a),"V")],"Rezistența ampermetrului se adună cu cei 6 Ω. Cu cât este mai mică, cu atât măsurarea perturbă mai puțin circuitul.")),
  voltmetru:lab("Compară cei 6 V inițiali cu indicația voltmetrului real. Mărește rezistența aparatului.",[choose("Aparat",["Ideal","Real"],1),range("Rezistență în modul real","Ω",6,120,6,6)],(real,r)=>{
    const rp=real?6*r/(6+r):6,u=12*rp/(rp+6)
    return view(loop("12 V",resistor(190,36,"6 Ω")+path("M127 36V87H255V36")+dot(127,36)+dot(255,36)+meter(190,87,"V"),resistor(176,130,"6 Ω",red)),
      [volts(u),val("I prin V",real?u/r:0,"A")],real?"Aparatul reduce rezistența echivalentă a porțiunii măsurate. Indicația se apropie de 6 V când crește rezistența sa.":"Voltmetrul ideal nu deviază curent. Cele două rezistențe împart egal tensiunea.")
  }),
  nod:lab("În nod intră curentul din stânga. Mărește curentul de sus până când săgeata de jos își schimbă sensul.",[range("Din stânga","A",1,8,5),range("Spre sus","A",0,8,2)],(a,b)=>{
    const i=a-b
    return view(path("M24 81H157V16M157 81V146")+dot(157,81,6,purple)+arrow(95,81)+txt(61,67,a+" A")+
      (b?path("M151 44L157 37L163 44",teal):"")+txt(196,41,b+" A",teal)+
      (i?path(i>0?"M151 119L157 126L163 119":"M151 126L157 119L163 126",i>0?teal:red):"")+txt(216,127,Math.abs(i)+" A",i<0?red:teal),
      [val("I spre jos",i,"A")],i<0?"Rezultatul negativ indică intrare prin ramura de jos. Suma intrărilor rămâne egală cu suma ieșirilor.":"Sarcina nu se acumulează în nod. I stânga = I sus + I jos.")
  }),
  ochi:lab("Parcurge ochiul în sens orar, de la borna −. Vezi cum se schimbă potențialul la fiecare pas.",[choose("Poziția",["La pornire","După sursă","După 2 Ω","După 4 Ω"])],k=>
    view(loop("12 V",resistor(114,36,"2 Ω")+resistor(221,36,"4 Ω"))+
      dot([36,66,167,276][k],[102,36,36,95][k],7,red)+txt(190,90,[0,12,8,0][k]+" V",purple,24),
      [["Start la 0 V","+12 V","12 − 4 = 8 V","12 − 4 − 8 = 0 V"][k]],"Prin ambele rezistoare trec 2 A. La întoarcere, suma variațiilor de potențial este zero.")),
  retea:lab("Două surse ideale alimentează nodul A prin câte 2 Ω. Reglează E₂ până când ramura din dreapta nu mai are curent.",[range("E₂","V",0,12,9)],e=>{
    const u=(12+e)/3
    return view(path("M34 79V35H278V79M34 91V138H278V91M156 35V138")+battery(34,85)+battery(278,85)+
      resistor(94,35,"2 Ω")+resistor(218,35,"2 Ω")+resistor(156,88,"2 Ω",teal)+dot(156,35)+dot(156,138)+
      txt(156,21,"A")+txt(156,156,"B")+txt(78,93,"12 V")+txt(235,93,e+" V"),
      [val("I₁",(12-u)/2,"A"),val("I₂",(e-u)/2,"A"),val("I₃",u/2,"A")],"I₁ și I₂ sunt orientați spre A, I₃ de la A la B. U între A și B este "+format(u)+" V. Verifică I₁ + I₂ = I₃.")
  }),
  generatoare:lab("Fiecare sursă are 3 V și 1 Ω. Compară grupările pe același consumator de 3 Ω.",[choose("Conectare",["Serie","Paralel"]),range("Număr de surse","",2,4,2)],(parallel,n)=>{
    const e=parallel?3:n*3,r=parallel?1/n:n
    let g=""
    for(let i=0;i<n;i++){
      const x=156+(i-(n-1)/2)*70
      if(parallel)g+=path(`M${x} 26V58M${x} 70V132`)+battery(x,64)+rect(x-9,88,18,26,"white",red,1)
      else g+=path(`M${x-35} 76h22m12 0h36M${x-13} 68v16M${x-1} 60v32`)+rect(x+9,68,17,16,"white",red,1)+txt(x,51,"+",red)
    }
    const a=156-(n-1)*35
    if(parallel)g+=path(`M${a} 26H${312-a}M${a} 132H${312-a}`)+txt(156,18,"+",red)+txt(156,154,"−")
    else g+=txt(156,129,"−     Baterie echivalentă     +")
    return view(g,[val("E",e,"V"),val("r",r,"Ω"),amps(e/(3+r))],"Roșu = rezistența internă. Desenul arată grupul de surse. Curentul este calculat pentru sarcina externă de 3 Ω.")
  }),
  baterie:lab("Ai șase celule de 2 V cu r = 0,5 Ω fiecare. Câte pui în serie pe fiecare rând pentru a obține 6 V în gol?",[choose("Celule pe rând",["1","2","3","6"],1)],k=>{
    const n=[1,2,3,6][k],m=6/n
    let g=path("M20 22H32V"+(81+(m-1)*11.5)+"M280 "+(81+(m-1)*11.5)+"V22H292")+txt(20,16,"−",teal)+txt(292,16,"+",red)
    for(let i=0;i<m;i++){
      const y=81+(i-(m-1)/2)*23
      g+=path(`M32 ${y}H280`,ink,2)+dot(32,y,3)+dot(280,y,3)
      for(let j=0;j<n;j++){
        const x=156+(j-(n-1)/2)*38
        g+=rect(x-14,y-10,28,20,"#f7f5fe","none",0)+path(`M${x-14} ${y}h9m0 -5v10m9 -14v18m0 -9h10`,purple,2)
      }
    }
    return view(g,[val("E",2*n,"V"),val("r",0.5*n/m,"Ω")],"Ramuri în paralel, "+m+". Celule în serie pe fiecare ramură, "+n+". Adună rezistențele interne dintr-un rând, apoi împarte la numărul de rânduri identice.")
  }),
  opozitie:lab("Alege sensul sursei a doua. Când se inversează curentul?",[choose("Orientare",["Concordantă","În opoziție"],1),range("E₂","V",2,12,6)],(k,e)=>{
    const i=(8+(k?-e:e))/6
    return view(path("M36 72V32H276V72M36 84V130H276V84")+battery(36,78)+(k?battery(276,78):'<g transform="rotate(180 276 78)">'+battery(276,78)+'</g>')+
      resistor(156,32,"4 Ω")+txt(75,84,"8 V")+txt(230,84,e+" V")+txt(156,112,"r₁ + r₂ = 2 Ω",red,14),
      [amps(i)],"Orientare pozitivă în sens orar. Rezistențele interne se adună mereu. "+(i<0?"Curentul real este antiorar.":i===0?"Sursele se compensează.":"Curentul real este orar."))
  }),
  inegale:lab("Două surse în paralel au fiecare r = 2 Ω. Compară tensiunea echivalentă și curentul prin fiecare sursă.",[range("E₂","V",2,12,8),range("Consumator","Ω",1,12,5)],(e,r)=>{
    const eq=(12+e)/2,u=eq*r/(r+1)
    return view(bars([["E₁",12,"V"],["E₂",e,"V"],["E echivalent",eq,"V"]]),[val("I₁",(12-u)/2,"A"),val("I₂",(e-u)/2,"A"),volts(u)],
      "Rezistența echivalentă internă este 1 Ω. Semnul negativ arată că o sursă primește curent pe la borna pozitivă. Model teoretic.")
  }),
  putere:lab("Dublează rezistența la tensiune fixă, apoi la curent fix. De ce se inversează efectul?",[choose("Regim",["U fixă · 6 V","I fix · 2 A"]),R],(k,r)=>{
    const i=k?2:6/r,u=i*r
    return view(simple(format(u)+" V",r+" Ω")+txt(193,87,watts(u*i),purple,21),[amps(i),volts(u)],k?"La curent constant, P = I²R crește odată cu R. Sursa își adaptează tensiunea.":"La tensiune constantă, P = U²/R scade când R crește.")
  }),
  joule:lab("Prin rezistorul de 3 Ω trec inițial 2 A. Dublează curentul, apoi revino la 2 A și dublează timpul. Compară căldura degajată.",[range("Curent","A",1,4,2),range("Durată","s",5,40,10,5)],(i,t)=>{
    const heat=3*i*i*t
    return view(bars([["Inițial",120,"J"],["Acum",heat,"J"]])+txt(156,142,"Q = 3 × "+i+"² × "+t+" J",red),
      [watts(3*i*i),val("Q",heat,"J")],"Pentru un rezistor constant, căldura crește proporțional cu timpul și cu pătratul curentului.")
  }),
  energie:lab("Obține 1 kWh în două moduri. De câte ori trebuie să crești timpul dacă înjumătățești puterea?",[range("Putere","W",100,1000,500,100),range("Timp","h",0.5,5,1,0.5)],(p,t)=>
    view(rect(33,30,246,94,ink)+txt(156,58,"CONTOR",pale,14)+txt(156,99,format(p*t/1000)+" kWh","white",28)+rect(33,134,246*p*t/5000,8,teal),
      [val("W",p*t*3.6,"kJ")],"W = P × t. Pentru jouli, transformă orele în secunde. 1 kWh = 3600 kJ.")),
  pierderi:lab("Sursa are 12 V și 2 Ω. Fă puterea utilă de trei ori mai mare decât pierderile.",[R],r=>{
    const i=12/(r+2)
    return view(bars([["Total",12*i,"W"],["Util",i*i*r,"W"],["Intern",2*i*i,"W"]]),[amps(i),val("η",100*r/(r+2),"%")],"Puterea totală se împarte între consumator și interiorul sursei. Raportul util/intern este R/r.")
  }),
  maxim:lab("Caută maximul puterii utile pentru o sursă de 12 V cu r = 3 Ω. Compară cu randamentul.",[range("Consumator","Ω",0,15,9)],r=>{
    const p=x=>144*x/(3+x)**2
    const points=Array.from({length:121},(_,i)=>[45+225*i/120,124-91*p(i/8)/12])
    return view(path("M45 18V124H287",ink,2)+txt(26,16,"P (W)",ink,14)+txt(275,149,"R (Ω)",ink,14)+
      path("M"+points.map(a=>a.join(" ")).join("L"),purple)+dot(45+15*r,124-91*p(r)/12,6,teal)+
      txt(90,145,"3")+txt(24,38,"12")+txt(32,140,"0"),[watts(p(r)),val("η",100*r/(r+3),"%")],
      r===3?"Ai găsit maximul. La R = r, jumătate din putere se disipă în sursă.":"Puterea utilă este E²R/(R + r)². La rezistențe foarte mari curentul este mic, chiar dacă randamentul crește.")
  }),
  nominal:lab("Becul este inscripționat 6 V, 3 W. Alege tensiunea pentru care funcționează nominal.",[range("Tensiune","V",0,9,3,0.5)],u=>
    view(loop(u+" V",dot(196,36,22,ink)+dot(196,36,19,`hsl(46,100%,${97-38*u/9}%)`)+path("M183 23L209 49M209 23L183 49",ink,2))+
      txt(185,95,"6 V · 3 W"),[watts(u*u/12),amps(u/12)],"Aproximăm becul cu 12 Ω constanți. La jumătate din tensiunea nominală obții un sfert din puterea nominală.")),
  condensator:lab("Explorează încărcarea prin 1 kΩ la 6 V. Ce se întâmplă cu intensitatea după mult timp?",[range("Timp","s",0,5,0,0.1),range("Capacitate","µF",100,1000,500,100)],(t,c)=>{
    const f=Math.exp(-1000*t/c)
    return view(simple("6 V","1 kΩ",null,false)+rect(124,105,64,46,"#f7f5fe","none",0)+
      path("M123 130H148M164 130H189M148 110V150M164 110V150")+txt(190,84,format(c)+" µF",purple),
      [val("U꜀",6*(1-f),"V"),val("I",6*f,"mA"),val("Q",6*c*(1-f),"µC")],"Inițial neîncărcat, condensatorul ajunge treptat la tensiunea sursei. În regim staționar ramura nu mai conduce.")
  })
}
