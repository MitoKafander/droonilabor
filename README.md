# Droonilabor

Virtuaalne labor drooni füüsika õppimiseks: aku, tõukejõud, mass, hõljumine, raskuskese
ja päris akude mõõtmiste arvutused.
Mõeldud arvutiklassi, kus päris tõukejõustendi ei ole.

**Leht:** https://mitokafander.github.io/droonilabor/

Töötab brauseris, kontot ega paigaldust ei ole vaja. Õpilase tehtu salvestub ainult tema enda
brauserisse; serverisse ei saadeta midagi.

## Osad

| Leht | Mida teeb | Mida õpilane arvutab |
| :--- | :--- | :--- |
| **1 · Aku** | Aku kokkupanek elementidest (S ja P), laetus, pinge langus koormuse all | nimipinge, energia (Wh), suurim vool (C-arv), lennuaeg, sisetakistus |
| **2 · Päris akud** | Päris akude elementide pinged laadija ekraanilt ja whoopi lennukatse (lennuaeg, laadijalt loetud mAh) | aku pinge kokku, keskmine elemendi pinge, elementide vahe, keskmine vool lennul, lennuaeg valemiga |
| **3 · Tõukejõustend** | Mootor kaalul: gaas, tõukejõud, vool, pinge, pöörded; mõõteprotokoll ja graafikud | võimsus P = U · I, tõhusus g/W, erinevus tootja andmetest |
| **4 · Kaalumine** | Tabel grammikaaluga kaalutud osade jaoks, võrdlus tootja massiga | osade osakaal kogumassist |
| **5 · Hõljumine** | Droon lennusaalis: tõukejõud ja raskusjõud, vool, stopper, kulunud mAh | raskusjõud, tõukejõu ja kaalu suhe, hõljumisvool, lennuaeg |
| **6 · Raskuskese** | Lohistatav aku ja koorem, mootoripaaride koormus | raskuskeskme asukoht, eesmise mootoripaari tõukejõud |
| **7 · Valik** | Kooli droon eri akudega (LiPo ja Li-ion mudelakud või oma aku), võrdlustabel ja graafik; mootori KV ja ESC | lennumass, tõukejõu ja kaalu suhe, hõljumisaeg, aku suurim vool, pöörded ilma koormata, ESC varu |

Vastuseid leht ette ei ütle: õpilane arvutab ise ja leht kontrollib. Teise vale vastuse järel
annab leht vihje.

## Minu vastused (PDF)

Päises on nupp **Minu vastused (PDF)**. See näitab ühel lehel kõiki kontrollitud vastuseid (iga aku
oma eraldi), tõukejõustendi mõõteprotokolli, kaalumistabelit ning päris akude pingeid ja lennukatseid. Kirjuta nimi ja vajuta
**Salvesta PDF-ina**: avaneb printimise aken, kus vali sihtkohaks „Salvesta PDF-ina“. PDF-i saab Teamsi üles laadida.

**Vali printimise aknas sihtkohaks „Salvesta PDF-ina“**, mitte „Microsoft Print to PDF“ ega muud
printerit: siis jääb PDF-i tekst valitavaks ja selle saab laborisse tagasi laadida.

**Vastused tagasi PDF-ist:** kui kooliarvuti kustutas brauseri andmed, ava **Minu vastused (PDF)** →
**Laadi varem salvestatud PDF** (või klõpsa PDF-is lingil „Taasta vastused laboris“). Vastused,
mõõteprotokoll ja kaalumine tulevad tagasi; selle brauseri andmeid ei kustutata, PDF-i omad
liidetakse juurde. Töötab PDF-idega, mis on tehtud alates 18.12.2026.

Vastus salvestub, kui vajutad **Kontrolli**. Kui valid teise aku ja tuled tagasi või laed lehe
uuesti, ilmuvad õiged vastused lahtritesse tagasi.

## Stendi number

Päises on „Stend nr“. Stend 0 näitab täpselt tootja andmeid. Iga teise numbri (1–99) mootor ja
aku erinevad veidi, nii et igal õpilasel võivad olla oma mõõtetulemused. Näidud kõiguvad veidi,
nagu päris mõõteriistadel.

## Kust arvud tulevad

- Tõukejõud, vool, pinge ja pöörded: tootja tõmbekatse tabel (Pilotix 2807 1300KV, propeller 7035,
  toide 6S). Tabeli ridade vahel on väärtused arvutatud sirgjooneliselt. Alla 20% gaasi tootja ei
  mõõtnud; seal on näidud hinnang ja leht ütleb seda.
- Akud: mahutavus, pinge, C-arv ja energia akude siltidelt. Sisetakistus on hinnanguline mudel.
- Massid: raam PT7 V3 andmelehelt (280 g) ja mootor 2808 juhendist (~58 g). Ülejäänu kaalutakse.
- Hõljumise leht eeldab tootja katse pinget. Päris akuga langeb pinge lennu ajal ja tõukejõud väheneb.

## Failid

- `index.html`, `css/stiil.css`: leht ja kujundus. Väliseid teeke ega faile ei ole.
- `js/fyysika.js`: andmed ja arvutused (tabel, akud, hõljumine, raskuskese).
- `js/yld.js`: ühisosa (arvude vormindus, vastuste kontroll, sakid).
- `js/aku.js`, `stend.js`, `mass.js`, `lend.js`, `tasakaal.js`, `paris.js`: üks fail lehe kohta.
- `js/aruanne.js`: „Minu vastused (PDF)“.
- `test/fyysika.test.js`: arvutuste kontroll, `node test/fyysika.test.js`.

Avaldamine: `main` haru juurkaust läheb GitHub Pagesi; iga push uuendab lehte.
