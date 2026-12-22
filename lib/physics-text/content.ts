import type { LessonId } from "@/lib/physics-text/catalog"

export type Question = {
  prompt: string
  options: [string, string, string, string]
  answer: number
  explanation: string
}
type Lesson = {
  intro: string
  rule: string
  method: string
  example: string
  questions: [Question, Question, Question]
}
function q(prompt: string, options: Question["options"], answer: number, explanation: string): Question {
  return { prompt, options, answer, explanation }
}

export const content: Record<LessonId, Lesson> = {
  "sistem-de-referinta-si-traiectoria": {
    intro: "În tren, ghiozdanul stă pe banchetă. Pentru tine e în repaus, dar față de gară se mișcă odată cu trenul. Ca să descrii mișcarea, alegi un reper, o axă cu origine și sens pozitiv și un ceas.",
    rule: "\\Delta x=x_f-x_i",
    method: "Când dimensiunile corpului sunt neglijabile pentru problemă, îl reprezinți printr-un punct material. Traiectoria unește pozițiile succesive. Distanța măsoară întregul drum, iar deplasarea leagă poziția inițială de cea finală și ține cont de sens.",
    example: "Pleci de la x = 2 m, ajungi la 8 m și revii la 5 m. Ai parcurs 6 + 3 = 9 m. Deplasarea este 5 − 2 = +3 m. Semnul plus arată că ai terminat la dreapta punctului de plecare.",
    questions: [
      q("Un pasager așezat este în repaus față de ce reper?", ["Gară", "Banchetă", "Șine", "Un copac de pe peron"], 1, "Poziția față de banchetă rămâne constantă."),
      q("De la x = 7 m ajungi la x = 2 m. Cât este Δx?", ["5 m", "9 m", "−5 m", "−9 m"], 2, "Scazi poziția inițială din cea finală. Obții 2 − 7 = −5 m."),
      q("Alergi un tur de pistă de 400 m. Cât este modulul deplasării?", ["0 m", "200 m", "400 m", "800 m"], 0, "Ai revenit în punctul de plecare, deși ai parcurs 400 m."),
    ],
  },
  "viteza-medie": {
    intro: "Pe un traseu cu opriri, vitezometrul îți arată cât de repede mergi în acel moment. Ca să estimezi durata întregii călătorii, ai nevoie de viteza medie pe traseu.",
    rule: "v_{med}=\\frac{d_{total}}{\\Delta t_{total}}",
    method: "Adună drumurile și timpii, inclusiv pauzele. Pentru viteza medie vectorială folosești în schimb deplasarea împărțită la timp. Din km/h treci în m/s împărțind la 3,6, deoarece 1 km are 1 000 m și 1 h are 3 600 s.",
    example: "Parcurgi 60 km cu 30 km/h și încă 60 km cu 60 km/h. Cele două etape durează 2 h și 1 h. Rezultă 120/3 = 40 km/h. Media aritmetică de 45 km/h ar fi mers doar pentru durate egale.",
    questions: [
      q("Cât înseamnă 72 km/h?", ["2 m/s", "20 m/s", "36 m/s", "259,2 m/s"], 1, "72 împărțit la 3,6 dă 20."),
      q("Mergi 100 m în 20 s și stai 5 s. Care e viteza medie pe toată durata?", ["5 m/s", "25 m/s", "20 m/s", "4 m/s"], 3, "Pauza intră în timpul total. Împarți 100 m la 25 s."),
      q("Mergi 1 h cu 20 km/h și 2 h cu 50 km/h. Care e media?", ["35 km/h", "30 km/h", "40 km/h", "45 km/h"], 2, "Parcurgi 20 + 100 = 120 km în 3 ore."),
    ],
  },
  "miscarea-rectilinie-uniforma": {
    intro: "Pe o bandă rulantă dreaptă, un colet înaintează cu aceeași distanță în fiecare secundă. Dacă sensul rămâne același, viteza este constantă și accelerația este zero.",
    rule: "x(t)=x_0+vt",
    method: "Alege t = 0 la începutul observației. Pe graficul poziției în funcție de timp, ordonata inițială este x₀, iar panta dreptei este viteza. O dreaptă descrescătoare înseamnă deplasare în sens negativ. Pentru o întâlnire egalezi pozițiile la același moment.",
    example: "Un cărucior pleacă de la 12 m cu v = −3 m/s. La 2 s este la 12 − 6 = 6 m. Trece prin origine când 12 − 3t = 0, deci după 4 s.",
    questions: [
      q("Pentru x = 5 + 2t în SI, care este poziția inițială?", ["2 m", "0 m", "5 m", "7 m"], 2, "La t = 0 termenul cu timpul dispare."),
      q("Ce exprimă panta graficului x(t)?", ["Viteza", "Accelerația", "Timpul", "Masa"], 0, "Panta este Δx/Δt, cu unitatea m/s."),
      q("Când se întâlnesc două corpuri cu x₁ = 3t și x₂ = 20 − 2t în SI?", ["10 s", "4 s", "5 s", "20 s"], 1, "Din 3t = 20 − 2t obții 5t = 20."),
    ],
  },
  "miscarea-uniform-variata": {
    intro: "Când o bicicletă câștigă 2 m/s în fiecare secundă, accelerația este constantă. Pe graficul viteză–timp, panta arată accelerația, iar aria cu semn dintre dreaptă și axa timpului dă deplasarea.",
    rule: "v=v_0+at \\qquad \\Delta x=v_0t+\\frac{at^2}{2}",
    method: "Scrie a = Δv/Δt în m/s². Când viteza și accelerația au semne opuse, corpul încetinește până se oprește. Dacă nu cunoști timpul, elimină-l între cele două relații și obții v² − v₀² = 2aΔx.",
    example: "O mașină frânează de la 12 m/s cu a = −3 m/s². Oprirea are loc la t = 4 s. Aria triunghiului de sub grafic este 4 · 12/2 = 24 m, exact drumul de frânare.",
    questions: [
      q("Viteza crește de la 2 la 10 m/s în 4 s. Cât este a?", ["8 m/s²", "4 m/s²", "1 m/s²", "2 m/s²"], 3, "Variația de 8 m/s se împarte la 4 s."),
      q("Pleci din repaus cu a = 2 m/s². Ce drum parcurgi în 3 s?", ["6 m", "9 m", "18 m", "3 m"], 1, "Termenul v₀t este zero. Rămâne 2 · 3²/2."),
      q("Dacă v < 0 și a < 0, ce se întâmplă cu modulul vitezei?", ["Crește", "Scade", "Rămâne constant", "Devine negativ"], 0, "Accelerația și viteza au același sens."),
    ],
  },
  "miscarea-sub-actiunea-greutatii": {
    intro: "O minge aruncată în sus încetinește, se oprește o clipă și cade. Dacă neglijezi aerul, accelerația rămâne orientată în jos inclusiv în punctul cel mai înalt.",
    rule: "v=v_0-gt \\qquad y=y_0+v_0t-\\frac{gt^2}{2}",
    method: "Alege sensul pozitiv în sus și ia g = 10 m/s² în exemple. Pentru cădere din repaus pui v₀ = 0. La aruncare, afli timpul de urcare impunând v = 0, apoi îl introduci în ecuația poziției.",
    example: "Arunci mingea cu 20 m/s. Urcă 20/10 = 2 s și câștigă 20 · 2 − 5 · 2² = 20 m. La întoarcere trece prin punctul de lansare cu −20 m/s.",
    questions: [
      q("Ce accelerație are mingea la vârf, cu axa în sus?", ["0", "+g", "−g", "Depinde de masă"], 2, "Greutatea acționează și când viteza este zero."),
      q("Cât durează căderea din repaus de la 45 m, cu g = 10 m/s²?", ["9 s", "3 s", "4,5 s", "6 s"], 1, "45 = 5t², deci t² = 9."),
      q("Arunci vertical în sus cu 10 m/s. Cât urcă la g = 10 m/s²?", ["10 m", "20 m", "1 m", "5 m"], 3, "Urcarea durează 1 s. Înălțimea câștigată este 10 − 5 = 5 m."),
    ],
  },
  "notiunea-de-forta": {
    intro: "Două persoane împing același dulap. Dacă împing în sensuri opuse, efectele se compensează parțial sau total. O forță este un vector cu punct de aplicație, direcție, sens și modul.",
    rule: "\\vec F_R=\\sum_i \\vec F_i",
    method: "Izolează corpul studiat. Desenează doar forțele exercitate asupra lui. Proiectează fiecare săgeată pe axe, apoi adună componentele cu semn. Pentru componente perpendiculare, folosește teorema lui Pitagora. Unitatea de măsură este newtonul (N).",
    example: "O forță de 3 N trage spre est și alta de 4 N spre nord. Rezultanta are modulul √(3² + 4²) = 5 N și este orientată spre nord-est.",
    questions: [
      q("Care este unitatea SI a forței?", ["J", "N", "W", "Pa"], 1, "Forța se măsoară în newtoni."),
      q("Două forțe de 8 N și 3 N au sensuri opuse pe aceeași dreaptă. Ce modul are rezultanta?", ["11 N", "24 N", "5 N", "0 N"], 2, "Alegi sensul forței mai mari și calculezi 8 − 3."),
      q("Două forțe perpendiculare au 6 N și 8 N. Care e rezultanta în modul?", ["10 N", "14 N", "2 N", "48 N"], 0, "√(36 + 64) = 10 N."),
    ],
  },
  "legile-lui-newton": {
    intro: "Dacă autobuzul frânează, corpul tău tinde să își păstreze viteza. Într-un reper inerțial, rezultanta nulă înseamnă repaus sau mișcare rectilinie uniformă. Acesta este principiul inerției.",
    rule: "\\sum \\vec F=m\\vec a",
    method: "Principiul al II-lea leagă rezultanta de accelerație. Un newton accelerează 1 kg cu 1 m/s². Principiul al III-lea spune că, dacă împingi peretele, acesta te împinge la fel de tare, în sens opus. Cele două forțe acționează pe corpuri diferite.",
    example: "Un cărucior de 4 kg este tras cu 14 N și întâmpină o rezistență de 6 N. Rezultanta este 8 N, deci a = 8/4 = 2 m/s². În ecuație ai folosit ambele forțe.",
    questions: [
      q("Ce rămâne constant dacă rezultanta este zero?", ["Poziția în orice caz", "Vectorul viteză", "Distanța parcursă", "Energia potențială în orice caz"], 1, "Accelerația este nulă, deci viteza nu se schimbă."),
      q("Ce accelerație produce o rezultantă de 15 N asupra a 3 kg?", ["45 m/s²", "12 m/s²", "0,2 m/s²", "5 m/s²"], 3, "Împarți 15 N la 3 kg."),
      q("Unde se aplică acțiunea și reacțiunea?", ["Pe același corp", "Doar pe corpul mai greu", "Pe corpuri diferite", "În centrul sistemului"], 2, "Fiecare dintre cele două corpuri exercită o forță asupra celuilalt."),
    ],
  },
  "forta-normala": {
    intro: "Un ghiozdan pe masă are greutatea orientată în jos. Masa îl împinge perpendicular pe suprafață prin reacțiunea normală N. Dacă îl ridici de o curea întinsă, aceasta trage de el cu tensiunea T.",
    rule: "G=mg \\qquad N+T-mg=ma_y",
    method: "Relația de mai sus presupune o masă orizontală, o tracțiune verticală și sensul pozitiv în sus. Dacă se pierde contactul, N devine zero. Într-un fir ideal întins, trecut peste un scripete ideal, tensiunea are același modul pe ambele ramuri.",
    example: "Pentru 3 kg și g = 10 m/s², greutatea este 30 N. Tragi în sus cu 12 N, fără să desprinzi ghiozdanul. Accelerația este nulă, deci masa mai susține doar 18 N.",
    questions: [
      q("În ce direcție acționează normala?", ["Vertical mereu", "De-a lungul firului", "Perpendicular pe suport", "Paralel cu suportul"], 2, "Direcția normalei se schimbă odată cu înclinarea suprafeței."),
      q("Un corp de 2 kg atârnă în repaus. Cât este T la g = 10 m/s²?", ["20 N", "2 N", "10 N", "0 N"], 0, "Firul echilibrează greutatea de 20 N."),
      q("Un corp cu G = 40 N este apăsat în jos cu încă 5 N pe o masă orizontală. Cât este N în repaus?", ["35 N", "45 N", "40 N", "5 N"], 1, "Suportul echilibrează ambele forțe orientate în jos."),
    ],
  },
  "forta-de-frecare": {
    intro: "Împingi o carte pe masă și îi dai drumul. Cartea încetinește deoarece masa exercită asupra ei o forță tangentă, opusă alunecării relative.",
    rule: "F_f=\\mu N",
    method: "În modelul frecării la alunecare, coeficientul μ depinde de suprafețe și nu are unitate. La aceeași apăsare, forța este aproximativ independentă de aria aparentă de contact. Calculează întâi normala. Pentru un corp în repaus, frecarea statică se adaptează până la o limită.",
    example: "Un bloc de 5 kg alunecă pe orizontală, fără alte forțe verticale. Cu g = 10 m/s² și μ = 0,2, ai N = 50 N și Ff = 10 N. Dacă blocul merge spre dreapta, proiecția frecării este −10 N.",
    questions: [
      q("La μ = 0,3 și N = 20 N, cât este frecarea la alunecare?", ["60 N", "6 N", "0,015 N", "20 N"], 1, "Înmulțești 0,3 cu 20 N."),
      q("Ce unitate are μ?", ["N", "kg", "m/s", "Nu are unitate"], 3, "Este raportul dintre două forțe."),
      q("Dublez normala la același μ. Ce se întâmplă cu frecarea la alunecare?", ["Se înjumătățește", "Rămâne constantă", "Se dublează", "Devine zero"], 2, "Frecarea la alunecare este direct proporțională cu normala."),
    ],
  },
  "forta-elastica-si-resortul": {
    intro: "Marchează capătul unui resort liber. Dacă îl întinzi sau îl comprimi, forța elastică tinde să îl readucă la lungimea inițială. Deformația se măsoară de la lungimea naturală.",
    rule: "F_{el,x}=-kx \\qquad k=\\frac{ES}{\\ell_0}",
    method: "În domeniul elastic liniar, rigiditatea k se măsoară în N/m. Pentru o bară uniformă întinsă axial, k depinde de modulul lui Young E, secțiunea S și lungimea inițială ℓ₀. Transformă centimetrii în metri înainte de calcul.",
    example: "Un resort cu k = 200 N/m se alungește cu 3 cm. Forța sa are modulul 200 · 0,03 = 6 N. Dacă îl întinzi spre dreapta, resortul trage corpul spre stânga.",
    questions: [
      q("Ce reprezintă semnul minus din legea lui Hooke?", ["Pierdere de masă", "Rigiditate negativă", "Forță opusă deformației", "Alungire permanentă"], 2, "Forța de revenire este orientată către poziția nedeformată."),
      q("La k = 100 N/m și x = 5 cm, cât este modulul forței?", ["5 N", "500 N", "20 N", "0,5 N"], 0, "5 cm înseamnă 0,05 m."),
      q("Un resort se alungește cu 0,02 m sub 8 N la echilibru. Cât este k?", ["0,16 N/m", "4 N/m", "40 N/m", "400 N/m"], 3, "k = 8/0,02 = 400 N/m."),
    ],
  },
  "planul-inclinat": {
    intro: "Pe o rampă, doar o parte din greutate accelerează corpul de-a lungul suprafeței. Rotește axele astfel încât una să fie paralelă cu rampa, iar cealaltă perpendiculară.",
    rule: "G_{\\parallel}=mg\\sin\\alpha \\qquad N=mg\\cos\\alpha",
    method: "Unghiul α este măsurat față de orizontală. În absența altor forțe normale, suportul echilibrează componenta perpendiculară. La coborâre, frecarea este în sus pe rampă. Rezultă a = g(sin α − μ cos α), cu sensul pozitiv în jos pe plan.",
    example: "Un corp de 2 kg coboară fără frecare pe un plan la 30°. Cu g = 10 m/s², componenta paralelă este 20 · 0,5 = 10 N. Împarți la 2 kg și obții 5 m/s².",
    questions: [
      q("Ce componentă a greutății este paralelă cu rampa?", ["mg cos α", "mg sin α", "mg tan α", "mg"], 1, "Unghiul dintre greutate și perpendiculara spre plan este α."),
      q("Un bloc urcă prin alunecare. În ce sens acționează frecarea pe bloc?", ["În sus pe plan", "Vertical în sus", "În jos pe plan", "Perpendicular pe plan"], 2, "Frecarea se opune alunecării, care acum este în sus."),
      q("Cu g = 10 m/s², ce accelerație are un corp pe un plan neted la 30°?", ["5 m/s²", "10 m/s²", "20 m/s²", "0"], 0, "Pe planul fără frecare, a = g sin 30°."),
    ],
  },
  "lucrul-mecanic": {
    intro: "Când tragi un troler oblic pe un drum orizontal, doar componenta tracțiunii în lungul drumului transferă energie prin lucru mecanic.",
    rule: "L=Fd\\cos\\alpha",
    method: "Pentru o forță constantă, d este modulul deplasării, iar α este unghiul dintre forță și deplasare. Lucrul este pozitiv la tracțiune, negativ la frecare pe un suport fix și nul pentru o forță perpendiculară. Pe graficul forței paralele în funcție de poziție, calculează aria cu semn. Un joule este un N·m.",
    example: "Tragi cu 40 N la 60° pe 5 m. Obții 40 · 5 · 0,5 = 100 J. Frecarea de 8 N face −40 J, deci lucrul total este 60 J.",
    questions: [
      q("Ce lucru mecanic efectuează o forță de 10 N perpendiculară pe o deplasare de 3 m?", ["30 J", "−30 J", "0 J", "3 J"], 2, "Cosinusul lui 90° este zero."),
      q("Frecarea de 5 N se opune deplasării pe 4 m. Cât este lucrul ei?", ["20 J", "−20 J", "0 J", "−1 J"], 1, "Unghiul de 180° dă cosinusul −1."),
      q("Forța paralelă crește liniar de la 0 la 10 N pe 2 m. Cât lucrează?", ["20 J", "5 J", "2 J", "10 J"], 3, "Aria triunghiului este 2 · 10/2."),
    ],
  },
  "puterea-si-randamentul": {
    intro: "Două macarale ridică aceeași sarcină la același etaj. Cea mai rapidă dezvoltă o putere utilă medie mai mare, chiar dacă ambele efectuează același lucru util.",
    rule: "P_{med}=\\frac{L}{\\Delta t}\\qquad \\eta=\\frac{L_{util}}{L_{consumat}}",
    method: "Un watt înseamnă un joule pe secundă. La tracțiune paralelă, puterea instantanee este Fv. Pe o rampă urcată uniform, lucrul util este mgh, iar cel al tracțiunii paralele constante este Fd. Înmulțește raportul cu 100 pentru procente.",
    example: "Ridici 10 kg la 2 m în 4 s cu g = 10 m/s². Lucrul util este 200 J, deci puterea utilă medie este 50 W. Dacă ai consumat 250 J, randamentul este 200/250 = 80%.",
    questions: [
      q("Ce putere medie corespunde la 600 J în 3 s?", ["200 W", "1 800 W", "2 W", "600 W"], 0, "600 J împărțiți la 3 s dau 200 W."),
      q("O rampă cere 500 J pentru o creștere mgh de 300 J. Cât este η?", ["40%", "30%", "60%", "80%"], 2, "300/500 = 0,6."),
      q("O tracțiune de 20 N este paralelă și în sensul vitezei de 3 m/s. Ce putere dezvoltă?", ["6,67 W", "60 W", "23 W", "0 W"], 1, "P = Fv = 20 · 3 W."),
    ],
  },
  "energia-cinetica": {
    intro: "Când dublezi viteza unei biciclete, energia ei de mișcare crește de patru ori. De aceea frânarea de la viteze mari cere mult mai mult spațiu la aceeași forță de frânare.",
    rule: "E_c=\\frac{mv^2}{2}\\qquad E_{c,f}-E_{c,i}=\\sum L",
    method: "Adună lucrul tuturor forțelor între cele două poziții. Un rezultat negativ înseamnă că energia cinetică scade. Dacă obiectul se oprește, energia finală este zero. La calculul vitezei din energie obții modulul ei.",
    example: "Pentru 2 kg la 6 m/s, energia inițială este 36 J. O rezistență constantă de 9 N este singura forță care lucrează. La oprire, −36 = −9d, deci d = 4 m.",
    questions: [
      q("Ce energie cinetică are 1 kg la 4 m/s?", ["4 J", "16 J", "8 J", "2 J"], 2, "E = 1 · 4²/2."),
      q("Energia cinetică scade de la 50 la 20 J. Cât este lucrul total?", ["70 J", "−30 J", "30 J", "−70 J"], 1, "Lucrul total este valoarea finală minus cea inițială."),
      q("De câte ori crește energia cinetică la triplarea vitezei, cu masa fixă?", ["3", "6", "12", "9"], 3, "Viteza apare la pătrat, deci factorul este 3² = 9."),
    ],
  },
  "conservarea-energiei-mecanice": {
    intro: "La coborârea unui skateboard pe o rampă netedă, înălțimea scade și viteza crește. Alegi un nivel de referință pentru energia gravitațională și îl păstrezi în tot calculul.",
    rule: "E_m=\\frac{mv^2}{2}+mgh+\\frac{kx^2}{2}",
    method: "Include ultimul termen doar dacă există un resort deformat cu x. Greutatea face lucrul mg(h₁ − h₂), iar resortul k(x₁² − x₂²)/2. Dacă numai forțele conservative lucrează, energia mecanică se păstrează. Altfel, variația ei este lucrul celorlalte forțe.",
    example: "Un corp pleacă din repaus de la 5 m, fără frecare sau resort. Din mgh = mv²/2 se simplifică masa. La g = 10 m/s² obții v = √100 = 10 m/s la bază.",
    questions: [
      q("Cât este energia gravitațională pentru 2 kg la 3 m și g = 10 m/s²?", ["60 J", "30 J", "6 J", "20 J"], 0, "Calculezi mgh = 2 · 10 · 3 J."),
      q("Un resort cu k = 100 N/m este comprimat cu 0,2 m. Ce energie stochează?", ["20 J", "4 J", "2 J", "10 J"], 2, "100 · 0,2²/2 = 2 J."),
      q("Energia mecanică este 80 J. Doar frecarea o modifică, prin −15 J. Cât rămâne?", ["95 J", "65 J", "15 J", "80 J"], 1, "Aduni lucrul frecării cu semnul său."),
    ],
  },
  "conservarea-impulsului": {
    intro: "Două cărucioare care se ciocnesc își schimbă vitezele. Pentru a urmări împreună masa și sensul de mișcare, folosești impulsul. Această temă apare la profilul real și la cel militar.",
    rule: "\\vec p=m\\vec v\\qquad \\Delta\\vec p=\\vec F_{med}\\Delta t",
    method: "Impulsul total este suma vectorială a impulsurilor. Dacă impulsul forțelor exterioare este nul, suma se conservă. Pentru corpuri care rămân lipite scrii m₁v₁ + m₂v₂ = (m₁ + m₂)v, cu viteze algebrice. Energia cinetică poate scădea.",
    example: "Un cărucior de 2 kg cu 3 m/s se lipește de unul de 1 kg în repaus. Impulsul inițial este 6 kg·m/s. Împarți la masa comună de 3 kg și obții 2 m/s.",
    questions: [
      q("Un corp de 3 kg are v = −2 m/s. Ce impuls are pe axă?", ["6 kg·m/s", "−6 kg·m/s", "−1 kg·m/s", "12 kg·m/s"], 1, "Semnul vitezei se păstrează în produsul mv."),
      q("O rezultantă constantă de 4 N acționează 0,5 s. Cât este modulul variației impulsului?", ["8 N·s", "4 N·s", "0,5 N·s", "2 N·s"], 3, "Înmulțești forța cu durata."),
      q("Două mase egale se lipesc având înainte viteze +v și −v. Sistemul este izolat. Ce viteză au apoi?", ["v", "2v", "0", "−v"], 2, "Impulsurile inițiale sunt opuse și se anulează."),
    ],
  },
  "gazul-ideal": {
    intro: "Un gaz ideal modelează particule cu volum propriu neglijabil, care interacționează doar la ciocniri elastice. La echilibru termic, două corpuri în contact termic au aceeași temperatură și nu mai schimbă căldură netă.",
    rule: "\\nu=\\frac{m}{M}=\\frac{N}{N_A}\\qquad T[\\mathrm K]=t[^\\circ\\mathrm C]+273{,}15",
    method: "Un mol conține aproximativ 6,02 · 10²³ particule. Masa unei molecule este M/Nₐ, iar masa moleculară relativă este raportul ei la unitatea atomică de masă. Folosește aceleași unități de masă pentru proba m și masa molară M.",
    example: "Pentru 64 g de oxigen molecular, M = 32 g/mol. Ai 2 mol, adică aproximativ 1,204 · 10²⁴ molecule. La 27 °C, temperatura absolută este aproximativ 300 K.",
    questions: [
      q("Câți moli sunt în 18 g de apă cu M = 18 g/mol?", ["18", "0,5", "1", "2"], 2, "Împarți masa probei la masa unui mol."),
      q("Cât înseamnă 0 °C în kelvini?", ["0 K", "273,15 K", "100 K", "−273,15 K"], 1, "Scările sunt decalate cu 273,15."),
      q("Câte molecule sunt în 0,5 mol de gaz molecular?", ["Nₐ/2", "2Nₐ", "Nₐ²", "Nₐ"], 0, "Fiecare mol conține Nₐ molecule."),
    ],
  },
  "ecuatia-de-stare-a-gazului-ideal": {
    intro: "Când umfli o minge, adaugi molecule. Dacă volumul și temperatura ar rămâne constante, presiunea ar crește direct proporțional cu numărul de moli.",
    rule: "pV=\\nu RT \\qquad V_m=\\frac{V}{\\nu}",
    method: "Folosește presiunea absolută în Pa, volumul în m³ și temperatura în K. Constanta R este aproximativ 8,31 J/(mol·K). Pentru aceeași cantitate de gaz, pV/T este constant. Volumul molar Vₘ este volumul unui mol în condițiile date.",
    example: "Pentru 1 mol la 300 K și 100 000 Pa, V = 8,31 · 300/100 000 = 0,02493 m³. Un metru cub are 1 000 L, deci volumul este 24,93 L.",
    questions: [
      q("Cât înseamnă 2 L în SI?", ["2 m³", "0,02 m³", "2000 m³", "0,002 m³"], 3, "Un litru este o miime de metru cub."),
      q("La volum și cantitate fixe, T în K se dublează. Cum se schimbă p?", ["Se dublează", "Se înjumătățește", "Rămâne la fel", "Crește de patru ori"], 0, "La V constant, p/T este constant pentru aceeași probă."),
      q("Ce volum molar au 2 mol care ocupă 48 L?", ["96 L/mol", "24 L/mol", "48 L/mol", "2 L/mol"], 1, "Vₘ = 48/2 L/mol."),
    ],
  },
  "lucrul-mecanic-si-energia-interna": {
    intro: "Un gaz care împinge un piston transferă energie mediului. În diagrama p–V, urmărește sensul săgeților. Spre dreapta gazul se destinde și efectuează lucru pozitiv, spre stânga este comprimat.",
    rule: "L_{p\\,constant}=p\\Delta V\\qquad \\Delta U=\\nu C_V\\Delta T",
    method: "Într-un proces cvasistatic, aria cu semn sub curbă dă lucrul mecanic. Acesta depinde de drum. Pentru gazul ideal, energia internă depinde numai de temperatură la cantitate fixă. Cu gradele de libertate uzuale, Cᵥ este 3R/2 pentru gaz monoatomic, 5R/2 pentru diatomic și 3R pentru poliatomic neliniar, neglijând vibrațiile.",
    example: "Gazul trece de la 2 L la 5 L la 100 kPa. Volumul crește cu 0,003 m³. Rezultă L = 100 000 · 0,003 = 300 J. Dacă inversezi procesul, lucrul devine −300 J.",
    questions: [
      q("Care e semnul lucrului efectuat de gaz la comprimare?", ["Pozitiv", "Negativ", "Mereu zero", "Depinde doar de masă"], 1, "ΔV este negativ și presiunea pozitivă."),
      q("Cât este ΔU pentru o probă ideală cu aceeași temperatură la capete?", ["Crește", "Depinde de drum", "Zero", "Devine negativă"], 2, "Energia internă revine la aceeași valoare."),
      q("Ce lucru efectuează gazul la 200 kPa dacă volumul îi crește cu 1 L?", ["200 J", "2 J", "200 000 J", "0,2 J"], 0, "1 kPa · 1 L este 1 J."),
    ],
  },
  "primul-principiu-al-termodinamicii": {
    intro: "Căldura primită de un gaz poate să-i crească energia internă sau să se regăsească în lucru mecanic. Adoptăm Q pozitiv la primire și L pozitiv pentru lucrul efectuat de gaz.",
    rule: "\\Delta U=Q-L \\qquad C_p-C_V=R",
    method: "Pentru o încălzire fără schimbare de fază, capacitatea calorică este Q/ΔT în J/K. Împărțind la masă obții căldura specifică în J/(kg·K), iar la moli, capacitatea calorică molară în J/(mol·K). Relația Mayer de mai sus leagă valorile molare la presiune și volum constante pentru gazul ideal.",
    example: "Gazul primește 500 J și efectuează 180 J. Energia internă crește cu 320 J. Dacă gazul ar ceda 100 J și ar fi comprimat cu 150 J, ai avea ΔU = −100 − (−150) = 50 J.",
    questions: [
      q("Un gaz primește 200 J și efectuează 50 J. Cât este ΔU?", ["250 J", "−150 J", "150 J", "50 J"], 2, "Scazi lucrul efectuat din căldura primită."),
      q("Dacă Cᵥ = 3R/2, cât este Cₚ pentru gazul ideal?", ["R/2", "5R/2", "3R", "3R/2"], 1, "Relația Mayer cere să aduni R."),
      q("Un corp primește 60 J și se încălzește cu 3 K. Ce capacitate calorică are?", ["180 J/K", "3 J/K", "63 J/K", "20 J/K"], 3, "Împarți 60 J la 3 K."),
    ],
  },
  "transformarea-izoterma": {
    intro: "Comprimă foarte lent o seringă în contact cu un rezervor termic. Dacă temperatura gazului ideal rămâne constantă, presiunea crește pe măsură ce volumul scade.",
    rule: "p_1V_1=p_2V_2 \\qquad L=\\nu RT\\ln\\frac{V_2}{V_1}",
    method: "Pentru o cantitate fixă de gaz, izoterma este o hiperbolă în planul p–V. Energia internă rămâne constantă, deci Q = L. Formula cu logaritm natural se aplică procesului reversibil. La destindere gazul trebuie să primească energie pentru a-și menține temperatura.",
    example: "Gazul are 6 L la 100 kPa și ajunge la 2 L. Presiunea finală este 100 · 6/2 = 300 kPa. Gazul cedează căldură deoarece lucrul său este negativ.",
    questions: [
      q("Ce rămâne constant la o izotermă a unei probe ideale?", ["p/V", "p", "pV", "V"], 2, "Ecuația de stare dă pV = νRT constant."),
      q("Dacă V se dublează izoterm la cantitate fixă, cum se schimbă p?", ["Se dublează", "Se înjumătățește", "Rămâne la fel", "Se triplează"], 1, "Produsul pV se păstrează."),
      q("Gazul ideal efectuează 80 J izoterm. Cât este Q?", ["80 J", "−80 J", "0 J", "160 J"], 0, "ΔU = 0, deci Q = L."),
    ],
  },
  "transformarea-izocora": {
    intro: "Un recipient rigid și închis conține aer. Dacă îl încălzești, presiunea crește, dar pereții nu se deplasează. În diagrama p–V trasezi o verticală.",
    rule: "\\frac{p_1}{T_1}=\\frac{p_2}{T_2}\\qquad Q=\\Delta U=\\nu C_V\\Delta T",
    method: "Volumul constant face ca lucrul mecanic de variație a volumului să fie nul. Toată căldura primită mărește energia internă. Folosește temperaturi absolute în raportul presiunilor.",
    example: "Într-un vas rigid, gazul trece de la 300 K și 100 kPa la 450 K. Presiunea finală este 100 · 450/300 = 150 kPa. Chiar dacă presiunea crește, L rămâne zero.",
    questions: [
      q("Cum arată izocora în diagrama cu V pe orizontală?", ["Orizontală", "Hiperbolă", "Cerc", "Verticală"], 3, "Toate stările au aceeași abscisă V."),
      q("Un gaz primește 90 J izocor. Cât este ΔU?", ["0 J", "90 J", "−90 J", "45 J"], 1, "La volum constant, L = 0."),
      q("Într-un vas rigid închis, T scade de la 400 la 300 K. Ce valoare are p₂/p₁?", ["4/3", "1/2", "3/4", "1"], 2, "Presiunea este proporțională cu temperatura în kelvini."),
    ],
  },
  "transformarea-izobara": {
    intro: "Un piston mobil încărcat cu o greutate constantă poate urca lent când gazul se încălzește. Presiunea rămâne constantă, iar în diagrama p–V obții o linie orizontală.",
    rule: "\\frac{V_1}{T_1}=\\frac{V_2}{T_2}\\qquad L=p\\Delta V=\\nu R\\Delta T",
    method: "La cantitate fixă, volumul crește proporțional cu temperatura absolută. Gazul folosește o parte din căldură pentru destindere. Din Q = ΔU + L rezultă Q = νCₚΔT pentru capacitate molară constantă.",
    example: "La 200 kPa, un gaz trece de la 3 L la 4,5 L. Lucrul este 200 · 1,5 = 300 J. Dacă energia internă crește cu 450 J, gazul primește 750 J.",
    questions: [
      q("Ce parametru este constant la o izobară?", ["Volumul", "Presiunea", "Temperatura", "Energia internă"], 1, "Izobar înseamnă la presiune constantă."),
      q("O probă are 2 L la 300 K. Cât ocupă la 600 K izobar?", ["1 L", "2 L", "4 L", "8 L"], 2, "V₂ = 2 · 600/300 L."),
      q("La încălzirea izobară a unui gaz ideal, ce relație este corectă?", ["Q > ΔU", "Q = ΔU", "Q < 0", "L = 0"], 0, "Gazul se destinde, deci L > 0 și Q = ΔU + L."),
    ],
  },
  "transformarea-adiabatica": {
    intro: "La comprimarea rapidă într-o pompă, aerul se încălzește. Procesul poate fi aproximat ca adiabatic când schimbul de căldură este neglijabil. Un înveliș adiabatic ideal împiedică acest schimb.",
    rule: "Q=0\\qquad \\Delta U=-L\\qquad pV^\\gamma=\\mathrm{const.}",
    method: "Ultima relație descrie o adiabată reversibilă a gazului ideal cu γ = Cₚ/Cᵥ constant. La destindere, energia pentru lucru vine din energia internă, deci temperatura scade. Curba p–V este mai abruptă decât izoterma prin același punct.",
    example: "Mediul efectuează 120 J asupra gazului izolat termic. Lucrul gazului este −120 J, deci ΔU = 0 − (−120) = 120 J. Gazul se încălzește fără să primească căldură.",
    questions: [
      q("Ce mărime este sigur nulă într-o transformare adiabatică?", ["ΔT", "L", "ΔU", "Q"], 3, "Nu trece căldură prin învelișul adiabatic."),
      q("Gazul efectuează adiabatic 70 J. Cât este ΔU?", ["70 J", "−70 J", "0 J", "140 J"], 1, "ΔU = −L."),
      q("Ce se întâmplă cu temperatura gazului ideal comprimat adiabatic cu lucru primit pozitiv?", ["Crește", "Scade", "Rămâne constantă", "Ajunge obligatoriu la 0 K"], 0, "Energia internă crește prin lucrul primit."),
    ],
  },
  "motoare-termice": {
    intro: "Un motor termic primește căldură de la sursa caldă, produce lucru și cedează căldură sursei reci. După un ciclu complet, gazul revine în starea inițială.",
    rule: "L=Q_{primit}-|Q_{cedat}|\\qquad \\eta=\\frac{L}{Q_{primit}}",
    method: "Pe ciclu, ΔU = 0. În diagrama p–V, aria închisă de un ciclu simplu parcurs în sens orar dă lucrul pozitiv. Calculează Q pe fiecare ramură și adună la căldura primită doar valorile pozitive. Verifică și ramura de întoarcere.",
    example: "Pe trei ramuri ai Q₁₂ = 600 J, Q₂₃ = −150 J și Q₃₁ = −250 J. Lucrul este 600 − 150 − 250 = 200 J, deci randamentul este 200/600 ≈ 33,3%.",
    questions: [
      q("Cât este ΔU pe un ciclu complet?", ["Q primit", "L", "0", "Q cedat"], 2, "Energia internă este o mărime de stare."),
      q("Motorul primește 1 000 J și cedează 700 J. Cât este η?", ["70%", "30%", "100%", "3%"], 1, "Lucrul este 300 J și îl împarți la 1 000 J."),
      q("Pe ramuri ai +50, −20, +70 și −60 J. Câtă căldură primește motorul?", ["40 J", "80 J", "200 J", "120 J"], 3, "Aduni numai intrările de căldură, 50 + 70 J."),
    ],
  },
  "otto-si-diesel": {
    intro: "În modelele ideale Otto și Diesel, gazul este comprimat, primește căldură, se destinde și cedează căldură. Urmărește ce parametru rămâne fix în timpul încălzirii.",
    rule: "Q_V=\\nu C_V\\Delta T\\qquad Q_p=\\nu C_p\\Delta T",
    method: "Ambele modele au comprimare și destindere adiabatice și răcire izocoră. În ciclul Otto, încălzirea este izocoră, deci verticală în p–V. În Diesel este izobară, deci orizontală spre dreapta. Aplică principiul I pe fiecare porțiune.",
    example: "Un mol cu Cᵥ = 5R/2 se încălzește cu 100 K. În modelul Otto primește aproximativ 2 078 J (1 · 2,5 · 8,31 · 100). În Diesel primește aproximativ 2 909 J, pentru că efectuează și lucru la încălzire.",
    questions: [
      q("Cum primește căldură gazul în ciclul Otto ideal?", ["Izocor", "Izobar", "Adiabatic", "Izoterm"], 0, "Volumul rămâne constant în timpul încălzirii."),
      q("Ce formă are încălzirea Diesel în p–V?", ["Verticală", "Hiperbolă", "Orizontală", "Cerc"], 2, "Presiunea constantă înseamnă ordonată fixă."),
      q("Pe ce ramuri este Q = 0 la ambele modele?", ["În timpul încălzirii", "La comprimarea și destinderea adiabatice", "Pe răcirea izocoră", "Pe toate ramurile"], 1, "Prin definiție, ramurile adiabatice nu schimbă căldură."),
    ],
  },
  "ciclul-carnot": {
    intro: "Un motor ciclic care primește energie termică de la o singură sursă nu o poate transforma integral în lucru fără alte efecte. Aceasta este formularea Kelvin–Planck a principiului al II-lea.",
    rule: "\\eta_C=1-\\frac{T_{rece}}{T_{cald}}",
    method: "Ciclul Carnot reversibil are o destindere izotermă la cald, o destindere adiabatică, o comprimare izotermă la rece și o comprimare adiabatică. Randamentul său este limita superioară între aceleași două surse. Folosește kelvini.",
    example: "Între 327 °C și 27 °C ai aproximativ 600 K și 300 K. Limita este 1 − 300/600 = 50%. Un motor care primește 800 J între aceste surse poate da cel mult 400 J pe ciclu.",
    questions: [
      q("Câte izoterme are un ciclu Carnot?", ["1", "3", "4", "2"], 3, "Căldura se schimbă pe două izoterme, una la fiecare sursă."),
      q("Care este limita între 800 K și 200 K?", ["25%", "75%", "60%", "100%"], 1, "1 − 200/800 = 0,75."),
      q("La T cald fixă, cum poți crește randamentul Carnot?", ["Crești T rece", "Crești masa gazului", "Scazi T rece", "Mărești durata ciclului"], 2, "Un raport T rece/T cald mai mic crește randamentul."),
    ],
  },
  "curentul-electric": {
    intro: "Un curent electric înseamnă transport ordonat de sarcină. Într-un metal, electronii se deplasează în sens opus curentului convențional. În circuitul exterior, sensul convențional este de la plus spre minus.",
    rule: "I=\\frac{\\Delta q}{\\Delta t}\\qquad U=\\frac{W}{q}",
    method: "Intensitatea medie arată câți coulombi traversează secțiunea pe secundă. Tensiunea arată energia transferată pe unitatea de sarcină. Ampermetrul ideal se pune în serie și are rezistență nulă. Voltmetrul ideal se leagă în paralel și are rezistență infinită.",
    example: "Prin bec trec 12 C în 4 s. Intensitatea medie este 3 A. La o tensiune constantă de 6 V, becul primește energia W = Uq = 72 J.",
    questions: [
      q("Ce intensitate corespunde la 10 C în 5 s?", ["50 A", "2 A", "0,5 A", "5 A"], 1, "10 C împărțiți la 5 s dau 2 A."),
      q("Cum conectezi voltmetrul la un rezistor?", ["În serie", "În locul sursei", "În paralel cu rezistorul", "Pe un singur terminal"], 2, "Măsori diferența de potențial între cele două borne."),
      q("Câtă energie primește o sarcină de 3 C la o diferență de potențial de 4 V, în modul?", ["12 J", "7 J", "1,33 J", "0,75 J"], 0, "Energia transferată este produsul Uq."),
    ],
  },
  "legea-lui-ohm": {
    intro: "Dacă dublezi tensiunea pe un rezistor ohmic menținut la aceeași temperatură, curentul se dublează. Raportul dintre tensiune și intensitate este rezistența electrică, măsurată în ohmi.",
    rule: "U=RI\\qquad R=\\rho\\frac{\\ell}{S}",
    method: "Pentru un fir omogen, rezistivitatea ρ se măsoară în Ω·m. Lungimea mai mare crește rezistența, secțiunea mai mare o reduce. Într-un interval limitat, ρ ≈ ρ₀[1 + α(T − T₀)]. Pentru secțiune circulară, S = πd²/4.",
    example: "Un fir de 2 m are ρ = 2 · 10⁻⁸ Ω·m și S = 1 mm² = 10⁻⁶ m². Rezistența este 0,04 Ω. La 0,12 V prin el trec 0,12/0,04 = 3 A.",
    questions: [
      q("Ce curent trece prin 4 Ω la 12 V?", ["48 A", "0,33 A", "3 A", "8 A"], 2, "I = U/R = 12/4 A."),
      q("Dublezi diametrul la aceeași lungime și rezistivitate. Care este noua rezistență?", ["2R", "R/2", "4R", "R/4"], 3, "Secțiunea crește de patru ori deoarece depinde de d²."),
      q("În ce unitate SI exprimi rezistivitatea?", ["Ω/m", "Ω·m", "Ω", "V/m"], 1, "Din ρ = RS/ℓ rezultă Ω·m²/m."),
    ],
  },
  "surse-electrice": {
    intro: "O baterie reală se încălzește când alimentează un consumator. O modelezi printr-o sursă ideală cu tensiunea electromotoare E în serie cu rezistența internă r.",
    rule: "I=\\frac{E}{R+r}\\qquad U=E-Ir",
    method: "În regim de generator, tensiunea la borne U este și tensiunea pe rezistorul exterior R. Căderea internă este Ir. În gol, I = 0 și U = E. Pentru un scurtcircuit idealizat cu r pozitiv, curentul calculat este E/r.",
    example: "O baterie cu E = 12 V și r = 1 Ω alimentează R = 5 Ω. Obții I = 12/6 = 2 A și U = 12 − 2 = 10 V. Verificarea U = IR dă tot 10 V.",
    questions: [
      q("Ce tensiune măsori în gol la o sursă de 9 V?", ["9 V", "0 V", "4,5 V", "Depinde doar de r"], 0, "Prin sursă nu trece curent, deci Ir = 0."),
      q("Cu E = 6 V, R = 2 Ω și r = 1 Ω, cât este I?", ["3 A", "6 A", "2 A", "1 A"], 2, "Rezistența totală este 3 Ω."),
      q("La I = 3 A și r = 0,5 Ω, ce cădere internă apare?", ["6 V", "1,5 V", "3,5 V", "0 V"], 1, "Înmulțești I cu r."),
    ],
  },
  "gruparea-rezistoarelor": {
    intro: "Urmărește firele, chiar dacă desenul circuitului este răsucit. În serie există o singură cale pentru curent. În paralel, rezistoarele au ambele capete legate la aceleași două noduri.",
    rule: "R_s=R_1+R_2\\qquad R_p=\\frac{R_1R_2}{R_1+R_2}",
    method: "În serie intensitatea este aceeași și se adună tensiunile. În paralel tensiunea este comună și se adună intensitățile, deci 1/Rₚ = Σ(1/Rᵢ). Pentru o grupare mixtă, înlocuiește succesiv fiecare grup simplu cu echivalentul său.",
    example: "Două rezistoare de 6 Ω și 3 Ω în paralel dau 18/9 = 2 Ω. În serie cu încă 4 Ω obții 6 Ω. Verifică rezultatul intermediar, rezistența în paralel trebuie să fie sub 3 Ω.",
    questions: [
      q("Cât dau 2 Ω și 5 Ω în serie?", ["10 Ω", "7 Ω", "3 Ω", "1,43 Ω"], 1, "Aduni rezistențele."),
      q("Două rezistoare de 8 Ω în paralel dau cât?", ["16 Ω", "8 Ω", "2 Ω", "4 Ω"], 3, "Două rezistoare egale în paralel dau jumătate din valoarea unuia."),
      q("Ce mărime este obligatoriu comună la rezistoare în paralel?", ["Puterea", "Intensitatea", "Tensiunea", "Rezistența"], 2, "Au aceleași două noduri la capete."),
    ],
  },
  "legile-lui-kirchhoff": {
    intro: "Într-o rețea ramificată, un nod unește cel puțin trei ramuri. O ramură leagă două noduri fără alt nod intermediar. Un ochi este un drum închis prin rețea.",
    rule: "\\sum I_{\\text{intrare}}=\\sum I_{\\text{ieșire}}\\qquad \\sum E=\\sum RI",
    method: "Prima lege exprimă conservarea sarcinii. Pentru a doua, alege un sens de parcurgere a ochiului. Scrie E pozitiv când traversezi sursa de la minus la plus și RI pozitiv când mergi cu curentul prin rezistor. Inversează semnele la parcurgere opusă. Un curent negativ indică sensul real opus celui ales.",
    example: "Într-un nod intră 5 A și ies 2 A pe o ramură. Pe cealaltă ies 3 A. Într-un ochi cu o sursă ideală de 12 V și două căderi, dacă prima este 7 V, cealaltă este 5 V.",
    questions: [
      q("În nod intră 2 A și 4 A. Unicul curent care iese are cât?", ["2 A", "6 A", "8 A", "3 A"], 1, "Suma intrărilor este 6 A."),
      q("Ce înseamnă I = −2 A după rezolvare?", ["Circuit întrerupt", "Curent nul", "Rezistență negativă", "2 A în sens opus celui ales"], 3, "Semnul indică orientarea față de săgeata presupusă."),
      q("Într-un ochi, două surse ideale de 9 V și 3 V se opun. Care este modulul t.e.m. rezultante?", ["6 V", "12 V", "27 V", "3 V"], 0, "În același sens de parcurgere au semne opuse."),
    ],
  },
  "gruparea-generatoarelor": {
    intro: "Pentru baterii identice, montajul în serie cu polarități concordante adună tensiunile electromotoare. Montajul în paralel cu bornele de același semn unite permite împărțirea curentului între surse.",
    rule: "E_s=nE,\\quad r_s=nr\\qquad E_p=E,\\quad r_p=r/n",
    method: "Aplică formulele pentru n surse identice. În serie, pentru surse diferite, adună algebric tensiunile și aritmetic rezistențele interne. În paralel, cu rᵢ pozitive, 1/rₚ = Σ(1/rᵢ) și Eₚ = rₚΣ(Eᵢ/rᵢ), cu semne date de polarități.",
    example: "Trei surse identice de 2 V și 0,6 Ω dau în serie 6 V și 1,8 Ω. În paralel dau 2 V și 0,2 Ω. Introduci perechea obținută în legea lui Ohm pentru circuitul complet.",
    questions: [
      q("Patru surse identice de 1,5 V în serie concordantă dau ce t.e.m.?", ["1,5 V", "3 V", "6 V", "0,375 V"], 2, "Aduni cele patru tensiuni."),
      q("Două surse identice cu r = 2 Ω sunt în paralel concordant. Ce r echivalent au?", ["1 Ω", "4 Ω", "2 Ω", "0 Ω"], 0, "Rezistența internă echivalentă este r/2."),
      q("Trei surse identice de 6 V în paralel concordant dau ce t.e.m.?", ["18 V", "6 V", "2 V", "12 V"], 1, "În paralel, sursele identice păstrează aceeași tensiune în gol."),
    ],
  },
  "energia-si-puterea-electrica": {
    intro: "Când un bec funcționează, sursa livrează energie atât becului, cât și propriei rezistențe interne. Puterea arată câtă energie se transferă într-o secundă.",
    rule: "P=UI=RI^2=\\frac{U^2}{R}\\qquad W=Pt",
    method: "Ultimele două forme ale puterii presupun un rezistor ohmic. La curent constant, energia disipată intern este rI²t. Pentru un generator cu un singur consumator, randamentul este UI/(EI) = R/(R + r). Puterea externă E²R/(R + r)² este maximă la R = r pentru r > 0.",
    example: "La E = 12 V, U = 9 V și I = 2 A, puterea utilă este 18 W din 24 W. În 10 s, consumatorul primește 180 J, iar în interior se disipă 60 J. Randamentul este 75%.",
    questions: [
      q("Ce putere disipă 5 Ω la 2 A?", ["10 W", "20 W", "2,5 W", "25 W"], 1, "P = 5 · 2² W."),
      q("Un bec de 10 W funcționează 2 minute. Cât consumă?", ["20 J", "600 J", "1 200 J", "5 J"], 2, "Transformi 2 minute în 120 s, apoi înmulțești cu 10 W."),
      q("Ce randament are un circuit cu R = 3 Ω și r = 1 Ω?", ["25%", "33%", "100%", "75%"], 3, "R/(R + r) = 3/4."),
    ],
  },
  "propagarea-luminii": {
    intro: "Într-un mediu transparent, omogen și izotrop, o rază de lumină se propagă rectiliniu. Mai multe raze formează un fascicul paralel, convergent dacă se apropie sau divergent dacă se depărtează.",
    rule: "n=\\frac{c}{v}\\qquad v=\\lambda f",
    method: "Indicele de refracție n compară viteza luminii în vid, c ≈ 3 · 10⁸ m/s, cu viteza în mediu. Când lumina trece într-un alt mediu staționar, frecvența rămâne aceeași. Lungimea de undă λ este distanța parcursă într-o perioadă. La aceeași frecvență f, ea se schimbă proporțional cu viteza.",
    example: "În sticlă cu n = 1,5, lumina se propagă cu 2 · 10⁸ m/s. Dacă lungimea de undă în vid este 600 nm, în sticlă ea devine 600/1,5 = 400 nm.",
    questions: [
      q("Ce unitate are n?", ["m/s", "Hz", "Nu are unitate", "m"], 2, "Este un raport de viteze."),
      q("Pentru n = 2, cât este v?", ["2c", "c/2", "c", "c/4"], 1, "Rearanjezi definiția indicelui."),
      q("Ce se păstrează la trecerea între două medii staționare?", ["Viteza", "Lungimea de undă", "Direcția în orice caz", "Frecvența"], 3, "Oscilațiile sunt impuse de aceeași sursă."),
    ],
  },
  "reflexia-luminii": {
    intro: "La o oglindă plană, trasează perpendiculara pe oglindă în punctul de incidență. Această dreaptă, numită normală, îți dă direcția de la care măsori ambele unghiuri.",
    rule: "i=r",
    method: "Raza incidentă, normala și raza reflectată sunt coplanare. Raza reflectată este de cealaltă parte a normalei. Prelungirile razelor reflectate în spatele oglinzii dau o imagine virtuală, dreaptă, simetrică obiectului și imposibil de proiectat pe un ecran.",
    example: "O rază face 20° cu oglinda. Unghiul de incidență este 90° − 20° = 70°. Raza reflectată face tot 70° cu normala, iar unghiul dintre cele două semidrepte pornite din punctul de incidență este 140°.",
    questions: [
      q("Față de ce măsori incidența?", ["Normală", "Suprafață", "Orizontală mereu", "Raza reflectată"], 0, "Normala este perpendiculara locală la suprafață."),
      q("Raza face 35° cu oglinda. Cât este unghiul de reflexie?", ["35°", "70°", "55°", "90°"], 2, "Unghiul față de normală este 90° − 35°."),
      q("Obiectul este la 2 m de oglinda plană. Ce distanță este între el și imagine?", ["1 m", "4 m", "2 m", "0 m"], 1, "Imaginea este la încă 2 m în spatele oglinzii."),
    ],
  },
  "refractia-luminii": {
    intro: "Un pai pare frânt la suprafața apei deoarece razele își schimbă direcția la trecerea oblică dintr-un mediu în altul. Desenează mai întâi normala la suprafață.",
    rule: "n_1\\sin i=n_2\\sin r",
    method: "Raza incidentă, normala și raza refractată sunt în același plan. La intrarea într-un mediu cu indice mai mare, raza oblică se apropie de normală. Pentru n₁ > n₂, unghiul limită satisface sin iₗ = n₂/n₁. Peste acest unghi apare reflexia totală.",
    example: "O rază trece din aer cu n ≈ 1 în sticlă cu n = 1,5 la i = 30°. Rezultă sin r = 0,5/1,5 = 1/3, deci r ≈ 19,5°. Verifici că unghiul a scăzut.",
    questions: [
      q("Cum deviază o rază oblică din aer în sticlă obișnuită?", ["Se depărtează de normală", "Se apropie de normală", "Merge pe suprafață", "Se întoarce obligatoriu"], 1, "Indicele mai mare cere un sinus mai mic."),
      q("Pentru n₁ = 2 și n₂ = 1, cât este unghiul limită?", ["60°", "90°", "45°", "30°"], 3, "sin iₗ = 1/2."),
      q("La incidență normală, cât este unghiul de refracție?", ["0°", "45°", "90°", "Depinde de culoare"], 0, "În legea refracției, sin i = 0 impune sin r = 0."),
    ],
  },
  "lentile-subtiri": {
    intro: "Pentru raze apropiate de axa optică și puțin înclinate față de ea, modelezi lentila prin centrul optic O și focarele F și F′. O rază prin O trece nedeviată. Una paralelă cu axa iese pe o dreaptă ce trece prin F′.",
    rule: "\\frac{1}{x_2}-\\frac{1}{x_1}=\\frac{1}{f}\\qquad \\beta=\\frac{x_2}{x_1}",
    method: "Lumina merge spre dreapta. Măsoară pozițiile de la O, pozitiv spre dreapta. Obiectul real are x₁ negativ, unul virtual are x₁ pozitiv. Imaginea este reală pentru x₂ pozitiv și virtuală pentru x₂ negativ. Focala f este pozitivă pentru lentile convergente și negativă pentru cele divergente. Punctele obiect și imagine sunt conjugate. Semnul negativ al măririi arată răsturnarea.",
    example: "Cu f = 10 cm și x₁ = −30 cm ai 1/x₂ = 1/10 − 1/30 = 1/15. Imaginea se formează la +15 cm, cu β = −0,5. Este reală, răsturnată și de două ori mai mică.",
    questions: [
      q("Ce semn are x₁ pentru un obiect real la stânga lentilei?", ["Pozitiv", "Negativ", "Este zero", "Depinde de f"], 1, "Originea este în centrul optic și axa crește spre dreapta."),
      q("Ce semnifică β = −2?", ["Dreaptă și micșorată", "Dreaptă și mărită", "Răsturnată și mărită", "Răsturnată și micșorată"], 2, "Semnul dă orientarea, iar modulul 2 dă mărirea."),
      q("Pentru f = 20 cm și x₁ = −40 cm, cât este x₂?", ["+40 cm", "−40 cm", "+20 cm", "+10 cm"], 0, "1/x₂ = 1/20 − 1/40 = 1/40."),
    ],
  },
  "sisteme-de-lentile": {
    intro: "Convergența unei lentile arată cât de puternic deviază un fascicul paraxial. Este pozitivă pentru o lentilă convergentă și negativă pentru una divergentă.",
    rule: "C=\\frac{1}{f}\\qquad C_{contact}=C_1+C_2",
    method: "Folosește f în metri pentru a obține dioptrii. Numai pentru lentile subțiri alipite aduni direct convergențele. Pentru lentile separate prin distanța d, imaginea primei devine obiectul celei de-a doua, cu x₁′ = x₂ − d. Mărirea totală este produsul măririlor.",
    example: "O lentilă cu f = 0,20 m are +5 dioptrii. Alipită uneia de −3 dioptrii dă +2 dioptrii, deci f echivalent = 0,50 m. Dacă lentilele sunt separate, reiei calculul imaginii pentru fiecare.",
    questions: [
      q("Cât este convergența unei lentile cu f = −0,25 m?", ["−0,25 D", "4 D", "−2 D", "−4 D"], 3, "1/(−0,25) = −4."),
      q("Ce convergență au două lentile alipite de +6 D și −2 D?", ["8 D", "4 D", "−12 D", "3 D"], 1, "Convergențele se adună algebric."),
      q("Prima imagine este la +12 cm, iar lentila a doua la +20 cm față de prima. Ce x₁′ folosești?", ["32 cm", "8 cm", "−8 cm", "−32 cm"], 2, "Raportezi la al doilea centru optic, 12 − 20 = −8 cm."),
    ],
  },
  "interferenta-luminii": {
    intro: "Două unde luminoase suprapuse pot produce zone luminoase și întunecate stabile. Pentru interferență staționară, undele trebuie să aibă aceeași frecvență și o diferență de fază constantă, cu polarizări compatibile.",
    rule: "\\delta_{max}=k\\lambda_0\\qquad \\delta_{min}=(k+\\tfrac12)\\lambda_0",
    method: "Drumul optic într-un mediu uniform este nℓ. Diferența drumurilor optice este δ. Pentru surse în fază, un număr întreg k de lungimi de undă în vid λ₀ dă maxim. O jumătate suplimentară dă minim. Anularea completă cere amplitudini egale și aceeași polarizare.",
    example: "La λ₀ = 500 nm, diferența de 1 000 nm înseamnă două lungimi de undă, deci maxim. La 1 250 nm ai 2,5 lungimi de undă, deci minim.",
    questions: [
      q("Ce cere coerența pentru unde monocromatice?", ["Aceeași intensitate", "Diferență de fază constantă", "Drumuri egale", "Amplitudini nule"], 1, "O fază relativă stabilă menține franjele pe loc."),
      q("Pentru surse în fază, ce apare la δ = 3λ₀/2?", ["Maxim central", "Maxim de ordin 3", "Minim", "Nicio suprapunere"], 2, "3/2 = 1 + 1/2, condiția de minim."),
      q("Care este drumul optic prin 2 cm de sticlă cu n = 1,5?", ["3 cm", "2 cm", "1,33 cm", "0,5 cm"], 0, "Drumul optic este 1,5 · 2 cm."),
    ],
  },
  "dispozitivul-young": {
    intro: "Două fante înguste, iluminate de aceeași sursă monocromatică, devin surse coerente. Pe un ecran îndepărtat apar benzi luminoase alternate cu benzi întunecate. În centru, drumurile sunt egale.",
    rule: "i=\\frac{\\lambda D}{a}\\qquad x_k=ki",
    method: "Aici a este distanța totală dintre fante, D distanța până la ecran și λ lungimea de undă în mediu. Pentru unghiuri mici, interfranja i separă două maxime vecine sau două minime vecine. Primul minim este la i/2 de centrul luminos.",
    example: "Cu λ = 600 nm, D = 2 m și a = 0,6 mm obții i = 600 · 10⁻⁹ · 2/(0,6 · 10⁻³) = 0,002 m. Maximul de ordin 3 este la 6 mm de centru.",
    questions: [
      q("Dacă dublezi distanța dintre fante, cu restul fix, ce devine i?", ["2i", "4i", "i", "i/2"], 3, "Distanța dintre fante apare la numitor."),
      q("Ce distanță separă maximele de ordine −2 și +2 la i = 1 mm?", ["2 mm", "4 mm", "5 mm", "1 mm"], 1, "De la −2 mm la +2 mm sunt patru intervale."),
      q("Dacă i = 3 mm, unde este primul minim pozitiv?", ["3 mm", "6 mm", "1,5 mm", "0 mm"], 2, "Între maximul central și primul minim ai jumătate de interfranjă."),
    ],
  },
  "efectul-fotoelectric-extern": {
    intro: "Lumina poate extrage electroni dintr-un metal. Planck a introdus schimbul de energie în cuante, iar Einstein a descris lumina prin fotoni. Un foton de frecvență ν are energia hν.",
    rule: "h\\nu=L_e+E_{c,max}\\qquad E_{c,max}=eU_s",
    method: "Lucrul de extracție Lₑ fixează pragul ν₀ = Lₑ/h. Sub prag, creșterea intensității nu produce emisie în modelul cu un foton. Peste prag, emisia este practic instantanee. La frecvență fixă, intensitatea crește curentul de saturație. Energia maximă depinde liniar de frecvență. Uₛ este modulul tensiunii de stopare.",
    example: "Un foton de 5 eV lovește un metal cu Lₑ = 2 eV. Rămân cel mult 3 eV pentru electron, deci tensiunea de stopare are modulul 3 V. Un foton de 1,5 eV este sub prag.",
    questions: [
      q("Ce energie are un foton?", ["h/ν", "hν", "hν²", "ν/h"], 1, "Energia cuantei este proporțională cu frecvența."),
      q("Ce energie cinetică maximă rezultă la 6 eV pe foton și Lₑ = 4 eV?", ["10 eV", "4 eV", "6 eV", "2 eV"], 3, "Scazi energia necesară extracției din energia fotonului."),
      q("Crește intensitatea la frecvență fixă peste prag. Ce crește în modelul ideal?", ["Curentul de saturație", "Energia maximă a electronilor", "Frecvența de prag", "Lucrul de extracție"], 0, "Mai mulți fotoni pe secundă pot elibera mai mulți electroni."),
    ],
  },
}
