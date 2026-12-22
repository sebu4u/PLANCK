-- PLANCK · Calorimetrie. Deploy the WebP files and /simulations/calorimetrie first.
-- Programa de fizică, anexa 2 la OMECTS 5610/2012, modul B, pp. 5, 9.
-- https://edu.ro/sites/default/files/Programa_Bac_2013_E%20d%29_Fizica.pdf
-- BAC iunie 2025, teoretic/vocațional, varianta 1, B.I.1 și B.I.5.
-- Lessons 8–9 retain the two school-level extensions of the existing path.
-- A single atomic statement. Reuse verified catalog rows, never edit them.
do $calorimetrie$
declare
  course constant jsonb := $lessons$[
  {"slug":"temperatura-si-caldura","title":"Temperatura și căldura","description":"Urmărește ce se întâmplă cu o linguriță rece în ceai și citește corect două scări de temperatură.","items":[
    {"type":"custom_text","title":"De ce se încălzește lingurița?","data":{"body":"### De ce se încălzește lingurița?\n\nPui o linguriță la 20 °C în ceai la 70 °C. Termometrul îți arată cât de cald este fiecare corp. Mărimea pe care o măsori se numește **temperatură**.\n\nDin cauza diferenței de temperatură, ceaiul îi transferă energie linguriței. Energia transferată astfel se numește **căldură**, se notează cu Q și se măsoară în jouli (J). Calorimetria studiază cum măsurăm această energie.\n\nCând cele două corpuri ajung la aceeași temperatură, între ele nu mai există un transfer net de căldură. Au ajuns la **echilibru termic**."}},
    {"type":"grila","title":"Sensul transferului","id":"FIZ-X-CAL-1-1","statement":"Pui o linguriță la 18 °C într-un pahar cu apă la 9 °C. În ce sens se transferă căldura la început?","difficulty":1,"answers":{"A":"De la apă la linguriță","B":"De la linguriță la apă","C":"Nu există transfer","D":"Doar de la pahar spre apă"},"correct_answer":"B"},
    {"type":"custom_text","title":"Două scări pentru aceeași temperatură","data":{"body":"### Două scări pentru aceeași temperatură\n\nÎn grade Celsius notăm temperatura cu t. În Sistemul Internațional de unități (SI) o exprimăm în kelvini, simbol K, și o notăm cu T.\n\nCa să treci de la °C la K, aduni 273,15 la numărul citit. În exercițiile în care rotunjim la 273, temperatura de 20 °C devine 293 K. Pentru conversia inversă scazi 273.\n\n**Variația** este valoarea finală minus cea inițială. De la 20 °C la 35 °C ai $\\Delta T=308-293=15$ K. Obții același număr din 35 − 20. Cei 273 se reduc."}},
    {"type":"simulation","title":"Schimbă cele două citiri","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=temperatura"}},
    {"type":"grila","title":"O singură citire","id":"FIZ-X-CAL-1-2","statement":"La câți kelvini corespund 27 °C, dacă folosești aproximarea 273?","difficulty":1,"answers":{"A":"246 K","B":"27 K","C":"273 K","D":"300 K"},"correct_answer":"D"},
    {"type":"custom_text","title":"Ce semn are căldura?","data":{"body":"### Ce semn are căldura?\n\nAlege corpul pe care îl urmărești. Când acesta **primește** energie sub formă de căldură, scrii $Q>0$. Când **cedează**, scrii $Q<0$.\n\nDacă ceaiul îi transferă linguriței 80 J, pentru ceai scrii −80 J, iar pentru linguriță +80 J. Când se cere doar cantitatea cedată, dai valoarea pozitivă, 80 J.\n\nLa răcire și variația temperaturii este negativă. De la 30 la 22 °C obții $\\Delta T=22-30=-8$ K."}},
    {"type":"grila","title":"Urmărește ceașca","id":"FIZ-X-CAL-1-3","statement":"O ceașcă primește 150 J de la ceai. Ce valoare are Q pentru ceașcă în acest schimb?","difficulty":1,"answers":{"A":"−150 J","B":"0 J","C":"+150 J","D":"+300 J"},"correct_answer":"C"},
    {"type":"problem","title":"Ceaiul lăsat pe masă","id":"CAL-X-01","statement":"Ceaiul se răcește de la 67 °C la 37 °C și cedează 900 J. Folosește 273 pentru conversie. Determină temperatura inițială în kelvini, variația temperaturii și căldura cu semn pentru ceai.","difficulty":"Ușor","subpoints":[{"label":"a)","text_before":"T inițial = ","correct_value":340,"text_after":" K"},{"label":"b)","text_before":"ΔT = ","correct_value":-30,"text_after":" K"},{"label":"c)","text_before":"Q = ","correct_value":-900,"text_after":" J"}]},
    {"type":"custom_text","title":"Verifică semnele","data":{"body":"### Verifică semnele\n\nTemperatura inițială este 67 + 273 = **340 K**. Cea finală este 310 K. Scăderea 310 − 340 dă **−30 K**.\n\nCeaiul a cedat energie, deci **Q = −900 J**. Doar din cele două temperaturi nu puteai afla câți jouli a cedat. În lecția următoare vei afla ce informație mai trebuie."}}
  ]},
  {"slug":"capacitatea-calorica-si-caldura-specifica","title":"Capacitatea calorică","description":"Află câți jouli îi trebuie unui corp pentru a se încălzi cu un kelvin.","items":[
    {"type":"custom_text","title":"Câți jouli sunt necesari pentru un grad?","data":{"body":"### Câți jouli sunt necesari pentru un grad?\n\nUn bloc metalic primește 600 J și se încălzește cu 3 K. Pentru fiecare kelvin de creștere primește, în medie, 600 împărțit la 3, adică 200 J.\n\n**Capacitatea calorică** a întregului corp este căldura necesară pentru a-i crește temperatura cu 1 K, în condițiile date. O notăm aici cu C. Unitatea este J/K.\n\n$$C=\\frac{Q}{\\Delta T}$$\n\nFolosim relația când temperatura se schimbă, corpul rămâne solid sau lichid și C poate fi considerată constantă în intervalul studiat."}},
    {"type":"grila","title":"Definiția de la BAC","id":"FIZ-X-CAL-2-1","statement":"Ce mărime obții când împarți căldura primită de un corp la creșterea temperaturii sale?","difficulty":1,"answers":{"A":"Capacitatea calorică","B":"Temperatura finală","C":"Căldura primită","D":"Variația temperaturii"},"correct_answer":"A"},
    {"type":"custom_text","title":"Cum găsești necunoscuta?","data":{"body":"### Cum găsești necunoscuta?\n\nDacă un corp are nevoie de 200 J pentru fiecare kelvin, pentru 5 K are nevoie de 5 ori mai mult. Înmulțești și obții $Q=C\\Delta T=1000$ J.\n\nDacă știi că a primit 800 J, împarți la 200 J/K și obții $\\Delta T=Q/C=4$ K. De la 18 °C ajunge astfel la 22 °C.\n\nUn **kilojoule** (kJ) înseamnă 1000 J. Înainte de împărțire, scrie și Q în jouli dacă ai C în J/K."}},
    {"type":"simulation","title":"Aceeași energie, corpuri diferite","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=capacitate"}},
    {"type":"grila","title":"Aceeași încălzire","id":"FIZ-X-CAL-2-2","statement":"Două corpuri primesc fiecare 600 J. Primul are C = 100 J/K, al doilea C = 300 J/K. Cu cât se încălzește al doilea?","difficulty":1,"answers":{"A":"6 K","B":"9 K","C":"3 K","D":"2 K"},"correct_answer":"D"},
    {"type":"custom_text","title":"Ce citești dintr-un grafic?","data":{"body":"### Ce citești dintr-un grafic?\n\nPe axa orizontală pui creșterea de temperatură, iar pe verticală căldura primită. Marchezi punctele (0 K, 0 J) și (4 K, 1200 J).\n\nUrcarea împărțită la deplasarea orizontală se numește **pantă**. Aici panta este 1200 J / 4 K = 300 J/K, adică tocmai C. Dacă dreapta este mai abruptă, pentru aceeași încălzire sunt necesari mai mulți jouli."}},
    {"type":"grila","title":"Panta dreptei","id":"FIZ-X-CAL-2-3","statement":"Pe graficul Q în funcție de ΔT, dreapta trece prin origine și prin punctul (6 K, 900 J). Cât este C?","difficulty":2,"answers":{"A":"5400 J/K","B":"150 J/K","C":"15 J/K","D":"894 J/K"},"correct_answer":"B"},
    {"type":"problem","title":"O placă metalică","id":"CAL-X-02","statement":"O placă primește 2,4 kJ și se încălzește de la 16 °C la 28 °C. Calculează capacitatea ei calorică. Apoi placa revine de la 28 °C la 23 °C. Află Q cu semn în această a doua etapă. Consideră C constantă.","difficulty":"Ușor","subpoints":[{"label":"a)","text_before":"C = ","correct_value":200,"text_after":" J/K"},{"label":"b)","text_before":"Q la răcire = ","correct_value":-1000,"text_after":" J"}]},
    {"type":"custom_text","title":"De ce rămâne C pozitivă?","data":{"body":"### De ce rămâne C pozitivă?\n\nÎn prima etapă, $C=2400/(28-16)=200$ J/K. În a doua, $Q=200\\cdot(23-28)=-1000$ J.\n\nLa răcire, atât Q cât și ΔT sunt negative. Raportul lor rămâne pozitiv. Pentru aceeași placă obții din nou 200 J/K."}}
  ]},
  {"slug":"caldura-specifica","title":"Căldura specifică și masa","description":"Separă efectul masei de cel al materialului și calculează căldura schimbată.","items":[
    {"type":"custom_text","title":"O cană sau două?","data":{"body":"### O cană sau două?\n\nDouă căni identice, pline cu apă la aceeași temperatură, au nevoie împreună de două ori mai multă căldură decât una singură pentru aceeași creștere de temperatură. Neglijăm cănile și urmărim doar apa.\n\nCa să comparăm materiale, luăm aceeași masă din fiecare. **Căldura specifică** c arată câți jouli sunt necesari pentru a încălzi 1 kg de substanță cu 1 K. Unitatea este J/(kg·K).\n\nDacă m este masa în kilograme, capacitatea întregii probe este $C=mc$. De exemplu, pentru 2 kg de apă cu c = 4200 J/(kg·K), obții C = 8400 J/K."}},
    {"type":"grila","title":"Unitatea potrivită","id":"FIZ-X-CAL-3-1","statement":"Care este unitatea de măsură în SI pentru căldura specifică?","difficulty":1,"answers":{"A":"J","B":"J/K","C":"J/(kg·K)","D":"J/kg"},"correct_answer":"C"},
    {"type":"custom_text","title":"Trei factori pentru Q","data":{"body":"### Trei factori pentru Q\n\nÎnlocuiește C cu mc în formula învățată. Cât timp materialul rămâne în aceeași stare și c este constantă, ai\n\n$$Q=mc\\Delta T$$\n\nO cană conține 250 g de apă. Cum 1000 g înseamnă 1 kg, masa este 0,25 kg. Pentru o încălzire de la 20 la 30 °C obții $Q=0{,}25\\cdot4200\\cdot10=10500$ J, adică 10,5 kJ."}},
    {"type":"simulation","title":"Apă sau metal?","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=material"}},
    {"type":"grila","title":"Masa se schimbă","id":"FIZ-X-CAL-3-2","statement":"Tai în două părți egale o bară omogenă. Compară fiecare jumătate cu bara întreagă la aceeași temperatură.","difficulty":2,"answers":{"A":"C și c se înjumătățesc","B":"C se înjumătățește, c rămâne la fel","C":"C rămâne la fel, c se înjumătățește","D":"C și c rămân la fel"},"correct_answer":"B"},
    {"type":"grila","title":"Apa încălzită","id":"FIZ-X-CAL-3-3","source":"FIZ-IX-041","statement":"Care este căldura necesară pentru a încălzi $2 \\, \\text{kg}$ de apă de la $20°\\text{C}$ la $80°\\text{C}$? Se dă căldura specifică a apei $c = 4200 \\, \\text{J/(kg} \\cdot \\text{°C)}$.","difficulty":2,"answers":{"A":"$Q = 504000 \\, \\text{J}$","B":"$Q = 50400 \\, \\text{J}$","C":"$Q = 5040 \\, \\text{J}$","D":"$Q = 168000 \\, \\text{J}$","E":"$Q = 336000 \\, \\text{J}$","F":"$Q = 84000 \\, \\text{J}$"},"correct_answer":"A"},
    {"type":"custom_text","title":"De la Q la material","data":{"body":"### De la Q la material\n\nÎn grila cu 2 kg de apă, creșterea este 60 K. Rezultă $Q=2\\cdot4200\\cdot60=504000$ J.\n\nDacă materialul este necunoscut, împarți Q la masă și la variația temperaturii. Astfel $c=Q/(m\\Delta T)$. Verifică unitatea înainte de calcul. Cu masa în kg și căldura în J vei obține J/(kg·K)."}},
    {"type":"problem","title":"Proba din laborator","id":"CAL-X-03","statement":"O probă de 400 g primește 3,6 kJ și se încălzește de la 20 °C la 30 °C. Află capacitatea calorică a probei și căldura specifică a materialului.","difficulty":"Mediu","subpoints":[{"label":"a)","text_before":"C = ","correct_value":360,"text_after":" J/K"},{"label":"b)","text_before":"c = ","correct_value":900,"text_after":" J/(kg·K)"}]},
    {"type":"custom_text","title":"Verifică prin înmulțire","data":{"body":"### Verifică prin înmulțire\n\nÎmparți 3600 J la 10 K și obții **360 J/K** pentru probă. Împarți apoi la 0,4 kg și obții **900 J/(kg·K)** pentru material.\n\nProba este mai mică de un kilogram. De aceea are nevoie de numai 360 J pentru un kelvin, deși un kilogram ar avea nevoie de 900 J."}}
  ]},
  {"slug":"ecuatia-calorimetrica","title":"Ecuația calorimetrică","description":"Prezice și calculează temperatura finală când amesteci apă caldă și apă rece.","items":[
    {"type":"custom_text","title":"Unde ajunge energia?","data":{"body":"### Unde ajunge energia?\n\nAmesteci apă la 70 °C cu apă la 10 °C. Considerăm că vasul nu absoarbe căldură și că pereții lui nu lasă căldura să treacă spre exterior sau din exterior. Numim această izolație **adiabatică**.\n\nApa caldă cedează exact energia pe care o primește apa rece. De exemplu, la −600 J pentru apa caldă corespund +600 J pentru cea rece. Cu semne, **ecuația calorimetrică** este\n\n$$Q_1+Q_2=0$$\n\nAmbele cantități de apă ajung la aceeași temperatură, pe care o notăm cu $t_e$. Ea trebuie să fie între 10 și 70 °C."}},
    {"type":"grila","title":"Bilanțul cu semne","id":"FIZ-X-CAL-4-1","statement":"Două corpuri schimbă căldură numai între ele. Primul primește 1,2 kJ. Care este Q pentru al doilea?","difficulty":1,"answers":{"A":"+1200 J","B":"−1,2 J","C":"0 J","D":"−1200 J"},"correct_answer":"D"},
    {"type":"custom_text","title":"Cum așezi temperaturile?","data":{"body":"### Cum așezi temperaturile?\n\nLuăm 1 kg de apă la 70 °C și 3 kg la 10 °C. Scriem de ambele părți cantități pozitive. Apa caldă se răcește cu $70-t_e$, iar cea rece se încălzește cu $t_e-10$.\n\n$$1\\cdot c(70-t_e)=3\\cdot c(t_e-10)$$\n\nAmbele probe sunt apă, deci împărțim prin același c. Obținem $70-t_e=3t_e-30$, apoi $100=4t_e$. Rezultă **25 °C**. Apa rece este de trei ori mai multă și se încălzește cu doar 15 K, cât o treime din răcirea apei calde."}},
    {"type":"simulation","title":"Când este corectă media simplă?","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=amestec"}},
    {"type":"grila","title":"Două mase diferite","id":"FIZ-X-CAL-4-2","source":"FIZ-IX-042","statement":"Se amestecă $1 \\, \\text{kg}$ de apă la $80°\\text{C}$ cu $2 \\, \\text{kg}$ de apă la $20°\\text{C}$. Care este temperatura de echilibru? (Se neglijează pierderile de căldură)","difficulty":3,"answers":{"A":"$T = 40°\\text{C}$","B":"$T = 50°\\text{C}$","C":"$T = 60°\\text{C}$","D":"$T = 30°\\text{C}$","E":"$T = 45°\\text{C}$","F":"$T = 35°\\text{C}$"},"correct_answer":"A"},
    {"type":"custom_text","title":"Metoda rapidă pentru aceeași substanță","data":{"body":"### Metoda rapidă pentru aceeași substanță\n\nÎn grila anterioară, kilogramul de apă caldă se răcește cu 40 K, iar cele două kilograme de apă rece se încălzesc cu 20 K. Amestecul ajunge la **40 °C**.\n\nPentru același lichid, cu c constantă, poți înmulți fiecare temperatură cu masa ei și împărți suma la masa totală. Aceasta este **media ponderată**.\n\n$$t_e=\\frac{m_1t_1+m_2t_2}{m_1+m_2}$$\n\nMedia simplă a temperaturilor funcționează aici doar pentru mase egale. Dacă materialele diferă, compari capacitățile lor calorice."}},
    {"type":"grila","title":"Model BAC · Amestec în vas izolat","id":"FIZ-X-CAL-4-3","statement":"Amesteci 2 kg de apă la 80 °C cu 3 kg de apă la 10 °C. Neglijezi vasul și orice schimb cu exteriorul. Ce temperatură finală obții?","difficulty":2,"answers":{"A":"35 °C","B":"38 °C","C":"45 °C","D":"48 °C"},"correct_answer":"B"},
    {"type":"custom_text","title":"De la apă la două sfere","data":{"body":"### De la apă la două sfere\n\nÎn grila de tip BAC obții $(2\\cdot80+3\\cdot10)/5=38$ °C. Rezultatul este mai aproape de 10 °C, fiindcă ai mai multă apă rece.\n\nEcuația calorimetrică funcționează și pentru solide în contact. Dacă sferele au aceeași masă și sunt din același material, au capacități calorice egale. Temperatura de echilibru este atunci exact la mijloc."}},
    {"type":"problem","title":"Două sfere identice de cupru","id":"CAL-X-04","statement":"Două sfere de cupru, fiecare de 500 g, au temperaturile de 90 °C și 50 °C. Sunt puse în contact într-un mediu izolat. Folosește c = 385 J/(kg·K). Află temperatura finală și cantitățile de căldură cedată și primită, ambele exprimate ca valori pozitive.","difficulty":"Mediu","subpoints":[{"label":"a)","text_before":"Temperatura finală = ","correct_value":70,"text_after":" °C"},{"label":"b)","text_before":"Cantitatea cedată = ","correct_value":3850,"text_after":" J"},{"label":"c)","text_before":"Cantitatea primită = ","correct_value":3850,"text_after":" J"}],"source":"T82"},
    {"type":"custom_text","title":"Ce se întâmplă cu energia sferelor?","data":{"body":"### Ce se întâmplă cu energia sferelor?\n\nTemperatura comună este $(90+50)/2=70$ °C. O sferă se răcește cu 20 K, iar cealaltă se încălzește cu 20 K. Masa fiecăreia este de 0,5 kg.\n\nFiecare schimbă $0{,}5\\cdot385\\cdot20=3850$ J. Cu semne, sfera fierbinte are Q = −3850 J, iar cea rece Q = +3850 J. Suma este zero, deci energia se conservă."}}
  ]},
  {"slug":"calorimetrul","title":"Cum măsori căldura specifică?","description":"Ține cont de energia primită de vas și află căldura specifică a unui material necunoscut.","items":[
    {"type":"custom_text","title":"Și vasul se încălzește","data":{"body":"### Și vasul se încălzește\n\nUn **calorimetru** este un vas bine izolat, cu termometru, folosit pentru a măsura căldura schimbată. În el pui apă rece, apoi un metal cald. Apa și pereții interiori se încălzesc împreună.\n\nDacă vasul are capacitatea $C_{\\text{vas}}=80$ J/K și se încălzește cu 5 K, el primește $80\\cdot5=400$ J. Această energie vine tot de la metal.\n\nCând enunțul spune că vasul are capacitate neglijabilă, poți lua $C_{\\text{vas}}=0$. Izolarea față de cameră singură nu îți permite să faci asta."}},
    {"type":"grila","title":"Pereții vasului","id":"FIZ-X-CAL-5-1","statement":"Un calorimetru cu C = 120 J/K se încălzește de la 20 °C la 24 °C. Câtă căldură primește doar vasul?","difficulty":1,"answers":{"A":"480 J","B":"30 J","C":"2880 J","D":"0 J"},"correct_answer":"A"},
    {"type":"custom_text","title":"Cine primește căldura?","data":{"body":"### Cine primește căldura?\n\nApa și vasul pornesc de la aceeași temperatură. Ambele trec prin aceeași variație, deci poți aduna capacitățile lor.\n\n$$C_{\\text{rece}}=m_{\\text{apă}}c_{\\text{apă}}+C_{\\text{vas}}$$\n\nPentru 0,1 kg de apă cu c = 4200 J/(kg·K) și un vas de 80 J/K, obții 420 + 80 = 500 J/K. Dacă ansamblul trece de la 20 la 24 °C, primește 500 × 4 = 2000 J.\n\nVasul este izolat de cameră, deci metalul a cedat aceiași 2000 J."}},
    {"type":"simulation","title":"Compară două calorimetre","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=vas"}},
    {"type":"grila","title":"Capacități care se adună","id":"FIZ-X-CAL-5-2","statement":"Un vas de 60 J/K conține 200 g de apă cu c = 4200 J/(kg·K). Apa și vasul se încălzesc împreună cu 1 K. Câtă căldură primesc în total?","difficulty":2,"answers":{"A":"840 J","B":"60 J","C":"900 J","D":"4260 J"},"correct_answer":"C"},
    {"type":"custom_text","title":"Când materialele diferă","data":{"body":"### Când materialele diferă\n\nDacă un corp cald are capacitatea $C_1$ și ansamblul rece are capacitatea $C_2$, înlocuiești masele din media ponderată cu aceste capacități.\n\n$$t_e=\\frac{C_1t_1+C_2t_2}{C_1+C_2}$$\n\nÎn grila următoare neglijează vasul și pierderile. Valorile lui c sunt date pentru un gram, deci înmulțește direct cu masele în grame. Pentru cupru, de exemplu, obții $500\\cdot0{,}39=195$ J/K."}},
    {"type":"grila","title":"Cupru și apă","id":"FIZ-X-CAL-5-3","source":"FIZ-X-017","statement":"Un bloc de cupru de masă $m = 500 \\, \\text{g}$ la temperatura $t_1 = 100°\\text{C}$ este introdus într-un calorimetru cu $M = 200 \\, \\text{g}$ apă la $t_2 = 20°\\text{C}$. Care este temperatura de echilibru? Se dă $c_{Cu} = 0.39 \\, \\text{J/(g} \\cdot °\\text{C)}$, $c_{apa} = 4.18 \\, \\text{J/(g} \\cdot °\\text{C)}$.","difficulty":3,"answers":{"A":"$t_f \\approx 35°\\text{C}$","B":"$t_f \\approx 42°\\text{C}$","C":"$t_f \\approx 50°\\text{C}$","D":"$t_f \\approx 28°\\text{C}$","E":"$t_f \\approx 60°\\text{C}$","F":"$t_f \\approx 55°\\text{C}$"},"correct_answer":"A"},
    {"type":"custom_text","title":"Cum afli c pentru metal?","data":{"body":"### Cum afli c pentru metal?\n\nPentru apa din grilă, $C_2=200\\cdot4{,}18=836$ J/K. Media cu ponderile 195 și 836 dă aproximativ **35,1 °C**.\n\nDacă termometrul îți dă temperatura finală, calculezi mai întâi cât au primit apa și vasul împreună. Apoi împarți energia primită la masa metalului și la scăderea temperaturii acestuia.\n\n$$c_m=\\frac{Q_{\\text{primit}}}{m_m(t_m-t_e)}$$\n\nAici $m_m$ este masa metalului și $t_m$ este temperatura lui inițială.\n\nDacă lichidul este necunoscut, inversezi rolurile. Calculează întâi energia cedată de corpul cald. În problema următoare, neglijează vasul și schimbul cu exteriorul. Lucrează în grame."}},
    {"type":"problem","title":"Un lichid necunoscut","id":"CAL-X-05","statement":"Un corp de 100 g, cu c = 0,39 J/(g·K), aflat la 100 °C, este introdus în 200 g de lichid la 20 °C. Temperatura comună devine 25 °C. Neglijează vasul și pierderile și află căldura specifică a lichidului.","difficulty":"Mediu","subpoints":[{"label":"a)","text_before":"c lichid = ","correct_value":2.925,"text_after":" J/(g·K)"}],"source":"T77"},
    {"type":"custom_text","title":"De ce împărțim la 5 K?","data":{"body":"### De ce împărțim la 5 K?\n\nCorpul fierbinte se răcește cu 100 − 25 = 75 K. Cedează $100\\cdot0{,}39\\cdot75=2925$ J. Această energie ajunge la lichid.\n\nLichidul se încălzește cu 25 − 20 = 5 K. Pentru un gram și un kelvin, obții $2925/(200\\cdot5)=2{,}925$ J/(g·K). Este aceeași valoare ca **2925 J/(kg·K)**."}}
  ]},
  {"slug":"caldura-molara","title":"Căldura molară","description":"Treci de la grame la moli și alegi coeficientul potrivit după unitatea din enunț.","items":[
    {"type":"custom_text","title":"Ce numărăm în moli?","data":{"body":"### Ce numărăm în moli?\n\nUn gaz este alcătuit din particule foarte mici. Unele sunt atomi individuali. Când mai mulți atomi sunt legați între ei, formează o moleculă.\n\nUn **mol** grupează aproximativ $6{,}02\\cdot10^{23}$ particule de tipul precizat. La fel cum o duzină înseamnă 12 obiecte, un mol înseamnă un număr fix de particule. Notăm cantitatea de substanță cu $\\nu$, citit „niu”.\n\n**Masa molară** $\\mu$ este masa unui mol. Dacă un mol de oxigen molecular are 32 g, în 64 g sunt $\\nu=m/\\mu=64/32=2$ mol. Folosește aceeași unitate de masă sus și jos."}},
    {"type":"grila","title":"Câți moli ai?","id":"FIZ-X-CAL-6-1","statement":"Masa molară a azotului molecular este 28 g/mol. Câți moli se află în 84 g?","difficulty":1,"answers":{"A":"0,33 mol","B":"3 mol","C":"28 mol","D":"56 mol"},"correct_answer":"B"},
    {"type":"custom_text","title":"Cât primește un mol?","data":{"body":"### Cât primește un mol?\n\n**Căldura molară** este energia necesară pentru a încălzi un mol cu 1 K în condiții precizate. O notăm aici cu $C_m$ și o exprimăm în J/(mol·K).\n\nDacă $C_m=20$ J/(mol·K), un mol are nevoie de 20 J pentru fiecare kelvin. Trei moli au nevoie de 60 J pentru fiecare kelvin. Pentru 5 K, cei trei moli primesc 300 J.\n\n$$Q=\\nu C_m\\Delta T$$\n\nÎn enunțuri poți întâlni litera C și pentru căldura molară. Unitatea îți spune dacă valoarea este pentru un mol sau pentru tot corpul."}},
    {"type":"simulation","title":"Câtă energie primește fiecare mol?","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=moli"}},
    {"type":"grila","title":"Recunoaște coeficientul","id":"FIZ-X-CAL-6-2","statement":"Ce mărime se exprimă în J/(mol·K)?","difficulty":1,"answers":{"A":"Capacitatea calorică","B":"Masa molară","C":"Căldura specifică","D":"Căldura molară"},"correct_answer":"D"},
    {"type":"custom_text","title":"Cum treci de la c la căldura molară?","data":{"body":"### Cum treci de la c la căldura molară?\n\nPentru același proces, poți scrie căldura folosind fie masa, fie cantitatea de substanță. Cum $m=\\nu\\mu$, obții\n\n$$C_m=\\mu c$$\n\nDacă c este în J/(kg·K), folosești μ în **kg/mol**. Pentru μ = 32 g/mol scrii 0,032 kg/mol. Dacă c = 650 J/(kg·K), rezultă $C_m=0{,}032\\cdot650=20{,}8$ J/(mol·K)."}},
    {"type":"grila","title":"Din moli în kilograme","id":"FIZ-X-CAL-6-3","statement":"O substanță are masa molară de 40 g/mol și căldura molară de 20 J/(mol·K). Care este căldura specifică în aceleași condiții?","difficulty":2,"answers":{"A":"500 J/(kg·K)","B":"0,5 J/(kg·K)","C":"800 J/(kg·K)","D":"50 J/(kg·K)"},"correct_answer":"A"},
    {"type":"problem","title":"O probă de oxigen","id":"CAL-X-06","statement":"Încălzești 96 g de oxigen molecular de la 17 °C la 37 °C. În aceste condiții, μ = 32 g/mol și căldura molară este 21 J/(mol·K). Calculează cantitatea de substanță, capacitatea calorică a întregii probe și căldura primită.","difficulty":"Mediu","subpoints":[{"label":"a)","text_before":"ν = ","correct_value":3,"text_after":" mol"},{"label":"b)","text_before":"C probă = ","correct_value":63,"text_after":" J/K"},{"label":"c)","text_before":"Q = ","correct_value":1260,"text_after":" J"}]},
    {"type":"custom_text","title":"Verificarea prin unități","data":{"body":"### Verificarea prin unități\n\nÎn grilă, împarți 20 la 0,040 și obții **500 J/(kg·K)**.\n\nÎn problemă, $96/32=3$ mol. Pentru fiecare kelvin, proba întreagă primește $3\\cdot21=63$ J. La o creștere de 20 K obții **1260 J**.\n\nPrivește ce se reduce în produs. Mai întâi molii, apoi kelvinii. La sfârșit rămân jouli."}}
  ]},
  {"slug":"gaze-ideale-la-bac","title":"Căldura schimbată de un gaz ideal","description":"Alege între volum constant și presiune constantă. Folosește relația Robert–Mayer în exerciții de BAC.","items":[
    {"type":"custom_text","title":"Un gaz într-un cilindru","data":{"body":"### Un gaz într-un cilindru\n\nÎn modelul de **gaz ideal**, particulele sunt foarte mici față de distanțele dintre ele și interacționează doar la ciocniri. Gazul monoatomic are particule formate din câte un atom, cel diatomic din câte doi atomi.\n\nSpațiul ocupat de gaz este **volumul** V. Ciocnirile particulelor cu pereții produc o forță. Forța perpendiculară pe fiecare unitate de suprafață dă **presiunea** p.\n\nUn piston este un capac care poate aluneca în cilindru. Dacă îl blochezi, volumul rămâne constant. Procesul se numește **izocor**. Dacă pistonul se mișcă menținând presiunea constantă, procesul este **izobar**."}},
    {"type":"custom_text","title":"Unde se duce energia primită?","data":{"body":"### Unde se duce energia primită?\n\nEnergia mișcării dezordonate a particulelor unui gaz ideal este energie internă, U. Pentru o cantitate fixă de gaz ideal, U depinde doar de temperatură.\n\nCând gazul împinge pistonul și îl deplasează, îi transferă energie. Numim acest transfer **lucru mecanic** L, măsurat tot în jouli. Luăm L pozitiv când gazul se destinde, adică își mărește volumul.\n\nPrincipiul I al termodinamicii exprimă conservarea energiei în aceste procese.\n\n$$Q=\\Delta U+L$$\n\nDacă pistonul este blocat, L = 0. Toată căldura primită mărește energia internă."}},
    {"type":"grila","title":"Pistonul blocat","id":"FIZ-X-CAL-7-1","source":"FIZ-X-013","statement":"Un gaz ideal monoatomic primește căldura $Q = 500 \\, \\text{J}$ într-o transformare izocoră. Care este variația energiei interne?","difficulty":2,"answers":{"A":"$\\Delta U = 0$","B":"$\\Delta U = 250 \\, \\text{J}$","C":"$\\Delta U = 500 \\, \\text{J}$","D":"$\\Delta U = 300 \\, \\text{J}$","E":"$\\Delta U = 750 \\, \\text{J}$","F":"$\\Delta U = -500 \\, \\text{J}$"},"correct_answer":"C"},
    {"type":"custom_text","title":"De ce există două călduri molare?","data":{"body":"### De ce există două călduri molare?\n\nÎn grila anterioară, $\\Delta U=Q=500$ J. Pentru încălzire la volum constant, notăm căldura molară cu $C_V$. Avem $Q_V=\\nu C_V\\Delta T$.\n\nLa presiune constantă, gazul încălzit împinge și pistonul. Pentru aceeași creștere de temperatură îi trebuie mai multă energie. Folosim $Q_p=\\nu C_p\\Delta T$.\n\nDiferența dintre căldurile molare este constanta gazelor ideale, $R\\approx8{,}31$ J/(mol·K). Aceasta este **relația Robert–Mayer**.\n\n$$C_p-C_V=R$$\n\nPentru gazul ideal monoatomic din simulare folosim $C_V=1{,}5R$. Dacă eliberezi pistonul la presiune constantă, adaugi R și obții $C_p=2{,}5R$."}},
    {"type":"simulation","title":"Blochează sau eliberează pistonul","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=piston"}},
    {"type":"grila","title":"Relația Robert–Mayer","id":"FIZ-X-CAL-7-2","statement":"Pentru un gaz ideal, căldura molară la volum constant este 1,5R. Cât este căldura molară la presiune constantă?","difficulty":2,"answers":{"A":"0,5R","B":"1,5R","C":"3,5R","D":"2,5R"},"correct_answer":"D"},
    {"type":"custom_text","title":"Când primești L în enunț","data":{"body":"### Când primești L în enunț\n\nLa aceeași creștere de temperatură, variația energiei interne a gazului ideal este aceeași în ambele procese, $\\Delta U=\\nu C_V\\Delta T$.\n\nLa presiune constantă, diferența dintre Q și ΔU este lucrul mecanic. Din relația Robert–Mayer rezultă $L=\\nu R\\Delta T$. Împarte formula căldurii la cea a lucrului mecanic pentru o destindere izobară.\n\n$$\\frac{Q_p}{L}=\\frac{C_p}{R}$$\n\nDacă $C_p=2{,}5R$ și L = 100 J, gazul a primit 250 J. Restul de 150 J reprezintă creșterea energiei interne.\n\nDacă ai nevoie de temperatura finală, din formula lui L obții $\\Delta T=L/(\\nu R)$. Aduni această creștere la temperatura inițială exprimată în kelvini.\n\nPentru problema de după grilă, folosește R = 8,31 J/(mol·K) și aproximarea 273 pentru trecerea la kelvini."}},
    {"type":"grila","title":"Destinderea izobară","id":"FIZ-X-CAL-7-3","source":"FIZ-X-014","statement":"Un gaz ideal diatomic ($C_V = 5R/2$, $C_p = 7R/2$) efectuează o expansiune izobară. Dacă lucrul mecanic efectuat este $L = 200 \\, \\text{J}$, care este căldura primită de gaz?","difficulty":3,"answers":{"A":"$Q = 200 \\, \\text{J}$","B":"$Q = 500 \\, \\text{J}$","C":"$Q = 700 \\, \\text{J}$","D":"$Q = 400 \\, \\text{J}$","E":"$Q = 350 \\, \\text{J}$","F":"$Q = 1000 \\, \\text{J}$"},"correct_answer":"C"},
    {"type":"problem","title":"Destinderea unui gaz monoatomic","id":"CAL-X-07","statement":"Doi moli de gaz ideal monoatomic pornesc de la 27 °C și efectuează un lucru mecanic de 1662 J la presiune constantă. Folosește R = 8,31 J/(mol·K), Cᵥ = 1,5R și rotunjirea la 273. Determină temperatura finală în kelvini, variația energiei interne și căldura primită.","difficulty":"Mediu","subpoints":[{"label":"a)","text_before":"Temperatura finală = ","correct_value":400,"text_after":" K"},{"label":"b)","text_before":"ΔU = ","correct_value":2493,"text_after":" J"},{"label":"c)","text_before":"Q = ","correct_value":4155,"text_after":" J"}],"source":"T50"},
    {"type":"custom_text","title":"Verifică energia pe două căi","data":{"body":"### Verifică energia pe două căi\n\nÎn grila cu gaz diatomic, $C_p/R=7/2$. Din 200 J de lucru mecanic rezultă $Q_p=3{,}5\\cdot200=700$ J.\n\nPentru problema cu gaz monoatomic pornești de la 27 + 273 = 300 K. Din $\\Delta T=1662/(2\\cdot8{,}31)=100$ K obții **400 K** la final.\n\n$\\Delta U=1{,}5\\cdot1662=2493$ J. Adaugi lucrul mecanic și obții $Q=2493+1662=4155$ J. Verifică și direct cu $Q_p=2{,}5L$."}}
  ]},
  {"slug":"schimbari-de-stare","title":"Aprofundare · Schimbări de stare","description":"Urmărește ce arată termometrul când se topește gheața și când fierbe apa.","items":[
    {"type":"custom_text","title":"Același material, trei stări","data":{"body":"### Același material, trei stări\n\nGheața este apă în stare **solidă**. Își păstrează forma. Apa **lichidă** ia forma vasului. Vaporii de apă sunt un **gaz** și ocupă tot spațiul disponibil.\n\nCând gheața devine apă lichidă, are loc **topirea**. Trecerea inversă se numește **solidificare**. La presiunea atmosferică normală, adică presiunea de referință a aerului la nivelul mării, gheața pură se topește la 0 °C."}},
    {"type":"grila","title":"Din lichid în solid","id":"FIZ-X-CAL-8-1","statement":"Ce schimbare de stare are loc când apa lichidă devine gheață?","difficulty":1,"answers":{"A":"Se topește","B":"Se solidifică","C":"Rămâne lichidă","D":"Se încălzește fără să își schimbe starea"},"correct_answer":"B"},
    {"type":"custom_text","title":"De unde vin picăturile de pe capac?","data":{"body":"### De unde vin picăturile de pe capac?\n\nTrecerea din lichid în gaz se numește **vaporizare**. La suprafața apei poate avea loc și la temperatura camerei. Atunci o numim **evaporare**. Când se formează bule de vapori în întreg lichidul, vorbim de **fierbere**.\n\nLa presiune atmosferică normală, apa pură fierbe la aproximativ 100 °C. Dacă vaporii întâlnesc un capac rece, ei pot reveni la starea lichidă. Aceasta este **condensarea**. Picăturile de pe capac sunt apă lichidă."}},
    {"type":"grila","title":"O oglindă aburită","id":"FIZ-X-CAL-8-2","statement":"După un duș, vaporii de apă formează picături pe oglinda rece. Cum se numește fenomenul?","difficulty":1,"answers":{"A":"Fierbere","B":"Evaporare","C":"Topire","D":"Condensare"},"correct_answer":"D"},
    {"type":"custom_text","title":"De ce se oprește termometrul la zero?","data":{"body":"### De ce se oprește termometrul la zero?\n\nÎncălzești încet gheață pură de la −10 °C, la presiune constantă normală. La început crește temperatura. Când ajunge la 0 °C, energia primită ajută particulele să iasă din aranjamentul fix al solidului.\n\nPână se topește ultima bucată, gheața și apa în echilibru rămân la **0 °C**. Pe graficul temperaturii în funcție de căldura primită apare o porțiune orizontală, numită **palier**.\n\nPe palier, ΔT este zero, dar corpul primește energie. Formula $Q=mc\\Delta T$ se aplică separat pe porțiunile de încălzire în care starea nu se schimbă."}},
    {"type":"simulation","title":"Urmărește palierul de topire","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=topire"}},
    {"type":"grila","title":"Termometrul indică 0 °C","id":"FIZ-X-CAL-8-3","statement":"Un amestec de gheață și apă pură la 0 °C primește căldură la presiune atmosferică normală. Mai rămâne gheață la final, în echilibru cu apa. Ce s-a schimbat?","difficulty":2,"answers":{"A":"S-a topit o parte din gheață","B":"Temperatura a depășit 0 °C","C":"A crescut masa de gheață","D":"Nu s-a transferat energie"},"correct_answer":"A"},
    {"type":"problem","title":"Până la prima picătură","id":"CAL-X-08","statement":"Încălzești 200 g de gheață de la −15 °C până la 0 °C, chiar înainte de topire. Folosește c pentru gheață de 2100 J/(kg·K). Află variația temperaturii și căldura primită în această etapă.","difficulty":"Ușor","subpoints":[{"label":"a)","text_before":"ΔT = ","correct_value":15,"text_after":" K"},{"label":"b)","text_before":"Q = ","correct_value":6300,"text_after":" J"}]},
    {"type":"custom_text","title":"Unde oprești calculul?","data":{"body":"### Unde oprești calculul?\n\nVariația este $0-(-15)=15$ K. Ai 0,2 kg de gheață, deci $Q=0{,}2\\cdot2100\\cdot15=6300$ J.\n\nAcești **6,3 kJ** aduc gheața la temperatura de topire. Pentru a o transforma în apă la aceeași temperatură ai nevoie de energie suplimentară. În lecția următoare o vei calcula separat."}}
  ]},
  {"slug":"calduri-latente","title":"Aprofundare · Călduri latente","description":"Calculează energia pentru topire și vaporizare. Verifică dacă se topește toată gheața.","items":[
    {"type":"custom_text","title":"Energia de pe palier","data":{"body":"### Energia de pe palier\n\nCăldura necesară pentru a transforma complet 1 kg de substanță dintr-o stare în alta, la temperatura de transformare și la presiune constantă, se numește **căldură latentă specifică**. O notăm cu $\\lambda$ și o măsurăm în J/kg.\n\nLa topire sau vaporizare, masa m primește căldura $Q=m\\lambda$. La solidificare sau condensare, aceeași masă cedează aceeași cantitate în condiții identice, deci Q este negativ.\n\nPentru topirea gheții folosim 334 kJ/kg. La 0 °C, pentru 0,1 kg ai nevoie de 33,4 kJ."}},
    {"type":"grila","title":"La temperatura de topire","id":"FIZ-X-CAL-9-1","statement":"Ce căldură trebuie să primească 0,5 kg de gheață la 0 °C pentru a deveni apă la 0 °C? Se dă λ = 334 kJ/kg.","difficulty":1,"answers":{"A":"0 kJ","B":"668 kJ","C":"167 kJ","D":"334 kJ"},"correct_answer":"C"},
    {"type":"custom_text","title":"Ajunge căldura pentru toată gheața?","data":{"body":"### Ajunge căldura pentru toată gheața?\n\nPui 100 g de gheață la 0 °C în 200 g de apă la 20 °C. Neglijezi vasul și orice pierderi. Dacă apa ajunge la 0 °C, poate ceda cel mult $0{,}2\\cdot4200\\cdot20=16800$ J.\n\nPentru topire completă ar trebui 33 400 J. Energia disponibilă este mai mică, deci la final rămâne gheață și temperatura este **0 °C**. Masa topită este $16800/334000\\approx0{,}0503$ kg.\n\nDacă apa ar putea ceda mai mult decât trebuie pentru topire, energia rămasă ar încălzi toată apa, inclusiv apa provenită din gheață."}},
    {"type":"simulation","title":"Câtă gheață mai rămâne?","data":{"embedUrl":"https://planck.academy/simulations/calorimetrie/index.html?lab=gheata"}},
    {"type":"grila","title":"Cât se topește?","id":"FIZ-X-CAL-9-2","statement":"Un bloc de 500 g de gheață aflat la 0 °C primește 33,4 kJ fără pierderi. Ce masă de gheață se topește dacă λ = 334 kJ/kg?","difficulty":2,"answers":{"A":"10 g","B":"100 g","C":"400 g","D":"500 g"},"correct_answer":"B"},
    {"type":"custom_text","title":"De la gheață la vapori","data":{"body":"### De la gheață la vapori\n\nLa presiune normală, desparte drumul de la gheață sub 0 °C la vapori la 100 °C în patru etape.\n\n**1.** Încălzești gheața până la 0 °C cu $mc_{g}\\Delta T_g$.\n\n**2.** Topești gheața cu $m\\lambda_t$.\n\n**3.** Încălzești apa de la 0 la 100 °C cu $mc_{a}\\cdot100$.\n\n**4.** Vaporizezi apa cu $m\\lambda_v$.\n\nAduni energiile. În grila următoare, valorile sunt pe gram, deci lucrează în grame. Dacă rezultatul este în jouli, împarte la 1000 pentru kJ."}},
    {"type":"grila","title":"Patru etape","id":"FIZ-X-CAL-9-3","statement":"Transformi 100 g de gheață de la −10 °C în vapori la 100 °C la presiune normală. Căldurile specifice sunt 2,09 J/(g·K) pentru gheață și 4,18 J/(g·K) pentru apă. Topirea cere 334 J/g, iar vaporizarea 2260 J/g. Câtă căldură primește proba în total?","difficulty":3,"answers":{"A":"77,29 kJ","B":"226 kJ","C":"301,20 kJ","D":"303,29 kJ"},"correct_answer":"D"},
    {"type":"custom_text","title":"Verifică pe rând cele patru etape","data":{"body":"### Verifică pe rând cele patru etape\n\nPentru cele 100 g din grilă, încălzirea gheții cere 2,09 kJ. Topirea cere 33,4 kJ. Încălzirea apei cere 41,8 kJ, iar vaporizarea 226 kJ.\n\nÎn total obții **303,29 kJ**. Dacă ai obținut 301,20 kJ, ai omis încălzirea gheții. Observă câtă energie consumă vaporizarea, deși temperatura rămâne 100 °C.\n\nÎn problema următoare, neglijezi căldura absorbită de vas și pierderile spre exterior. Aburul este apă în stare gazoasă. Urmărește acum drumul invers. Întâi cedează energie când se condensează la 100 °C. Apoi apa formată se răcește până la temperatura finală și mai cedează energie."}},
    {"type":"problem","title":"Cât abur s-a condensat?","id":"CAL-X-09","statement":"Într-un calorimetru ideal se introduc 200 g de apă la 20 °C și abur la 100 °C. Aburul se condensează complet, iar apa ajunge la 70 °C. Calculează masa aburului condensat, în kg. Folosește c = 4185 J/(kg·K) pentru apă și λ = 2 260 000 J/kg pentru condensare.","difficulty":"Mediu","subpoints":[{"label":"a)","text_before":"Masa aburului = ","correct_value":0.017543,"text_after":" kg"}],"source":"T78"},
    {"type":"custom_text","title":"Două contribuții de la aceeași masă","data":{"body":"### Două contribuții de la aceeași masă\n\nApa rece primește $0{,}2\\cdot4185\\cdot(70-20)=41850$ J.\n\nFiecare kilogram de abur cedează 2 260 000 J prin condensare. Apa rezultată se răcește apoi cu 30 K și mai cedează $4185\\cdot30=125550$ J pe kilogram.\n\nÎn total, un kilogram cedează 2 385 550 J. Împarți energia primită la această valoare și obții $m=41850/2385550\\approx0{,}01754$ kg, adică **17,54 g**. Dacă uiți răcirea apei formate, vei calcula o masă prea mare."}}
  ]}
]$lessons$::jsonb;
  edition_tag constant text := 'calorimetrie-bac-2027-v1';
  base_path constant text := '/images/learning-path/calorimetrie/';
  target_chapter uuid;
  target_lesson uuid;
  block_spec jsonb;
  exercise jsonb;
  lesson_pos integer := 0;
  item_pos integer;
  first_slot integer;
  quiz_ref uuid;
  problem_ref text;
  installed integer;
  expected integer;
begin
  select c.id into strict target_chapter from public.learning_path_chapters c
    where c.slug = 'calorimetrie' and c.materie = 'fizica' and c.is_active
      and not coalesce(c.is_personalized,false)
    for update;

  select sum(jsonb_array_length(s->'items')) into expected from jsonb_array_elements(course) s;
  select count(*) into installed from public.learning_path_lesson_items i
    join public.learning_path_lessons l on l.id = i.lesson_id
    where l.chapter_id = target_chapter and i.content_json->>'edition' = edition_tag;
  if installed = expected then return; end if;
  if installed > 0 then raise exception 'Import parțial pentru Calorimetrie. Verifică ediția anterioară.'; end if;

  if exists (
    select from public.learning_path_lessons l where l.chapter_id = target_chapter and l.is_active
      and not exists (select from jsonb_array_elements(course) s where s->>'slug' = l.slug)
  ) then raise exception 'Lecție necunoscută în Calorimetrie. Verifică lista înainte de import.'; end if;

  -- Leave other routes, including the independent physics map, untouched.
  if exists (
    select from public.learning_path_lessons l
    join public.learning_path_lesson_items i on i.lesson_id = l.id
    join public.fizica_lesson_items a on a.learning_path_lesson_item_id = i.id
    join public.fizica_lessons f on f.id = a.fizica_lesson_id
    join public.fizica_chapters c on c.id = f.chapter_id
    join public.fizica_routes r on r.id = c.route_id
    where l.chapter_id = target_chapter and l.is_active and i.is_active
      and f.is_active and c.is_active and r.is_active
  ) then raise exception 'Un alt traseu folosește un item de Calorimetrie. Import oprit înainte de modificări.'; end if;

  for block_spec in select value from jsonb_array_elements(course) loop
    insert into public.learning_path_lessons
      (chapter_id, slug, title, description, image_url, lesson_type, order_index, is_active)
    values (target_chapter, block_spec->>'slug', block_spec->>'title', block_spec->>'description',
      base_path || (block_spec->>'slug') || '.webp', 'text', lesson_pos, true)
    on conflict (chapter_id, slug) where slug is not null do update
      set title = excluded.title, description = excluded.description, image_url = excluded.image_url,
          lesson_type = excluded.lesson_type, order_index = excluded.order_index, is_active = true,
          cursuri_lesson_slug = null, youtube_url = null, quiz_question_id = null, problem_id = null,
          updated_at = now()
    returning id into target_lesson;
    lesson_pos := lesson_pos + 1;

    -- Keep previous item IDs and progress. Free the unique (lesson_id, order_index) slots.
    select least(0,coalesce(min(i.order_index),0)) into first_slot
      from public.learning_path_lesson_items i where i.lesson_id = target_lesson;
    with previous as (
      select i.id, row_number() over (order by i.order_index desc) as n
      from public.learning_path_lesson_items i
      where i.lesson_id = target_lesson and (i.is_active or i.order_index >= 0)
    )
    update public.learning_path_lesson_items i
      set is_active = false, order_index = first_slot - previous.n, updated_at = now()
      from previous where previous.id = i.id;

    item_pos := 0;
    for exercise in select value from jsonb_array_elements(block_spec->'items') loop
      quiz_ref := null;
      problem_ref := null;
      if exercise->>'type' = 'grila' then
        -- Some original seeds use class 9. Verify both the content and the key,
        -- even when the expected source ID exists in this installation.
        select q.id into quiz_ref from public.quiz_questions q
          where coalesce(q.materie,'fizica') = 'fizica' and q.class in (9,10)
            and btrim(q.statement) = exercise->>'statement'
            and q.answers - 'E' - 'F' = (exercise->'answers') - 'E' - 'F'
            and coalesce(q.answers->>'E','') = coalesce(exercise->'answers'->>'E','')
            and coalesce(q.answers->>'F','') = coalesce(exercise->'answers'->>'F','')
            and q.correct_answer = exercise->>'correct_answer'
            and (coalesce(cardinality(q.correct_answers),0) = 0
                 or q.correct_answers = array[exercise->>'correct_answer'])
          order by (q.question_id = exercise->>'source') desc nulls last, q.id limit 1;
        if quiz_ref is null then
          insert into public.quiz_questions
            (question_id, class, materie, title, tags, statement, difficulty, answers, correct_answer, correct_answers)
          values (exercise->>'id', 10, 'fizica', exercise->>'title', array['Calorimetrie',block_spec->>'title'],
            exercise->>'statement', (exercise->>'difficulty')::integer, exercise->'answers',
            exercise->>'correct_answer', array[exercise->>'correct_answer'])
          returning id into quiz_ref;
        end if;
      elsif exercise->>'type' = 'problem' then
        -- Source IDs were reviewed in the PLANCK catalog. Match numeric answers as
        -- well, so an edited exercise cannot invalidate the next worked solution.
        select p.id into problem_ref from public.problems p
          where p.class::text = '10' and p.answer_type = 'value'
            and (
              (p.category = 'Calorimetrie' and btrim(p.statement) = exercise->>'statement'
                and to_jsonb(p.value_subpoints) = exercise->'subpoints')
              or (p.id = exercise->>'source' and nullif(btrim(p.statement),'') is not null
                and case when jsonb_typeof(to_jsonb(p.value_subpoints)) = 'array' then
                  jsonb_array_length(to_jsonb(p.value_subpoints)) = jsonb_array_length(exercise->'subpoints')
                  and not exists (
                    select 1 from jsonb_array_elements(to_jsonb(p.value_subpoints)) with ordinality as a(part,idx)
                    cross join lateral (
                      select (exercise->'subpoints'->(a.idx::int - 1)->>'correct_value')::numeric as wanted
                    ) expected_part
                    where case when a.part->>'correct_value' ~ '^-?[0-9]+([.][0-9]+)?$' then
                      abs((a.part->>'correct_value')::numeric - wanted) > abs(wanted) * 0.01
                      else true end
                  )
                else false end)
            )
          order by p.id limit 1;
        if problem_ref is null then
          insert into public.problems
            (id, title, description, statement, difficulty, category, class, youtube_url, answer_type, value_subpoints)
          values (exercise->>'id', exercise->>'title', block_spec->>'description', exercise->>'statement',
            exercise->>'difficulty', 'Calorimetrie', 10, '', 'value', exercise->'subpoints')
          returning id into problem_ref;
        end if;
      end if;

      insert into public.learning_path_lesson_items
        (lesson_id, item_type, title, order_index, is_active, content_json, quiz_question_id, problem_id)
      values (target_lesson, exercise->>'type', exercise->>'title', item_pos, true,
        coalesce(exercise->'data','{}'::jsonb) || jsonb_build_object('edition',edition_tag), quiz_ref, problem_ref);
      item_pos := item_pos + 1;
    end loop;

    if not exists (
      select 1 from public.learning_path_lesson_items i
      where i.lesson_id = target_lesson and i.is_active
      having count(*) = item_pos and count(*) between 6 and 10
        and count(distinct i.quiz_question_id) = 3 and count(i.problem_id) = 1
        and count(*) filter (where i.item_type = 'simulation') = 1
    ) then raise exception 'Conținut incomplet pentru %',block_spec->>'slug'; end if;
  end loop;

  update public.learning_path_chapters set icon_url = base_path || 'traseu.webp',
    description = 'Învață să calculezi căldura și temperatura de echilibru. Exersează cu grile de BAC, probleme și simulări, apoi explorează topirea și fierberea.',
    updated_at = now() where id = target_chapter;
end;
$calorimetrie$;
