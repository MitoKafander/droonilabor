/* Droonilabor – leht 5: hõljumine (tõukejõud ja raskusjõud, vool, lennuaeg). */
DL.moodul('lend', (function () {
  'use strict';
  var F = Fyysika, el = DL.el, nr = DL.nr;
  var o;                 // DL.olek.lend
  var K = {};
  var s = uusSeis();     // lennu seis
  var kaader = null, eelmine = 0, viimaneNait = 0;
  var PXM = 40, MAA = 440, LAGI = 10, X0 = 250;   // joonise mõõtkava: 40 px meetri kohta

  var AKUD = ['pilotix8000', 'cnhl1400'];
  var NAIDIS = { kere: 800, pilotix8000: 900, cnhl1400: 250 };   // näidismassid, kuni päris massid on kaalutud

  function uusSeis() { return { h: 0, v: 0, gaas: 0, tegelik: 0, t: 0, q: 0, tsoonis: 0, valmis: false, tyhi: false, teade: '', teadeAeg: 0 }; }
  function vaikimisi() {
    return { kere: NAIDIS.kere, akuId: 'pilotix8000', akumass: { pilotix8000: NAIDIS.pilotix8000, cnhl1400: NAIDIS.cnhl1400 }, koorem: 0, naidisKere: true, naidisAku: { pilotix8000: true, cnhl1400: true } };
  }
  function akuAndmed() {
    var a = null;
    F.KOOLI_AKUD.forEach(function (x) { if (x.id === o.akuId) a = x; });
    return a;
  }
  function pakk() { var a = akuAndmed(); return F.pakk(a.S, a.P, a.mAh_el, a.C, a.keemia); }
  function mass() { return o.kere + o.akumass[o.akuId] + o.koorem; }   // g

  /* ---------- joonis ---------- */
  function joonistaSaal() {
    function Y(m) { return MAA - m * PXM; }
    var h = '';
    h += '<rect x="56" y="' + Y(LAGI) + '" width="388" height="' + (LAGI * PXM) + '" fill="#f7f9fc" stroke="#dfe3e8"/>';
    h += '<rect x="56" y="' + Y(6) + '" width="388" height="' + (2 * PXM) + '" fill="#2e9e4f" opacity="0.16"/>';
    h += '<text x="438" y="' + (Y(6) + 16) + '" text-anchor="end" font-size="12" fill="#0d7a2b" font-weight="700">hõljumisala 4–6 m</text>';
    for (var m = 0; m <= LAGI; m += 2) {
      h += '<line x1="50" x2="56" y1="' + Y(m) + '" y2="' + Y(m) + '" stroke="#8d96a3"/>';
      h += '<text x="44" y="' + (Y(m) + 4) + '" text-anchor="end" font-size="12" fill="#5f6672">' + m + ' m</text>';
    }
    h += '<line x1="56" x2="444" y1="' + Y(LAGI) + '" y2="' + Y(LAGI) + '" stroke="#191919" stroke-width="3"/>';
    h += '<text x="62" y="' + (Y(LAGI) - 6) + '" font-size="12" fill="#5f6672">lagi</text>';
    h += '<rect x="56" y="' + MAA + '" width="388" height="10" fill="#8d96a3"/>';
    // droon: jõunooled ja kere
    h += '<g id="lj-droon">';
    h += '<g id="lj-touge"><line id="lj-touge-j" x1="0" y1="-14" x2="0" y2="-14" stroke="#257de0" stroke-width="5" stroke-linecap="round"/><path id="lj-touge-n" d="M-9,0 L0,-14 L9,0 Z" fill="#257de0"/><text id="lj-touge-t" x="14" y="0" font-size="12" fill="#191919">tõukejõud</text></g>';
    h += '<g id="lj-raskus"><line id="lj-raskus-j" x1="0" y1="12" x2="0" y2="12" stroke="#191919" stroke-width="5" stroke-linecap="round"/><path id="lj-raskus-n" d="M-9,0 L0,14 L9,0 Z" fill="#191919"/><text id="lj-raskus-t" x="14" y="0" font-size="12" fill="#191919">raskusjõud</text></g>';
    h += '<line x1="-58" y1="0" x2="58" y2="0" stroke="#3b4250" stroke-width="5" stroke-linecap="round"/>';
    h += '<rect x="-56" y="-9" width="12" height="9" fill="#5f6672"/><rect x="44" y="-9" width="12" height="9" fill="#5f6672"/>';
    h += '<ellipse class="lj-prop" cx="-50" cy="-11" rx="34" ry="3.5" fill="#3b4250"/><ellipse class="lj-prop" cx="50" cy="-11" rx="34" ry="3.5" fill="#3b4250"/>';
    h += '<rect x="-24" y="-8" width="48" height="16" rx="5" fill="#191919"/>';
    h += '<rect id="lj-koorem" x="-12" y="8" width="24" height="12" rx="2" fill="#a35a00" opacity="0"/>';
    h += '</g>';
    el('lend-joonis').innerHTML = h;
  }

  function nool(eesliide, pikkus, suund) {
    // suund −1 = üles, +1 = alla; algus drooni kere servast
    var algus = suund * 14, ots = algus + suund * pikkus;
    var j = el('lj-' + eesliide + '-j'), n = el('lj-' + eesliide + '-n'), t = el('lj-' + eesliide + '-t');
    j.setAttribute('y1', algus); j.setAttribute('y2', ots);
    n.setAttribute('transform', 'translate(0,' + ots + ')');
    t.setAttribute('y', ots + suund * 4 + 4);
    el('lj-' + eesliide).setAttribute('opacity', pikkus < 1 ? 0 : 1);
  }

  function joonistaDroon() {
    var m = mass();
    var Fk = 4 * F.mootor(s.tegelik, DL.teg()).F;
    el('lj-droon').setAttribute('transform', 'translate(' + X0 + ',' + (MAA - 10 - s.h * PXM).toFixed(1) + ')');
    var skaala = 50 / m;                                   // raskusjõu nool on alati 50 px
    nool('raskus', 50, 1);
    nool('touge', Math.min(190, Fk * skaala), -1);
    var hagu = Math.min(1, s.tegelik / 25);
    Array.prototype.forEach.call(document.querySelectorAll('.lj-prop'), function (p) { p.setAttribute('opacity', (1 - 0.7 * hagu).toFixed(2)); });
    el('lj-koorem').setAttribute('opacity', o.koorem > 0 ? 1 : 0);
  }

  /* ---------- näidud ja teated ---------- */
  function naita() {
    var t = DL.teg(), m = F.mootor(s.tegelik, t), p = pakk();
    var Fk = 4 * m.F, I = 4 * m.I;
    el('ld-gaas').textContent = nr(s.gaas, 1);
    el('ld-h').textContent = nr(s.h, 1);
    el('ld-f').textContent = nr(Fk, 0);
    el('ld-i').textContent = nr(I, 1);
    var sek = Math.floor(s.t);
    el('ld-t').textContent = Math.floor(sek / 60) + ':' + (sek % 60 < 10 ? '0' : '') + (sek % 60);
    el('ld-q').textContent = nr(s.q, 0);
    el('ld-i-kast').classList.toggle('ohus', p.I_max !== null && I > p.I_max);
    el('ld-q-kast').classList.toggle('hoiatab', s.q >= 0.8 * p.Q_mAh && !s.tyhi);
    el('ld-q-kast').classList.toggle('ohus', s.tyhi);

    var teated = [];
    if (F.maxToukejoud(t) <= mass()) teated.push('Droon on liiga raske: mootorid ei jõua seda täisgaasiga tõsta.');
    if (p.I_max !== null && I > p.I_max) teated.push('Vool on suurem, kui aku lubab (' + nr(p.I_max, 0) + ' A).');
    if (s.tyhi) teated.push('Aku on tühi. Vajuta „Algseis“.');
    else if (s.q >= 0.8 * p.Q_mAh) teated.push('Akust on kasutatud 80%: aeg maanduda.');
    if (s.teade && performance.now() - s.teadeAeg < 4000) teated.push(s.teade);
    var kast = el('lend-teade');
    kast.classList.toggle('peida', teated.length === 0);
    kast.textContent = teated.join(' ');

    var mark = el('lend-ylesanne');
    if (s.valmis) { mark.className = 'mark hea'; mark.textContent = '✓ Droon hõljub. Loe gaas ja vool näidikutelt.'; }
    else if (s.tsoonis > 0.2) { mark.className = 'mark hoiatus'; mark.textContent = 'Rohelises alas ja paigal: ' + nr(s.tsoonis, 1) + ' s / 5 s'; }
    else { mark.className = 'mark'; mark.textContent = 'Hoia drooni 5 s rohelises alas paigal'; }

    var kang = el('lend-kang');
    // nupp liigub kangi sees: 11 px varu kummaski otsas
    kang.querySelector('.tais').style.height = 'calc(11px + ' + (s.gaas / 100) + ' * (100% - 22px))';
    kang.querySelector('.nupp-k').style.bottom = 'calc(' + (s.gaas / 100) + ' * (100% - 22px))';
    kang.setAttribute('aria-valuenow', Math.round(s.gaas));
  }

  /* ---------- füüsika ---------- */
  function fyysikaSamm(dt) {
    var t = DL.teg(), m = mass(), p = pakk();
    var siht = s.tyhi ? 0 : s.gaas;
    s.tegelik += (siht - s.tegelik) * (1 - Math.exp(-dt / 0.12));
    if (Math.abs(siht - s.tegelik) < 0.01) s.tegelik = siht;
    var mo = F.mootor(s.tegelik, t);
    var a = F.G * (4 * mo.F / m - 1) - 0.015 * s.v * Math.abs(s.v);
    if (s.h <= 0 && a < 0) { a = 0; s.v = 0; }
    s.v += a * dt;
    s.h += s.v * dt;
    if (s.h < 0) {
      if (s.v < -2.5) { s.teade = 'Kõva maandumine: ' + nr(-s.v, 1) + ' m/s. Päris droon oleks viga saanud.'; s.teadeAeg = performance.now(); }
      s.h = 0; s.v = 0;
    }
    if (s.h > LAGI - 0.3) {
      if (s.v > 1) { s.teade = 'Vastu lage! Võta gaasi vähemaks.'; s.teadeAeg = performance.now(); }
      s.h = LAGI - 0.3; s.v = Math.min(s.v, 0);
    }
    if (s.tegelik > 0.5) {
      s.t += dt;
      s.q += 4 * mo.I * dt / 3.6;                         // A·s → mAh
      if (s.q >= p.Q_mAh) { s.q = p.Q_mAh; s.tyhi = true; }
    }
    if (s.h >= 4 && s.h <= 6 && Math.abs(s.v) < 0.6) {
      s.tsoonis += dt;
      if (s.tsoonis >= 5) s.valmis = true;
    } else s.tsoonis = 0;
  }

  function samm(aeg) {
    kaader = requestAnimationFrame(samm);
    var dt = Math.min(0.05, (aeg - eelmine) / 1000 || 0);
    eelmine = aeg;
    var n = Math.max(1, Math.ceil(dt / (1 / 240)));
    for (var i = 0; i < n; i++) fyysikaSamm(dt / n);
    joonistaDroon();
    if (aeg - viimaneNait > 90) { viimaneNait = aeg; naita(); }
  }

  function seaGaas(v) { s.gaas = F.piira(Math.round(v * 10) / 10, 0, 100); }

  function algseis() { s = uusSeis(); joonistaDroon(); naita(); }

  /* ---------- vorm ---------- */
  function vormi() {
    el('lend-kere').value = o.kere;
    el('lend-aku').value = o.akuId;
    el('lend-akumass').value = o.akumass[o.akuId];
    el('lend-koorem').value = o.koorem;
    el('lend-kere-naidis').classList.toggle('peida', !o.naidisKere);
    el('lend-aku-naidis').classList.toggle('peida', !o.naidisAku[o.akuId]);
    var p = pakk();
    el('lend-massiinfo').textContent = 'Lennumass kokku ' + nr(mass(), 0) + ' g. Aku: ' + nr(p.Q_mAh, 0) + ' mAh, ' + akuAndmed().C + 'C.' +
      (o.naidisKere || o.naidisAku[o.akuId] ? ' Näidismassid asenda kaalutud massidega.' : '');
  }

  function droonMuutus() {
    vormi();
    Object.keys(K).forEach(function (n) { K[n].nulli(); });
    DL.salvesta();
    algseis();
  }

  function votaMassid() {
    var k = DL.mass.kokku(), info = [];
    if (k.kere > 0) { o.kere = Math.round(k.kere); o.naidisKere = false; info.push('kere ' + nr(o.kere, 0) + ' g'); }
    AKUD.forEach(function (id) {
      if (k.akud[id]) { o.akumass[id] = Math.round(k.akud[id]); o.naidisAku[id] = false; }
    });
    droonMuutus();
    var t = el('lend-massiinfo');
    if (!info.length) t.textContent = 'Kaalumistabel on veel tühi. ' + t.textContent;
    else if (k.puudu > 0) t.textContent += ' Kaalumistabelis on ' + k.puudu + ' osa massita: neid ei ole siin sees.';
  }

  /* ---------- käivitus ---------- */
  function alusta() {
    var d = vaikimisi();
    o = DL.olek.lend || (DL.olek.lend = d);
    Object.keys(d).forEach(function (k) { if (o[k] === undefined) o[k] = d[k]; });

    joonistaSaal();
    var valik = el('lend-aku');
    AKUD.forEach(function (id) { F.KOOLI_AKUD.forEach(function (a) { if (a.id === id) valik.add(new Option(a.nimi, a.id)); }); });

    function arvuvali(id, min, max, kuiMuutub) {
      el(id).addEventListener('change', function () {
        var v = DL.loe(el(id).value);
        if (!isNaN(v)) kuiMuutub(F.piira(Math.round(v), min, max));
        droonMuutus();
      });
    }
    arvuvali('lend-kere', 100, 6000, function (v) { o.kere = v; o.naidisKere = false; });
    arvuvali('lend-akumass', 10, 3000, function (v) { o.akumass[o.akuId] = v; o.naidisAku[o.akuId] = false; });
    arvuvali('lend-koorem', 0, 9000, function (v) { o.koorem = v; });
    valik.addEventListener('change', function () { o.akuId = valik.value; droonMuutus(); });
    el('lend-votamass').addEventListener('click', votaMassid);
    el('lend-algseis').addEventListener('click', algseis);
    el('lend-nulli').addEventListener('click', function () { s.t = 0; s.q = 0; s.tyhi = false; naita(); });

    // gaasikang: lohistamine
    var kang = el('lend-kang'), lohistan = false;
    function kangist(e) {
      var r = kang.getBoundingClientRect();
      seaGaas((1 - (e.clientY - r.top - 11) / (r.height - 22)) * 100);
      naita();
    }
    kang.addEventListener('pointerdown', function (e) { lohistan = true; kang.setPointerCapture(e.pointerId); kangist(e); e.preventDefault(); });
    kang.addEventListener('pointermove', function (e) { if (lohistan) kangist(e); });
    kang.addEventListener('pointerup', function () { lohistan = false; });
    kang.addEventListener('pointercancel', function () { lohistan = false; });

    // klahvid: töötavad lehel „Hõljumine“, kui parajasti ei kirjutata lahtrisse
    document.addEventListener('keydown', function (e) {
      if (DL.aktiivne() !== 'lend') return;
      var siht = e.target, tag = siht && siht.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      var samm = e.shiftKey ? 0.2 : 1;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') seaGaas(s.gaas + samm);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') seaGaas(s.gaas - samm);
      else if (e.key === 'PageUp') seaGaas(s.gaas + 5);
      else if (e.key === 'PageDown') seaGaas(s.gaas - 5);
      else if (e.key === ' ') seaGaas(0);
      else return;
      e.preventDefault();
      naita();
    });

    var y = el('lend-ylesanded');
    function ahL() { return DL.nrl(pakk().Q_mAh / 1000) + ' Ah'; }
    function holj() { return F.holjumine(mass(), DL.teg()); }
    /* Hõljumisgaas tootja tabelist: millise kahe rea vahele jääb ühe mootori vajalik tõukejõud. */
    function tabeliKaik() {
      var t = DL.teg(), T = F.TABEL, m = mass(), Fm = m / 4, Ft = Fm / t.kF, h = holj(), r = [];
      r.push('Iga mootor kannab neljandiku: ' + nr(m, 0) + ' g ÷ 4 = ' + nr(Fm, 1) + ' g' +
        (t.nr ? '. Stendi ' + t.nr + ' mootor annab ' + nr(t.kF * 100, 1) + ' % tootja tõukejõust, seega tabelist otsitakse ' + nr(Fm, 1) + ' ÷ ' + nr(t.kF, 3) + ' = ' + nr(Ft, 1) + ' g' : ''));
      if (Ft < T.F[0]) { r.push('See on alla tabeli esimese rea (20 %: 158 g). Seal leht hindab: gaas = 20 × √(' + nr(Ft, 1) + ' ÷ 158) = <b>' + nr(h.gaas, 1) + ' %</b>'); return r; }
      for (var i = 1; i < T.gaas.length; i++) {
        if (Ft <= T.F[i]) {
          r.push('Tabelis jääb ' + nr(Ft, 1) + ' g ridade ' + T.gaas[i - 1] + ' % (' + T.F[i - 1] + ' g) ja ' + T.gaas[i] + ' % (' + T.F[i] + ' g) vahele: ' +
            T.gaas[i - 1] + ' + (' + nr(Ft, 1) + ' − ' + T.F[i - 1] + ') ÷ (' + T.F[i] + ' − ' + T.F[i - 1] + ') × 10 = <b>' + nr(h.gaas, 1) + ' %</b>');
          return r;
        }
      }
      return r;
    }
    K.raskus = DL.kontroll(y, { kysimus: 'Kui suur raskusjõud droonile mõjub?', yhik: 'N', koht: 2, rel: 0.01,
      oige: function () { return F.raskusjoud(mass()); },
      lahendus: function () { var m = mass(); return ['F = m × g (m kilogrammides, g = 9,81 m/s²)',
        nr(m, 0) + ' g = ' + DL.nrl(m / 1000) + ' kg → ' + DL.nrl(m / 1000) + ' × 9,81 = <b>' + nr(F.raskusjoud(m), 2) + ' N</b>',
        'Miks: Maa tõmbab iga kilogrammi 9,81 njuutoni suuruse jõuga. Droon hõljub, kui tõukejõud on täpselt sama suur.']; },
      vihje: 'F = m × g. Mass kilogrammides, g = 9,81 m/s².' });
    K.tw = DL.kontroll(y, { kysimus: 'Tõukejõu ja kaalu suhe täisgaasil', yhik: '', koht: 2, rel: 0.03,
      oige: function () { return F.toukejouKaaluSuhe(mass(), DL.teg()); },
      lahendus: function () { var t = DL.teg(), f1 = F.mootor(100, t).F, m = mass(); return ['suhe = 4 × ühe mootori tõukejõud täisgaasil ÷ lennumass',
        'Ühe mootori tõukejõud täisgaasil: ' + nr(f1, 0) + ' g (tõukejõustendi protokolli 100 % rida, stend ' + t.nr + (t.nr ? '' : ' = tootja tabel') + ')',
        '4 × ' + nr(f1, 0) + ' = ' + nr(4 * f1, 0) + ' g → ' + nr(4 * f1, 0) + ' ÷ ' + nr(m, 0) + ' = <b>' + nr(F.toukejouKaaluSuhe(m, t), 2) + '</b>',
        'Miks: suhe ütleb, mitu korda suudaks droon täisgaasil oma kaalu tõsta. Grammid jagatud grammidega, seega ühikut ei ole.']; },
      vihje: 'Loe tõukejõustendilt ühe mootori tõukejõud 100% gaasiga. Neli mootorit kokku ÷ drooni mass.' });
    K.gaas = DL.kontroll(y, { kysimus: 'Hõljumisgaas', yhik: '%', koht: 1, rel: 0, abs: 2,
      oige: function () { var h = F.holjumine(mass(), DL.teg()); return h ? h.gaas : null; },
      puudub: 'Nii raske droon ei hõlju.',
      lahendus: function () { var m = mass(), mx = F.maxToukejoud(DL.teg());
        return ['Loetakse näidikult, kui droon püsib paigal (või kerkimise meetodiga: droon maas, Shift + ↑, kuni kerkib). Leht lubab ±2 protsendipunkti.']
          .concat(tabeliKaik())
          .concat(['Miks: tõukejõud ei kasva gaasiga ühtlaselt: väikese gaasiga annab mootor vähe tõukejõudu. Seetõttu on hõljumisgaas suurem kui massi ja suurima tõukejõu suhe (' + nr(m, 0) + ' ÷ ' + nr(mx, 0) + ' = ' + nr(m / mx * 100, 0) + ' %).']); },
      vihje: 'Hoia drooni rohelises alas paigal ja loe gaasi näit.' });
    K.vool = DL.kontroll(y, { kysimus: 'Vool kokku hõljumisel', yhik: 'A', koht: 1, rel: 0.08,
      oige: function () { var h = F.holjumine(mass(), DL.teg()); return h ? h.I_kokku : null; },
      puudub: 'Nii raske droon ei hõlju.',
      lahendus: function () { var h = holj(), t = DL.teg(); return ['Loetakse näidikult „Vool“, kui droon püsib paigal (nelja mootori peale kokku). Leht lubab ±8 %.',
        'Arvutuse järgi: ' + nr(h.gaas, 1) + ' % gaasil võtab üks mootor ' + nr(h.I_mootor, 2) + ' A (tootja tabeli ridade vahel' + (t.nr ? ', stendi ' + t.nr + ' vool ' + nr(t.kI * 100, 1) + ' % tootja omast' : '') + ')',
        '4 × ' + nr(h.I_mootor, 2) + ' A = <b>' + nr(h.I_kokku, 1) + ' A</b>',
        'Miks: kui tavalise ↑-ga liiga palju gaasi anda, läheb vool valeks. Kerkimise meetod (Shift + ↑) annab õige voolu.']; },
      vihje: 'Loe näit „Vool“ siis, kui droon püsib paigal.' });
    K.aeg = DL.kontroll(y, { kysimus: 'Kui kaua droon selle akuga hõljub, kui kasutada tohib 80% mahutavusest?', yhik: 'min', koht: 1, rel: 0.08,
      oige: function () { var h = F.holjumine(mass(), DL.teg()); return h ? F.lennuaeg(pakk().Q_mAh, h.I_kokku) : null; },
      puudub: 'Nii raske droon ei hõlju.',
      lahendus: function () { var h = holj(); return ['t = Q × 0,8 ÷ I × 60 (I = eelmise küsimuse hõljumisvool)',
        ahL() + ' × 0,8 ÷ ' + nr(h.I_kokku, 1) + ' A × 60 = <b>' + nr(F.lennuaeg(pakk().Q_mAh, h.I_kokku), 1) + ' min</b>',
        'Miks: rahulik hõljumine 80 % akuga. Kiirel lennul on vool suurem ja aeg lühem.']; },
      vihje: 't = Q × 0,8 ÷ I × 60. Q on aku mahutavus amprit-tundides, I hõljumisvool.' });
    K.imax = DL.kontroll(y, { kysimus: 'Suurim vool, mida see aku lubab. Kas sellest piisab täisgaasiks?', yhik: 'A', koht: 0, rel: 0.01,
      oige: function () { return pakk().I_max; },
      lahendus: function () { var p = pakk(), it = 4 * F.mootor(100, DL.teg()).I; return ['I = C-arv × Q (amprit-tundides)',
        p.C + ' × ' + ahL() + ' = <b>' + nr(p.I_max, 0) + ' A</b>',
        'Täisgaasil: 4 × ' + nr(it / 4, 2) + ' A = ' + nr(it, 0) + ' A → ' + (p.I_max >= it ? 'sellest akust piisab täisgaasiks.' : 'sellest akust ei piisa täisgaasiks.'),
        'Miks: aku peab andma kõigi nelja mootori voolu korraga. Kui mootorid tahavad rohkem, kui aku lubab, aku kuumeneb ja pinge langeb.']; },
      vihje: 'I = C-arv × mahutavus amprit-tundides. Võrdle seda nelja mootori vooluga täisgaasil (tõukejõustendilt).' });

    vormi(); joonistaDroon(); naita();
  }

  return {
    alusta: alusta,
    kontekst: function () {
      var naidis = o.naidisKere || o.naidisAku[o.akuId];
      return 'aku ' + akuAndmed().nimi + ', lennumass ' + nr(mass(), 0) + ' g' + (o.koorem ? ' (sh koorem ' + nr(o.koorem, 0) + ' g)' : '') + (naidis ? ', näidismassid' : '');
    },
    naita: function () { eelmine = performance.now(); if (!kaader) kaader = requestAnimationFrame(samm); },
    peida: function () { if (kaader) cancelAnimationFrame(kaader); kaader = null; s.gaas = 0; },
    stendMuutus: function () { Object.keys(K).forEach(function (n) { K[n].nulli(); }); },
    /* testide jaoks */
    _seis: function () { return s; },
    _seaGaas: seaGaas,
    _samm: fyysikaSamm,
    _mass: mass
  };
})());
