/* Arvutuste kontroll: node test/fyysika.test.js */
'use strict';
var F = require('../js/fyysika.js');
var vigu = 0, kokku = 0;

function ligi(nimi, saadud, oodatud, tol) {
  kokku++;
  tol = tol === undefined ? 1e-6 : tol;
  var ok = Math.abs(saadud - oodatud) <= tol;
  if (!ok) { vigu++; console.log('VIGA  ' + nimi + ': saadud ' + saadud + ', oodatud ' + oodatud); }
  else console.log('ok    ' + nimi + ' = ' + saadud);
}
function toene(nimi, v) { kokku++; if (!v) { vigu++; console.log('VIGA  ' + nimi); } else console.log('ok    ' + nimi); }

// 1. Tabeli read tulevad tagasi täpselt (stend 0 = tootja)
var T = F.TABEL;
for (var i = 0; i < T.gaas.length; i++) {
  var m = F.mootor(T.gaas[i]);
  ligi('F ' + T.gaas[i] + '%', m.F, T.F[i]);
  ligi('I ' + T.gaas[i] + '%', m.I, T.I[i]);
  // tootja tabeli võimsus = U × I (ümardus 0,1 W piires)
  ligi('P=U·I ' + T.gaas[i] + '%', T.U[i] * T.I[i], T.P[i], 0.06);
}
// 2. Interpoleerimine ridade vahel
ligi('F 45%', F.mootor(45).F, (609 + 878) / 2);
ligi('I 95%', F.mootor(95).I, (37.97 + 46.76) / 2);
// 3. Alla 20% ja nullis
ligi('F 0%', F.mootor(0).F, 0);
ligi('I 0%', F.mootor(0).I, 0);
ligi('F 10%', F.mootor(10).F, 158 / 4);
toene('alla 20% on hinnang', F.mootor(10).hinnang === true && F.mootor(20).hinnang === false);
// 4. Monotoonsus: rohkem gaasi = rohkem tõukejõudu ja voolu
var mono = true, eel = F.mootor(0);
for (var g = 1; g <= 100; g++) { var c = F.mootor(g); if (c.F <= eel.F || c.I <= eel.I) mono = false; eel = c; }
toene('tõukejõud ja vool kasvavad gaasiga', mono);
// 5. Pöördfunktsioon
ligi('gaas 878 g jaoks', F.gaasToukejoule(878), 50, 1e-6);
ligi('gaas 400 g jaoks', F.mootor(F.gaasToukejoule(400)).F, 400, 1e-6);
toene('liiga suur tõukejõud → null', F.gaasToukejoule(3000) === null);
// 6. Hõljumine: 1600 g → 400 g mootori kohta, vool käsitsi arvutatud
var h = F.holjumine(1600);
var kasitsi_gaas = 30 + (400 - 369) / (609 - 369) * 10;
var kasitsi_I = 3.09 + (400 - 369) / (609 - 369) * (5.75 - 3.09);
ligi('hõljumisgaas 1600 g', h.gaas, kasitsi_gaas, 1e-6);
ligi('hõljumisvool 1600 g', h.I_kokku, 4 * kasitsi_I, 1e-6);
toene('10 kg ei tõuse', F.holjumine(10000) === null);
// 7. Tõukejõu ja kaalu suhe, raskusjõud, lennuaeg
ligi('max tõukejõud', F.maxToukejoud(), 4 * 2279);
ligi('T/W 1600 g', F.toukejouKaaluSuhe(1600), 9116 / 1600);
ligi('raskusjõud 1600 g', F.raskusjoud(1600), 15.696, 1e-9);
ligi('lennuaeg 5000 mAh, 20 A, 80%', F.lennuaeg(5000, 20), 12, 1e-9);
ligi('lennuaeg 8000 mAh hõljudes', F.lennuaeg(8000, h.I_kokku), 8 * 0.8 / (4 * kasitsi_I) * 60, 1e-9);
// 8. Akud: arvutatud energia klapib sildiga
F.KOOLI_AKUD.forEach(function (a) {
  var p = F.pakk(a.S, a.P, a.mAh_el, a.C, a.keemia);
  ligi('Wh ' + a.nimi, p.E_Wh, a.silt_Wh, 0.01);
});
var p8 = F.pakk(6, 2, 4000, 10, 'liion');
ligi('8000 mAh 10C suurim vool', p8.I_max, 80);
ligi('6S nimipinge', p8.U_nim, 22.2, 1e-9);
ligi('1400 mAh 150C suurim vool', F.pakk(6, 1, 1400, 150, 'lipo').I_max, 210, 1e-9);
ligi('6S LiPo täis', F.pakk(6, 1, 1400, 150, 'lipo').U_tais, 25.2, 1e-9);
ligi('6S LiPo hoiupinge', F.pakk(6, 1, 1400, 150, 'lipo').U_hoiu, 23.1, 1e-9);
toene('C puudub → suurim vool teadmata', F.pakk(2, 1, 720, null, 'lihv').I_max === null);
// 9. Klemmipinge
ligi('klemmipinge', F.klemmipinge(25.2, 20, 0.06), 24.0, 1e-9);
// 10. Raskuskese ja mootoripaarid
var rk = F.raskuskese([{ m: 800, x: 0 }, { m: 900, x: -20 }, { m: 150, x: 110 }]);
ligi('kogumass', rk.m, 1850);
ligi('raskuskese', rk.x, (900 * -20 + 150 * 110) / 1850, 1e-9);
var pr = F.paarid(1850, rk.x, 99);
ligi('paarid kokku = mass', pr.ees + pr.taga, 1850, 1e-9);
ligi('momentide tasakaal', pr.ees * 99 - pr.taga * 99, 1850 * rk.x, 1e-6);
ligi('raskuskese keskel → võrdselt', F.paarid(1000, 0, 99).ees, 500);
// 11. Stendid: 0 = tootja, teised jäävad lubatud piiridesse ja on korratavad
var t0 = F.stendiTegurid(0);
toene('stend 0 = tootja', t0.kF === 1 && t0.kI === 1 && t0.kR === 1);
var piirides = true, erinevad = {};
for (var n = 1; n <= 60; n++) {
  var t = F.stendiTegurid(n);
  if (t.kF < 0.94 || t.kF > 1.06 || t.kI < 0.95 || t.kI > 1.05 || t.kR < 0.7 || t.kR > 1.3) piirides = false;
  erinevad[t.kF.toFixed(4)] = 1;
}
toene('stendid 1–60 lubatud piirides', piirides);
toene('stendid on omavahel erinevad', Object.keys(erinevad).length >= 55);
toene('sama stend annab sama tulemuse', F.stendiTegurid(7).kF === F.stendiTegurid(7).kF);
ligi('stendi mootor = tootja × tegur', F.mootor(50, F.stendiTegurid(7)).F, 878 * F.stendiTegurid(7).kF, 1e-9);

// 12. Päris akud: elementide pinged laadijalt ja whoopi lennukatse
var e6 = F.elemendid([3.85, 3.86, 3.84, 3.85, 3.85, 3.86]);
ligi('6S pinge kokku', e6.kokku, 23.11, 1e-9);
ligi('6S keskmine elemendi pinge', e6.keskmine, 23.11 / 6, 1e-9);
ligi('6S suurim vahe mV', e6.vahe_mV, 20, 1e-6);
ligi('6S LiPo puudub täisest', 6 * F.KEEMIA.lipo.tais - e6.kokku, 2.09, 1e-9);
var e2 = F.elemendid(['3.86', '3.84']);
ligi('2S pinge kokku (tekstist)', e2.kokku, 7.70, 1e-9);
toene('puuduv element → null', F.elemendid([3.85, NaN]) === null && F.elemendid([]) === null && F.elemendid([3.85, 0]) === null);
toene('seis: täis LiHV', F.elemendiSeis(4.35, 'lihv') === 'tais');
toene('seis: LiHV 4,20 ei ole täis', F.elemendiSeis(4.20, 'lihv') === 'osaline');
toene('seis: LiPo 4,35 = üle täis', F.elemendiSeis(4.35, 'lipo') === 'yle');
toene('seis: hoiupinge LiPo 3,85', F.elemendiSeis(3.85, 'lipo') === 'hoiu');
toene('seis: hoiupinge Li-ion 3,70', F.elemendiSeis(3.70, 'liion') === 'hoiu');
toene('seis: LiPo 3,50 tühi', F.elemendiSeis(3.50, 'lipo') === 'tyhi');
toene('seis: Li-ion 3,50 ei ole tühi', F.elemendiSeis(3.50, 'liion') === 'osaline');
toene('seis: LiPo 3,01 liiga tühi', F.elemendiSeis(3.01, 'lipo') === 'liigatyhi');
ligi('whoopi vool: 576 mAh 4 min', F.lennuVool(576, 240), 8.64, 1e-9);
ligi('lennuaeg valemiga: 720 mAh, 8,64 A', F.lennuaeg(720, F.lennuVool(576, 240)), 0.72 * 0.8 / 8.64 * 60, 1e-9);
toene('aeg 0 → vool teadmata', F.lennuVool(500, 0) === null);

// Leht 7: aku valik (mudelakud kooli akude järgi, kooli droon 557 g)
function vAku(id) { return F.VALIKU_AKUD.filter(function (a) { return a.id === id; })[0]; }
ligi('valik: kooli CNHL 239 g', vAku('lipo1400').mass, 239);
ligi('valik: kooli PILOTIX 901 g', vAku('liion2p').mass, 901);
ligi('valik: LiPo 2200 mass', vAku('lipo2200').mass, Math.round(2200 * 239 / 1400));
var vC = F.akuValik(557, vAku('lipo1400')), vP = F.akuValik(557, vAku('liion2p'));
ligi('valik CNHL = leht 5 hõljumisaeg', vC.aeg, F.lennuaeg(1400, F.holjumine(796).I_kokku), 1e-9);
ligi('valik PILOTIX hõljumisaeg ≈ 31,5', vP.aeg, 31.5, 0.05);
ligi('valik PILOTIX suurim vool 80 A', vP.imax, 80, 1e-9);
ligi('valik täisgaasi vool 4 × 46,76', vP.itais, 4 * 46.76, 1e-9);
var lipoAjad = F.VALIKU_AKUD.filter(function (a) { return a.seeria === 'lipo'; }).map(function (a) { return F.akuValik(557, a).aeg; });
toene('valik: LiPo aeg kasvab mahutavusega', lipoAjad.every(function (t, i) { return i === 0 || t > lipoAjad[i - 1]; }));
toene('valik: LiPo 8000 annab < 2 min rohkem kui 6000', lipoAjad[11] - lipoAjad[10] < 2);
var ionAjad = [1, 2, 3, 4, 5, 6].map(function (P) { return F.akuValik(557, vAku('liion' + P + 'p')).aeg; });
toene('valik: Li-ion tipp 4P juures, siis lüheneb', ionAjad[3] > ionAjad[2] && ionAjad[4] < ionAjad[3] && ionAjad[5] < ionAjad[4]);

console.log('\n' + (kokku - vigu) + ' / ' + kokku + ' kontrolli korras');
process.exit(vigu ? 1 : 0);
