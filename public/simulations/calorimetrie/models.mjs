const decimal = new Intl.NumberFormat("ro-RO", { maximumFractionDigits: 2 })
export const fmt = n => decimal.format(n)
const blue = "#146bc1", red = "#d74419", navy = "#232151"
const label = (x,y,text,anchor="middle",color=navy) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}">${text}</text>`

// Keep diagram geometry in a single viewBox so text and controls fit narrow cards.
function thermometer(x, name, t) {
  const h = 70 * (t + 20) / 120
  const ink = t >= 35 ? red : blue
  return `<rect x="${x-7}" y="29" width="14" height="84" rx="7" fill="white" stroke="${navy}" stroke-width="2"/>
    <rect x="${x-4}" y="${105-h}" width="8" height="${h+4}" rx="4" fill="${ink}"/>
    <circle cx="${x}" cy="112" r="11" fill="${ink}" stroke="${navy}" stroke-width="2"/>
    ${[0,25,50,75,100].map(n=>`<path d="M${x+11} ${105-70*(n+20)/120}h6" stroke="${navy}"/>`).join("")}
    ${label(x,18,name)}${label(x,144,fmt(t)+" °C","middle",ink)}`
}

function comparison(a,b,max,unit) {
  return [a,b].map(([name,value],i)=>{
    const y = 33+i*66, color = i ? red : blue
    return label(18,y,name,"start")+label(286,y,fmt(value)+" "+unit,"end",color)+
      `<rect x="18" y="${y+10}" width="268" height="21" rx="7" fill="#e1e6f4"/>
       <rect x="18" y="${y+10}" width="${268*value/max}" height="21" rx="7" fill="${color}"/>`
  }).join("")
}

function meltingCurve(q,t) {
  // 100 g of ice: 2.1 kJ to reach 0°C, 33.4 kJ to melt, then 0.42 kJ/K.
  const x = e => 39 + e*5.45, y = temp => 88-temp*2.35
  return `<path d="M39 10V122H290" fill="none" stroke="#737c95"/>
    <path d="M39 ${y(-10)}L${x(2.1)} 88H${x(35.5)}L${x(46)} ${y(25)}" stroke="${blue}" stroke-width="4" fill="none"/>
    ${label(30,18,"°C","end")}${label(30,92,"0","end")}${label(30,115,"−10","end")}
    ${label(39,142,"0")}${label(x(35.5),142,"35,5")}${label(291,142,"kJ","end")}
    ${label(143,69,"Topire")}
    <circle cx="${x(q)}" cy="${y(t)}" r="6" fill="${red}" stroke="white" stroke-width="2"/>`
}

export const labs = {
  temperatura: {
    goal:"Ridică ambele temperaturi cu 10 °C. Cum se schimbă diferența?",
    controls:[["La început","°C",-20,100,5,20],["La final","°C",-20,100,5,35]],
    run(a,b) {
      return {drawing:thermometer(84,"Inițial",a)+thermometer(220,"Final",b),
        result:"ΔT = "+(b-a)+" K", note:"Cu rotunjirea la 273, treci de la "+(a+273)+" K la "+(b+273)+" K. Diferența este aceeași pe ambele scări."}
    }
  },
  capacitate: {
    goal:"Păstrează căldura primită și dublează capacitatea corpului B. Compară creșterile de temperatură.",
    controls:[["Căldura pentru fiecare","J",100,1200,100,600],["Capacitatea lui B","J/K",50,400,50,200]],
    run(q,c) {
      return {drawing:comparison(["A · 100 J/K",q/100],["B · "+c+" J/K",q/c],24,"K"),
        result:"ΔT pentru B = "+fmt(q/c)+" K",note:"Fiecare corp primește "+q+" J. Pentru B împarți "+q+" la "+c+". Cu cât C este mai mare, cu atât crește mai puțin temperatura."}
    }
  },
  material: {
    goal:"Două probe de aceeași masă se încălzesc la fel de mult. Compară căldura necesară.",
    controls:[["Masa fiecărei probe","g",100,1000,50,500],["Încălzire","K",5,40,5,20]],
    run(g,d) {
      const water=g/1000*4200*d, copper=g/1000*390*d
      return {drawing:comparison(["Apă",water],["Cupru",copper],water,"J"),
        result:fmt(g/1000)+" kg · "+d+" K", note:"Folosim 4200 J/(kg·K) pentru apă și 390 J/(kg·K) pentru cupru. Apa cere de aproximativ 10,8 ori mai multă energie."}
    }
  },
  amestec: {
    goal:"Amestecă apă la 10 °C cu apă la 80 °C, fără pierderi. Încearcă întâi mase egale, apoi dublează masa rece.",
    controls:[["Apă rece","kg",1,6,1,1],["Apă caldă","kg",1,6,1,1]],
    run(a,b) {
      const t=(10*a+80*b)/(a+b)
      return {drawing:thermometer(47,"Rece",10)+thermometer(152,"Amestec",t)+thermometer(257,"Caldă",80),
        result:"Echilibru la "+fmt(t)+" °C",note:a===b?"Cu mase egale de apă, temperatura finală este la mijloc.":"Apa "+(a>b?"rece":"caldă")+" are masa mai mare. Temperatura finală este mai aproape de "+(a>b?10:80)+" °C."}
    }
  },
  vas: {
    goal:"Apa și vasul pornesc de la 20 °C. Împreună primesc 4200 J. Compară vasul ideal de 0 J/K cu unul real.",
    controls:[["Capacitatea vasului","J/K",0,420,20,80],["Masa apei","g",100,500,50,100]],
    run(c,g) {
      const water=g*4.2, d=4200/(c+water)
      return {drawing:comparison(["Apă",water*d],["Vas",c*d],4200,"J"),
        result:"Temperatura finală · "+fmt(20+d)+" °C", note:"Apa are C = "+fmt(water)+" J/K. Împarte cei 4200 J la capacitatea totală de "+fmt(c+water)+" J/K pentru a afla creșterea temperaturii."}
    }
  },
  moli: {
    goal:"Modifică numărul de moli. Compară căldura primită de un mol cu cea primită de toată proba.",
    controls:[["Cantitate","mol",1,6,1,3],["Încălzire","K",1,20,1,5]],
    run(n,d) {
      return {drawing:comparison(["Un mol",20*d],["Proba",20*n*d],2400,"J"),
        result:"Q = "+n+" × 20 × "+d+" = "+20*n*d+" J",note:"Folosim o căldură molară de 20 J/(mol·K). Capacitatea probei este "+20*n+" J/K."}
    }
  },
  piston: {
    goal:"Încălzești un mol de gaz ideal monoatomic. Schimbă poziția blocajului fără să modifici încălzirea.",
    controls:[["Piston",["Blocat","Liber"],0,1,1,0],["Încălzire","K",10,100,10,50]],
    run(free,d) {
      const u=1.5*8.31*d, work=free*8.31*d, y=62-free*d*0.24
      const drawing=`<path d="M27 21V132H133V21" fill="white" stroke="${navy}" stroke-width="4"/>
        <rect x="29" y="${y}" width="102" height="${130-y}" fill="#bce6ff"/>
        <rect x="74" y="6" width="12" height="${y-6}" fill="${navy}"/>
        <rect x="28" y="${y-9}" width="104" height="10" rx="3" fill="#f3a629" stroke="${navy}" stroke-width="2"/>
        <path d="M18 62H142" stroke="${navy}" stroke-dasharray="4 4"/>
        ${Array.from({length:12},(_,i)=>`<circle cx="${42+(i%4)*25}" cy="${y+(130-y)*(0.17+Math.floor(i/4)/3)}" r="4" fill="${blue}"/>`).join("")}
        ${label(218,38,free?"Presiune fixă":"Volum fix")}${label(218,78,"ΔU = "+fmt(u)+" J","middle",blue)}${label(218,109,"L = "+fmt(work)+" J","middle",red)}`
      return {drawing,result:"Q = "+fmt(u+work)+" J",note:free?"Pistonul urcă. O parte din căldură acoperă lucrul mecanic. Folosești Cₚ = 2,5R.":"Pistonul nu se deplasează. Q = ΔU și folosești Cᵥ = 1,5R."}
    }
  },
  topire: {
    goal:"Încălzește 100 g de gheață de la −10 °C. Citește temperatura pe verticală și energia primită pe orizontală.",
    controls:[["Căldura primită","kJ",0,46,0.1,10]],
    run(q) {
      const t=q<2.1?(q-2.1)/0.21:q<=35.5?0:(q-35.5)/0.42
      return {drawing:meltingCurve(q,t),result:"Temperatura · "+fmt(t)+" °C",
        note:q<2.1?"Gheața se încălzește până la 0 °C.":q<35.5?"Temperatura rămâne la 0 °C în timp ce gheața se topește.":"Toată gheața s-a topit. De acum încălzești apa lichidă."}
    }
  },
  gheata: {
    goal:"La 200 g de apă adaugi gheață la 0 °C într-un vas ideal. Găsește un caz în care se topește doar o parte.",
    controls:[["Gheață","g",20,200,10,100],["Temperatura apei","°C",5,80,5,20]],
    run(g,t) {
      const available=0.2*4.2*t, required=g*0.334
      const left=Math.max(0,g-available/0.334)
      const final=Math.max(0,available-required)/((0.2+g/1000)*4.2)
      return {drawing:comparison(["Apă până la 0 °C",available],["Topire totală",required],67.2,"kJ"),
        result:"Rămân "+fmt(left)+" g de gheață",note:"Temperatura finală este "+fmt(final)+" °C. "+(left>0?"Apa ajunge la 0 °C înainte să se topească toată gheața.":"După topire, energia rămasă încălzește întreaga masă de apă.")}
    }
  }
}
