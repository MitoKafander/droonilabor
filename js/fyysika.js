/* Droonilabor – andmed ja arvutused.
 * Puhas loogika ilma lehe elementideta: töötab brauseris (window.Fyysika)
 * ja Node'is (require), et arvutusi saaks eraldi kontrollida (test/fyysika.test.js).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Fyysika = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var G = 9.81; // m/s², raskuskiirendus

  /* Tootja tõmbekatse tabel: Pilotix 2807 1300KV, propeller 7035 (kolm laba), toide 6S.
   * Allikas: tootja tabel (Drooniakadeemia allikate kaustas „Pilotix 2807 1300KV - tõmbekatse tabel“).
   * Arve ei ole muudetud. Alla 20% gaasi tootja ei mõõtnud. */
  var TABEL = {
    gaas: [20, 30, 40, 50, 60, 70, 80, 90, 100],            // %
    U:    [24.91, 24.91, 24.90, 24.86, 24.82, 24.79, 24.76, 24.71, 24.66], // V
    I:    [1.16, 3.09, 5.75, 9.47, 14.46, 20.89, 29.23, 37.97, 46.76],     // A
    F:    [158, 369, 609, 878, 1176, 1497, 1822, 2091, 2279],              // g
    P:    [28.9, 77.0, 143.2, 235.4, 358.9, 517.9, 723.7, 938.2, 1153.1],  // W
    rpm:  [6271, 9208, 11592, 13766, 15907, 17873, 19657, 21024, 22048]    // p/min
  };

  function piira(x, a, b) { return Math.min(b, Math.max(a, x)); }

  /* Lineaarne interpoleerimine tabeli ridade vahel. */
  function interp(xs, ys, x) {
    if (x <= xs[0]) return ys[0];
    var n = xs.length;
    if (x >= xs[n - 1]) return ys[n - 1];
    for (var i = 1; i < n; i++) {
      if (x <= xs[i]) {
        var t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
        return ys[i - 1] + t * (ys[i] - ys[i - 1]);
      }
    }
    return ys[n - 1];
  }

  /* Väike juhuarvude generaator, mis annab sama seemnega alati sama jada. */
  function mulberry32(seeme) {
    var a = seeme >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Iga stendi mootor ja aku erinevad veidi tootja andmetest, nagu päris elus.
   * Stend 0 = täpselt tootja tabel. */
  function stendiTegurid(nr) {
    nr = Math.round(Number(nr) || 0);
    if (nr <= 0) return { nr: 0, kF: 1, kI: 1, kR: 1 };
    var r = mulberry32(nr * 7919 + 13);
    r(); // esimene arv jäetakse vahele
    var kF = 1 + (r() * 2 - 1) * 0.06;   // tõukejõud ±6%
    var kI = 1 + (r() * 2 - 1) * 0.05;   // vool ±5%
    var kR = 1 + (r() * 2 - 1) * 0.30;   // aku sisetakistus ±30%
    return { nr: nr, kF: kF, kI: kI, kR: kR };
  }

  /* Ühe mootori näidud antud gaasi (0–100%) juures. */
  function mootor(gaas, teg) {
    teg = teg || { kF: 1, kI: 1 };
    gaas = piira(Number(gaas) || 0, 0, 100);
    var F, I, U, rpm;
    if (gaas >= 20) {
      F = interp(TABEL.gaas, TABEL.F, gaas);
      I = interp(TABEL.gaas, TABEL.I, gaas);
      U = interp(TABEL.gaas, TABEL.U, gaas);
      rpm = interp(TABEL.gaas, TABEL.rpm, gaas);
    } else {
      // Hinnang: pöörded kasvavad gaasiga võrdeliselt, tõukejõud ja vool pöörete ruuduga.
      var s = gaas / 20;
      F = TABEL.F[0] * s * s;
      I = TABEL.I[0] * s * s;
      rpm = TABEL.rpm[0] * s;
      U = 24.95 + (TABEL.U[0] - 24.95) * s;
    }
    return {
      gaas: gaas,
      F: F * teg.kF,
      I: I * teg.kI,
      U: U,
      rpm: rpm * Math.sqrt(teg.kF),
      hinnang: gaas < 20
    };
  }

  /* Millise gaasiga annab üks mootor tõukejõu F (g)? null, kui mootor nii palju ei suuda. */
  function gaasToukejoule(F, teg) {
    if (F <= 0) return 0;
    if (F > mootor(100, teg).F) return null;
    var a = 0, b = 100;
    for (var i = 0; i < 50; i++) {
      var k = (a + b) / 2;
      if (mootor(k, teg).F < F) a = k; else b = k;
    }
    return (a + b) / 2;
  }

  /* Nelja mootoriga drooni hõljumine: iga mootor kannab veerandi massist. */
  function holjumine(mass_g, teg) {
    var g = gaasToukejoule(mass_g / 4, teg);
    if (g === null) return null;
    var m = mootor(g, teg);
    return { gaas: g, I_mootor: m.I, I_kokku: 4 * m.I, U: m.U, F_mootor: m.F };
  }

  function maxToukejoud(teg) { return 4 * mootor(100, teg).F; }          // g
  function toukejouKaaluSuhe(mass_g, teg) { return maxToukejoud(teg) / mass_g; }
  function raskusjoud(mass_g) { return mass_g / 1000 * G; }              // N

  /* Lennuaeg minutites: aku mahutavusest kasutatakse osa (vaikimisi 80%). */
  function lennuaeg(Q_mAh, I_A, osa) {
    if (osa === undefined) osa = 0.8;
    if (!(I_A > 0)) return Infinity;
    return Q_mAh / 1000 * osa / I_A * 60;
  }

  /* Akude keemia: ühe elemendi pinged (V) ja sisetakistuse mudeli tegur (mΩ·Ah).
   * maandu = umbes sellest pingest alates on aeg maanduda, min = alla selle saab aku kahjustada. */
  var KEEMIA = {
    lipo:  { nimi: 'LiPo',   nim: 3.7, tais: 4.20, hoiu: 3.85, maandu: 3.5, min: 3.0, kR: 8 },
    lihv:  { nimi: 'LiHV',   nim: 3.8, tais: 4.35, hoiu: 3.85, maandu: 3.5, min: 3.0, kR: 8 },
    liion: { nimi: 'Li-ion', nim: 3.7, tais: 4.20, hoiu: 3.70, maandu: 3.0, min: 2.5, kR: 80 }
  };

  /* Aku: S elementi jadamisi, P rööbiti, ühe elemendi mahutavus mAh, C-arv. */
  function pakk(S, P, mAh_el, C, keemia) {
    var k = KEEMIA[keemia] || KEEMIA.lipo;
    var Q = P * mAh_el;                    // mAh
    var U = S * k.nim;                     // V
    return {
      S: S, P: P, keemia: keemia, C: C,
      U_nim: U, U_tais: S * k.tais, U_hoiu: S * k.hoiu,
      Q_mAh: Q,
      E_Wh: U * Q / 1000,
      I_max: C ? C * Q / 1000 : null,       // A
      R_mudel: S * k.kR / (Q / 1000) / 1000 // Ω, hinnanguline sisetakistus
    };
  }

  /* Kooli akud (andmed inventuurist ja akude siltidelt). C = null → loe sildilt. */
  var KOOLI_AKUD = [
    { id: 'pilotix8000', nimi: 'PILOTIX 6S2P 8000 mAh Li-ion', S: 6, P: 2, mAh_el: 4000, C: 10, keemia: 'liion', silt_Wh: 177.6 },
    { id: 'cnhl1400',    nimi: 'CNHL Ultra Black 6S 1400 mAh LiPo', S: 6, P: 1, mAh_el: 1400, C: 150, keemia: 'lipo', silt_Wh: 31.08 },
    { id: 'hglrc720',    nimi: 'HGLRC 2S 720 mAh LiHV', S: 2, P: 1, mAh_el: 720, C: null, keemia: 'lihv', silt_Wh: 5.47 },
    { id: 'hglrc550',    nimi: 'HGLRC 2S 550 mAh LiPo', S: 2, P: 1, mAh_el: 550, C: null, keemia: 'lipo', silt_Wh: 4.07 }
  ];

  /* Klemmipinge koormuse all: U = U0 − I·R (Ohmi seadus aku sisetakistusel). */
  function klemmipinge(U0, I, R) { return U0 - I * R; }

  /* Raskuskese: osad = [{m: g, x: mm}], x mõõdetakse raami keskelt, ette on +. */
  function raskuskese(osad) {
    var sm = 0, smx = 0;
    for (var i = 0; i < osad.length; i++) { sm += osad[i].m; smx += osad[i].m * osad[i].x; }
    return sm > 0 ? { m: sm, x: smx / sm } : { m: 0, x: 0 };
  }

  /* Kui palju peab eesmine ja tagumine mootoripaar tõstma (g), et droon hõljuks otse.
   * a = mootorite kaugus raami keskelt ette ja taha (mm). */
  function paarid(mass_g, x_cg, a) {
    var ees = mass_g * (0.5 + x_cg / (2 * a));
    return { ees: ees, taga: mass_g - ees };
  }

  /* Päris aku: elementide pinged laadija ekraanilt (V). null, kui mõni pinge puudub. */
  function elemendid(pinged) {
    if (!pinged || !pinged.length) return null;
    var kokku = 0, min = Infinity, max = -Infinity;
    for (var i = 0; i < pinged.length; i++) {
      var u = Number(pinged[i]);
      if (!isFinite(u) || !(u > 0)) return null;
      kokku += u;
      if (u < min) min = u;
      if (u > max) max = u;
    }
    return { n: pinged.length, kokku: kokku, keskmine: kokku / pinged.length, min: min, max: max, vahe_mV: (max - min) * 1000 };
  }

  /* Ühe elemendi pinge → aku seis (sama loogika mis lehe 1 liuguril, lisaks „üle täis“, kui pinge on suurem kui täis element). */
  function elemendiSeis(u, keemia) {
    var k = KEEMIA[keemia] || KEEMIA.lipo;
    if (u > k.tais + 0.03) return 'yle';
    if (u >= k.tais - 0.02) return 'tais';
    if (u <= k.min + 0.02) return 'liigatyhi';
    if (u <= k.maandu) return 'tyhi';
    if (Math.abs(u - k.hoiu) <= 0.04) return 'hoiu';
    return 'osaline';
  }

  /* Keskmine vool lennul (A): akusse tagasi laetud mAh ja lennuaeg sekundites. */
  function lennuVool(mAh, sekundid) {
    if (!(sekundid > 0) || !(mAh >= 0)) return null;
    return mAh / 1000 / (sekundid / 3600);
  }

  /* Leht 7 (aku valik): mudelakud kooli akude järgi. Kõik 6S, sest mootoritabel on 6S kohta.
   * LiPo = sama tüüp nagu kooli CNHL (239 g / 1400 mAh, 150C), Li-ion = nagu kooli PILOTIX
   * (4000 mAh elemendid, 901 g / 8000 mAh, 10C). Mass on võrdeline mahutavusega: see on mudel, mitte poe andmed. */
  var LIPO_G_MAH = 239 / 1400, LIION_G_MAH = 901 / 8000;
  var VALIKU_AKUD = (function () {
    var a = [];
    [650, 850, 1100, 1300, 1400, 1800, 2200, 3000, 4000, 5000, 6000, 8000].forEach(function (q) {
      var kool = q === 1400;
      a.push({ id: 'lipo' + q, nimi: 'LiPo 6S ' + q + ' mAh' + (kool ? ' (kooli CNHL)' : ''), seeria: 'lipo',
        mAh: q, mass: kool ? 239 : Math.round(q * LIPO_G_MAH), C: 150 });
    });
    for (var P = 1; P <= 6; P++) {
      a.push({ id: 'liion' + P + 'p', nimi: 'Li-ion 6S' + P + 'P ' + (P * 4000) + ' mAh' + (P === 2 ? ' (kooli PILOTIX)' : ''), seeria: 'liion',
        mAh: P * 4000, mass: P === 2 ? 901 : Math.round(P * 4000 * LIION_G_MAH), C: 10 });
    }
    return a;
  })();

  /* Ühe aku valiku arvud: lennumass, suhe, hõljumine, hõljumisaeg (80%), aku suurim vool, mootorite vool täisgaasil. */
  function akuValik(kere_g, aku, teg) {
    var m = kere_g + aku.mass, h = holjumine(m, teg);
    return {
      m: m, tw: toukejouKaaluSuhe(m, teg), h: h,
      aeg: h ? lennuaeg(aku.mAh, h.I_kokku) : null,
      imax: aku.C * aku.mAh / 1000,
      itais: 4 * mootor(100, teg).I
    };
  }

  return {
    G: G, TABEL: TABEL, KEEMIA: KEEMIA, KOOLI_AKUD: KOOLI_AKUD, VALIKU_AKUD: VALIKU_AKUD, akuValik: akuValik,
    piira: piira, interp: interp, mulberry32: mulberry32,
    stendiTegurid: stendiTegurid, mootor: mootor, gaasToukejoule: gaasToukejoule,
    holjumine: holjumine, maxToukejoud: maxToukejoud, toukejouKaaluSuhe: toukejouKaaluSuhe,
    raskusjoud: raskusjoud, lennuaeg: lennuaeg, pakk: pakk, klemmipinge: klemmipinge,
    raskuskese: raskuskese, paarid: paarid,
    elemendid: elemendid, elemendiSeis: elemendiSeis, lennuVool: lennuVool
  };
});
