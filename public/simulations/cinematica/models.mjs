// Each model builds a complete run. The player supplies the same physical time
// to the drawing and numeric readout, including when the student scrubs back.
export const labs = {
  reper: {
    controls: [["Privește de pe", ["Peron", "Scaunul din tren"], 0]],
    prompt: "Schimbă locul din care privești, fără să muți timpul. Ce rămâne fix?",
    run: ([train]) => ({
      duration: 6,
      frame(t) {
        const shift = train ? -t : 0
        return { train: t + shift, station: shift, stats: {
          Pasager: train ? "În repaus" : "În mișcare", Gară: train ? "În mișcare" : "În repaus"
        } }
      }
    })
  },
  deplasare: {
    controls: [["Întoarcere", "m", 4, 10, 1, 6], ["Sosire", "m", 0, 3, 1, 2]],
    prompt: "Alege sosirea la 0 m. Urmărește ce se adună și ce revine la zero.",
    run: ([peak, end]) => ({
      duration: 2 * peak - end,
      frame(t) {
        const x = t <= peak ? t : 2 * peak - t
        return { x, peak, end, returning: t > peak, stats: {"Drum (m)": t, "Δx (m)": x} }
      }
    })
  },
  pauza: {
    controls: [["Pauză", "s", 0, 30, 5, 10]],
    prompt: "Ai 15 s de mers, o pauză și încă 15 s de mers. Compară media la final cu și fără pauză.",
    run: ([pause]) => ({
      duration: 30 + pause,
      frame(t) {
        const d = 4 * Math.min(15, t) + 40 / 15 * Math.max(0, t - 15 - pause)
        const phase = t === 30 + pause ? "Sosire" : t < 15 ? "Prima parte" : t < 15 + pause ? "Pauză" : "A doua parte"
        return {d, phase, pause, stats: {"Drum (m)":d, "Medie (m/s)": t ? d / t : "—"}}
      }
    })
  },
  pozitie: {
    controls: [["Viteză", "m/s", -5, 5, 1, -2], ["Poziție inițială", "m", -10, 15, 1, 12]],
    prompt: "Treci de la o viteză negativă la zero, apoi la una pozitivă. Cum se înclină dreapta?",
    run: ([v, start]) => ({
      duration: 6, axis: "x (m)", points: [[0,start],[6,start + 6*v]],
      frame: t => ({ value:start + v*t, stats: {"Poziție (m)":start + v*t, "Δx (m)":v*t} })
    })
  },
  intalnire: {
    controls: [["Sensuri", ["Opuse", "Același sens"], 0], ["Avans inițial", "m", 20, 100, 10, 100]],
    prompt: "Prima mașină merge cu 6 m/s, a doua cu 4 m/s. Compară duratele până la întâlnire.",
    run([same, gap]) {
      const rate = same ? 2 : 10
      const duration = gap / rate
      return {duration, length: Math.max(gap, 6 * duration), same, frame(t) {
        const a = 6*t, b = gap + (same ? 4 : -4)*t
        return {a, b, stats: {"Între ele (m)": b-a, "Întâlnire (s)": duration}}
      }}
    }
  },
  acceleratie: {
    controls: [["Viteză inițială", "m/s", -8, 8, 1, 6], ["Accelerație", "m/s²", -4, 4, 1, -2]],
    prompt: "La 3 s, cu datele inițiale, viteza este zero. Continuă și compară sensul cu modulul vitezei.",
    run: ([v, a]) => ({
      duration: 6, axis:"v (m/s)", points:[[0,v],[6,v+6*a]],
      frame: t => ({value:v+a*t, stats: {"Viteză (m/s)": v+a*t, "Modul (m/s)": Math.abs(v+a*t)}})
    })
  },
  franare: {
    controls: [["Viteză inițială", "m/s", 5, 30, 5, 20], ["Modulul frânării", "m/s²", 1, 6, 1, 5]],
    prompt: "Compară distanțele de oprire de la 10 și 20 m/s. Zona colorată arată drumul parcurs.",
    run: ([v, b]) => ({
      duration: v/b, axis:"v (m/s)", points:[[0,v],[v/b,0]], shade:true,
      frame: t => ({value:v-b*t, stats: {"Drum (m)":v*t-b*t*t/2, "Viteză (m/s)":v-b*t}})
    })
  },
  cadere: {
    controls: [["Înălțime", "m", 20, 80, 5, 45], ["Gravitație", "m/s²", 2, 10, 1, 10]],
    prompt: "Punctele mici arată poziția la fiecare secundă. Observă distanța dintre ele.",
    run: ([h, g]) => ({
      duration: Math.sqrt(2*h/g), height:h,
      frame: t => ({x:0, y:h-g*t*t/2, stats:{"Cădere (m)":g*t*t/2, "Viteză (m/s)":g*t}})
    })
  },
  verticala: {
    controls: [["Viteză inițială", "m/s", 5, 30, 5, 20]],
    prompt: "Alege „La vârf”. Viteza este zero, iar accelerația rămâne −10 m/s². Continuă coborârea.",
    run: ([v]) => ({
      duration: v/5, height:v*v/20,
      frame: t => ({x:0, y:v*t-5*t*t, vy:v-10*t, stats:{"Înălțime (m)":v*t-5*t*t, "Viteză (m/s)":v-10*t}})
    })
  },
  orizontala: {
    controls: [["Viteză orizontală", "m/s", 5, 25, 5, 10], ["Înălțime", "m", 5, 45, 5, 20]],
    prompt: "Bila portocalie cade din repaus. Cea mov pornește orizontal. Care ajunge prima jos? g = 10 m/s².",
    run: ([v,h]) => ({
      duration: Math.sqrt(h/5), height:h, width:v*Math.sqrt(h/5),
      frame: t => ({x:v*t, y:h-5*t*t, stats:{"Avans (m)":v*t, "Înălțime (m)":h-5*t*t}})
    })
  },
  oblica: {
    controls: [["Unghi", "°", 15, 75, 5, 30], ["Viteză inițială", "m/s", 10, 25, 5, 20]],
    prompt: "Compară 30° și 60° la aceeași viteză. Săgeata arată viteza în zbor. g = 10 m/s².",
    run([angle,v]) {
      const vx=v*Math.cos(angle*Math.PI/180), vy=v*Math.sin(angle*Math.PI/180)
      return {duration:vy/5, width:v*v/10, height:v*v/20, frame(t) {
        return {x:vx*t, y:vy*t-5*t*t, vx, vy:vy-10*t, stats:{"Înălțime (m)":vy*t-5*t*t,"Bătaie (m)":vx*vy/5}}
      }}
    }
  },
  etape: {
    controls: [["Mers uniform", "s", 0, 15, 1, 10], ["Frânare", "s", 1, 10, 1, 5]],
    prompt: "În primele 5 s viteza ajunge la 10 m/s. Trage timpul până la începutul frânării. Câți metri ai parcurs?",
    run([steady, stop]) {
      const end = 5 + steady
      return {duration:end+stop, axis:"v (m/s)", shade:true, points:[[0,0],[5,10],[end,10],[end+stop,0]],
        frame(t) {
          const u = Math.max(0,t-end)
          const value = t < 5 ? 2*t : 10*(1-u/stop)
          const d = t < 5 ? t*t : 25 + 10*(t-5) - 5*u*u/stop
          return {value, stats:{"Drum (m)":d, "Viteză (m/s)":value}}
        }}
    }
  }
}
