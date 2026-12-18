/* Droonilabor – leht 4: kaalumine (osade massid, võrdlus tootja andmetega, kogumass). */
DL.moodul('mass', (function () {
  'use strict';
  var el = DL.el, nr = DL.nr;
  var o;   // DL.olek.mass = { read: [{ nimi, tk, tootja, kaalutud, liik }] }

  /* Tootja massid (kontrollitud 10.12.2026, allikad juhendis „5. Droonilabor - juhend ja valemid“, leht 4):
     raam PT7 V3 280 g (andmeleht), mootor Pilotix 2808 1100KV MR30 pistikuga 60 g (SKU 5194 andmeleht),
     stack Pilotix F405 V3 + AM32 60A 29,9 g (SKU 5072), kaamera Caddx H1 7,4 g (hobbydrone.cz),
     PILOTIX 6S2P 8000 mAh 901 g (hobbydrone.cz), CNHL 6S 1400 mAh 239 ± 5 g (chinahobbyline.com).
     Propeller (HQProp 7×3,5×3: 8,8 või 7,76 g, variant teadmata), videosaatja (14,5 või ~9 g) ja vastuvõtja jäävad tühjaks. */
  function algne() {
    return [
      { nimi: 'Raam PT7 V3', tk: 1, tootja: 280, kaalutud: '', liik: 'osa' },
      { nimi: 'Mootor 2808', tk: 4, tootja: 60, kaalutud: '', liik: 'osa' },
      { nimi: 'Propeller 7×3,5×3', tk: 4, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Lennukontroller ja kiirusregulaator (ESC)', tk: 1, tootja: '29,9', kaalutud: '', liik: 'osa' },
      { nimi: 'Kaamera', tk: 1, tootja: '7,4', kaalutud: '', liik: 'osa' },
      { nimi: 'Videosaatja ja antenn', tk: 1, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Vastuvõtja ja antenn', tk: 1, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Akurihm, juhtmed ja muu', tk: 1, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Aku A: PILOTIX 6S2P 8000 mAh Li-ion', tk: 1, tootja: 901, kaalutud: '', liik: 'aku', aku: 'pilotix8000' },
      { nimi: 'Aku B: CNHL 6S 1400 mAh LiPo', tk: 1, tootja: 239, kaalutud: '', liik: 'aku', aku: 'cnhl1400' }
    ];
  }

  /* Vanem salvestatud tabel: täida tühjad tootja lahtrid uute vaikeväärtustega (sama nimi või sama aku). */
  function taidaTootja() {
    var vaike = algne();
    o.read.forEach(function (r) {
      if (String(r.tootja === null || r.tootja === undefined ? '' : r.tootja).trim() !== '') return;
      for (var i = 0; i < vaike.length; i++) {
        var v = vaike[i];
        if ((r.liik === 'aku' && v.aku === r.aku) || (r.liik !== 'aku' && v.nimi === r.nimi)) { r.tootja = v.tootja; return; }
      }
    });
  }

  /* ---------- Whoop (HGLRC Petrel 85): kokku pandud whoop, aku, koorem ja varuosad ---------- */
  var w;   // DL.olek.whoopkaal = { k: { whoop, aku, koorem, raam, mootor, prop } } (kaalutud grammid tekstina)
  var W_READ = [
    { id: 'whoop', nimi: 'Whoop ilma akuta (kokku pandud)', tootja: 48 },
    { id: 'aku', nimi: 'Aku HGLRC 2S 720 mAh', tootja: 35 },   // ~35 g edasimüüja fpv24 (HGLRC 5,47 Wh, A30 pistikuga versioon); HGLRC ise teksti ei avalda
    { id: 'koorem', nimi: 'Koorem: lennu 2 ese', tootja: null, tyhi: '–' },
    { id: 'raam', nimi: 'Varuosa: raam Petrel 85', tootja: 12.3 },
    { id: 'mootor', nimi: 'Varuosa: mootor 1202.5 (üks)', tootja: 4.47 },
    { id: 'prop', nimi: 'Varuosa: propeller 2" (üks)', tootja: 0.5 }
  ];
  var wKontrollid = [];

  function kohti(x) { var t = String(x).split('.')[1]; return t ? t.length : 0; }
  function wArv(id) { return arv(w.k[id]); }
  function wLennumass() { var a = wArv('whoop'), b = wArv('aku'); return a === null || b === null ? null : a + b; }
  function wErinevus(r) {
    var k = wArv(r.id), t = r.tootja;
    if (k === null || t === null || !t) return '';
    var e = (k - t) / t * 100;
    return (e > 0 ? '+' : (e < 0 ? '−' : '')) + nr(Math.abs(e), 1) + '%';
  }
  function wJoonista() {
    el('wk-tabel').querySelector('tbody').innerHTML = W_READ.map(function (r) {
      return '<tr><td class="vasak">' + r.nimi + '</td>' +
        '<td>' + (r.tootja === null ? '<span class="markus">' + (r.tyhi || 'ei avalda') + '</span>' : nr(r.tootja, kohti(r.tootja))) + '</td>' +
        '<td><input type="text" inputmode="decimal" autocomplete="off" data-w="' + r.id + '" aria-label="' + r.nimi.replace(/"/g, '&quot;') + ', kaalutud grammi" value="' + vark(w.k[r.id]) + '" style="width:5.6em;text-align:right"></td>' +
        '<td data-we="' + r.id + '"></td></tr>';
    }).join('');
    wArvuta();
  }
  function wArvuta() {
    W_READ.forEach(function (r) { el('wk-tabel').querySelector('[data-we="' + r.id + '"]').textContent = wErinevus(r); });
  }
  function wYlesanded() {
    var host = el('wk-ylesanded');
    var puudub = 'Kaalu enne whoop ilma akuta ja aku.';
    wKontrollid = [
      DL.kontroll(host, { kysimus: 'Whoopi lennumass (whoop + aku)', yhik: 'g', koht: 1, abs: 0.06, rel: 0, kontekst: 'Whoop',
        oige: wLennumass, puudub: puudub, vihje: 'Liida kaalutud whoop ja kaalutud aku.',
        lahendus: function () { return ['lennumass = whoop ilma akuta + aku', DL.nrl(wArv('whoop'), 2) + ' g + ' + DL.nrl(wArv('aku'), 2) + ' g = <b>' + DL.nrl(wLennumass(), 2) + ' g</b>',
          'Miks: lendab whoop koos akuga, seega tõukejõud peab tõstma mõlemat.']; } }),
      DL.kontroll(host, { kysimus: 'Mitu protsenti lennumassist on aku?', yhik: '%', koht: 0, abs: 0.6, rel: 0, kontekst: 'Whoop',
        oige: function () { var m = wLennumass(), a = wArv('aku'); return m && a !== null ? a / m * 100 : null; },
        puudub: puudub, vihje: 'aku ÷ lennumass × 100',
        lahendus: function () { var m = wLennumass(), a = wArv('aku'); return ['% = aku ÷ lennumass × 100', DL.nrl(a, 2) + ' ÷ ' + DL.nrl(m, 2) + ' × 100 = <b>' + nr(a / m * 100, 0) + ' %</b>',
          'Miks: aku on drooni üks raskemaid osi. Mida suurem osa massist on aku, seda rohkem energiat grammi kohta, aga seda raskem on droon.']; } }),
      DL.kontroll(host, { kysimus: 'Mitu protsenti raskem on whoop koormaga?', yhik: '%', koht: 0, abs: 0.6, rel: 0, kontekst: 'Whoop',
        oige: function () { var m = wLennumass(), k = wArv('koorem'); return m && k !== null ? k / m * 100 : null; },
        puudub: 'Kaalu enne whoop, aku ja koorem.', vihje: 'koorem ÷ lennumass × 100',
        lahendus: function () { var m = wLennumass(), k = wArv('koorem'); return ['% = koorem ÷ lennumass (ilma koormata) × 100', DL.nrl(k, 2) + ' ÷ ' + DL.nrl(m, 2) + ' × 100 = <b>' + nr(k / m * 100, 0) + ' %</b>',
          'Miks: võrdlus käib lennuga 1 (ilma koormata). Selle protsendi järgi saab võrrelda, kas lennuaeg lühenes rohkem või vähem, kui mass kasvas.']; } })
    ];
  }

  function arv(v) { var x = DL.loe(v); return isNaN(x) || x < 0 ? null : x; }
  function yhe(r) { var k = arv(r.kaalutud); return k !== null ? k : arv(r.tootja); }   // kaalutud mass on eelistatud
  function reaKokku(r) { var m = yhe(r); return m === null ? null : m * (arv(r.tk) || 0); }

  /* Kogumassid teistele lehtedele. */
  function kokku() {
    var kere = 0, puudu = 0, akud = {}, kaalutud = 0;
    o.read.forEach(function (r) {
      var m = reaKokku(r);
      if (arv(r.kaalutud) !== null) kaalutud++;
      if (r.liik === 'aku') { akud[r.aku] = m; return; }
      if (m === null) puudu++; else kere += m;
    });
    return { kere: kere, puudu: puudu, akud: akud, kaalutud: kaalutud };
  }

  function erinevus(r) {
    var k = arv(r.kaalutud), t = arv(r.tootja);
    if (k === null || t === null || t === 0) return '';
    var e = (k - t) / t * 100;
    return (e > 0 ? '+' : (e < 0 ? '−' : '')) + nr(Math.abs(e), 1) + '%';
  }

  function vark(v) { return String(v === null || v === undefined ? '' : v).replace(/"/g, '&quot;'); }

  function joonista() {
    var keha = el('mass-tabel').querySelector('tbody');
    keha.innerHTML = o.read.map(function (r, i) {
      var nimi = r.liik === 'aku'
        ? '<td class="vasak">' + r.nimi + '</td>'
        : '<td class="vasak"><input type="text" data-v="nimi" aria-label="Osa nimi" value="' + vark(r.nimi) + '"></td>';
      var tk = r.liik === 'aku' ? '<td>1</td>' : '<td><input type="number" data-v="tk" min="1" max="20" step="1" aria-label="Tükke" value="' + vark(r.tk) + '"></td>';
      return '<tr data-i="' + i + '">' + nimi + tk +
        '<td><input type="text" inputmode="decimal" data-v="tootja" aria-label="Tootja andmed, grammi" value="' + vark(r.tootja) + '" style="width:5.6em;text-align:right"></td>' +
        '<td><input type="text" inputmode="decimal" data-v="kaalutud" aria-label="Kaalutud mass, grammi" value="' + vark(r.kaalutud) + '" style="width:5.6em;text-align:right"></td>' +
        '<td data-o="kokku"></td><td data-o="erinevus"></td>' +
        '<td>' + (r.liik === 'aku' ? '' : '<button class="nupp vaike" type="button" data-kustuta="' + i + '" aria-label="Kustuta rida">×</button>') + '</td></tr>';
    }).join('');
    arvuta();
  }

  /* Uuendab ainult arvutatud lahtreid, et kirjutamise ajal fookus ei kaoks. */
  function arvuta() {
    var read = el('mass-tabel').querySelectorAll('tbody tr');
    o.read.forEach(function (r, i) {
      var m = reaKokku(r);
      var lahter = read[i].querySelector('[data-o="kokku"]');
      lahter.textContent = m === null ? '–' : nr(m, 1);
      lahter.title = m !== null && arv(r.kaalutud) === null ? 'Kaalumata: kasutatud on tootja andmeid' : '';
      lahter.style.color = m !== null && arv(r.kaalutud) === null ? '#5f6672' : '';
      read[i].querySelector('[data-o="erinevus"]').textContent = erinevus(r);
    });
    var k = kokku();
    function akuga(id) { return k.akud[id] === null || k.akud[id] === undefined ? '–' : nr(k.kere + k.akud[id], 1); }
    el('mass-tabel').querySelector('tfoot').innerHTML =
      '<tr><td class="vasak" colspan="4">Droon ilma akuta</td><td>' + nr(k.kere, 1) + '</td><td colspan="2"></td></tr>' +
      '<tr><td class="vasak" colspan="4">Lennumass akuga A</td><td>' + akuga('pilotix8000') + '</td><td colspan="2"></td></tr>' +
      '<tr><td class="vasak" colspan="4">Lennumass akuga B</td><td>' + akuga('cnhl1400') + '</td><td colspan="2"></td></tr>';
    var t = el('mass-kokkuvote');
    var kaalumata = o.read.filter(function (r) { return arv(r.kaalutud) === null; }).length;
    if (k.puudu > 0) {
      t.className = 'teade hoiatus';
      t.textContent = k.puudu + ' osal ei ole massi (ei kaalutud ega tootja oma). Need ei ole kogumassi sees.';
    } else if (kaalumata > 0) {
      t.className = 'teade';
      t.textContent = 'Kaalumata on veel ' + kaalumata + ' rida. Hallid summad kasutavad tootja andmeid.';
    } else {
      t.className = 'teade hea';
      t.textContent = 'Kõik osad on kaalutud.';
    }
  }

  function alusta() {
    o = DL.olek.mass || (DL.olek.mass = { read: algne() });
    if (!Array.isArray(o.read) || !o.read.length) o.read = algne();
    taidaTootja();
    w = DL.olek.whoopkaal || (DL.olek.whoopkaal = { k: {} });
    if (!w.k || typeof w.k !== 'object') w.k = {};
    wJoonista();
    wYlesanded();
    wKontrollid.forEach(function (k) { k.nulli(); });   // taastab logist varem õigeks loetud vastused
    var wt = el('wk-tabel');
    wt.addEventListener('input', function (e) {
      var id = e.target.getAttribute('data-w');
      if (!id) return;
      w.k[id] = e.target.value.slice(0, 12);
      wArvuta(); DL.salvesta();
    });
    wt.addEventListener('change', function (e) {
      if (e.target.getAttribute('data-w')) wKontrollid.forEach(function (k) { k.nulli(); });
    });
    var tabel = el('mass-tabel');
    tabel.addEventListener('input', function (e) {
      var s = e.target, v = s.getAttribute('data-v');
      if (!v) return;
      o.read[Number(s.closest('tr').getAttribute('data-i'))][v] = s.value;
      arvuta(); DL.salvesta();
    });
    tabel.addEventListener('click', function (e) {
      var n = e.target.closest('[data-kustuta]');
      if (!n) return;
      o.read.splice(Number(n.getAttribute('data-kustuta')), 1);
      DL.salvesta(); joonista();
    });
    el('mass-lisa').addEventListener('click', function () {
      var koht = o.read.length;
      for (var i = 0; i < o.read.length; i++) { if (o.read[i].liik === 'aku') { koht = i; break; } }
      o.read.splice(koht, 0, { nimi: '', tk: 1, tootja: '', kaalutud: '', liik: 'osa' });
      DL.salvesta(); joonista();
      var uus = el('mass-tabel').querySelectorAll('tbody tr')[koht].querySelector('input');
      if (uus) uus.focus();
    });
    el('mass-algne').addEventListener('click', function () {
      if (kokku().kaalutud && !window.confirm('Taastan algse tabeli ja kustutan kaalutud massid?')) return;
      o.read = algne(); DL.salvesta(); joonista();
    });
    joonista();
  }

  return {
    alusta: alusta,
    kokku: function () { return kokku(); },
    aruanneWhoop: function () {
      return W_READ.map(function (r) { return { nimi: r.nimi, tootja: r.tootja, kaalutud: w.k[r.id] || '', erinevus: wErinevus(r) }; });
    },
    aruanne: function () {
      return {
        read: o.read.map(function (r) {
          return { nimi: r.nimi, tk: r.liik === 'aku' ? 1 : r.tk, tootja: r.tootja, kaalutud: r.kaalutud, kokku: reaKokku(r), erinevus: erinevus(r), aku: r.liik === 'aku' ? r.aku : null };
        }),
        kokku: kokku()
      };
    }
  };
})());
