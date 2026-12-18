/* Droonilabor – leht 7: aku ja mootori valik (mahutavus vs mass, lennuaeg, aku suurim vool, mootori KV). */
DL.moodul('valik', (function () {
  'use strict';
  var F = Fyysika, el = DL.el, nr = DL.nr;
  var o;                 // DL.olek.valik
  var K = {};
  var KV = 1300, U_NIM = 6 * 3.7;   // tõukejõustendi mootor (2807 1300KV) ja 6S nimipinge

  function vaikimisi() { return { kere: 557, akuId: 'lipo1400', oma: { mAh: 1500, mass: 250, C: 100 }, read: {} }; }

  function aku() {
    if (o.akuId === 'oma') return { id: 'oma', nimi: 'Oma aku 6S ' + nr(o.oma.mAh, 0) + ' mAh, ' + nr(o.oma.mass, 0) + ' g, ' + nr(o.oma.C, 0) + 'C', seeria: 'oma', mAh: o.oma.mAh, mass: o.oma.mass, C: o.oma.C };
    var a = null;
    F.VALIKU_AKUD.forEach(function (x) { if (x.id === o.akuId) a = x; });
    return a || F.VALIKU_AKUD[4];
  }
  function arvuta() { return F.akuValik(o.kere, aku(), DL.teg()); }
  function reaVoti(a) { return a.id === 'oma' ? 'oma:' + a.mAh + ':' + a.mass + ':' + a.C : a.id; }

  /* ---------- näidud ---------- */
  function naita() {
    var r = arvuta(), t = DL.teg();
    el('va-ftais').textContent = nr(F.maxToukejoud(t), 0);
    el('va-itais').textContent = nr(r.itais, 0);
    el('va-gaas').textContent = r.h ? nr(r.h.gaas, 1) : '–';
    el('va-i').textContent = r.h ? nr(r.h.I_kokku, 1) : '–';
    el('va-gaas-kast').classList.toggle('ohus', !r.h);
    var a = aku(), tk = el('va-teade');
    if (!r.h) { tk.className = 'teade viga'; tk.textContent = 'Nii raske droon ei tõuse: mootorid ei jõua seda täisgaasiga tõsta.'; }
    else if (r.tw < 2) { tk.className = 'teade hoiatus'; tk.textContent = 'Tõukejõudu on vähem kui 2 korda drooni kaalust: droon hõljub, aga juhtimiseks ja tuule vastu jääb varu väheks.'; }
    else { tk.className = 'teade peida'; tk.textContent = ''; }
    el('va-akuinfo').textContent = 'Aku: ' + nr(a.mAh, 0) + ' mAh, ' + nr(a.mass, 0) + ' g, ' + nr(a.C, 0) + 'C. Lennumass ' + nr(r.m, 0) + ' g.';
  }

  /* ---------- võrdlustabel ja graafik ---------- */
  function lisaRida() {
    var a = aku(), r = arvuta();
    if (!r.h) return;
    o.read[reaVoti(a)] = { nimi: a.nimi, seeria: a.seeria, mAh: a.mAh, mass: a.mass, C: a.C, m: r.m, tw: r.tw, I: r.h.I_kokku, aeg: r.aeg, imax: r.imax, itais: r.itais };
    DL.salvesta();
    joonistaVordlus();
  }

  function read() {
    return Object.keys(o.read).map(function (k) { return o.read[k]; }).sort(function (a, b) { return a.mass - b.mass; });
  }

  function joonistaVordlus() {
    var R = read(), h = '';
    h += '<thead><tr><th>Aku</th><th>Aku mass<br>g</th><th>Lennumass<br>g</th><th>Suhe</th><th>Hõljumisvool<br>A</th><th>Hõljumisaeg<br>min</th><th>Aku lubab<br>A</th><th>Täisgaas</th></tr></thead><tbody>';
    if (!R.length) h += '<tr class="tyhi-rida"><td colspan="8">Siia tuleb rida iga aku kohta, mille hõljumisaja oled õigesti arvutanud.</td></tr>';
    R.forEach(function (x) {
      var ok = x.imax >= x.itais;
      h += '<tr><td class="vasak">' + x.nimi + '</td><td>' + nr(x.mass, 0) + '</td><td>' + nr(x.m, 0) + '</td><td>' + nr(x.tw, 2) + '</td><td>' + nr(x.I, 1) + '</td><td><b>' + nr(x.aeg, 1) + '</b></td><td>' + nr(x.imax, 0) + '</td>' +
        '<td><span class="mark ' + (ok ? 'hea' : 'viga') + ' pa-vaike">' + (ok ? '✓ lubab' : '✗ ei luba') + '</span></td></tr>';
    });
    el('va-tabel').innerHTML = h + '</tbody>';
    graafik(R);
  }

  function graafik(R) {
    var W = 560, H = 320, L = 50, Rm = 14, T = 14, B = 42;
    var xmax = 3000, ymax = 40;
    R.forEach(function (x) { if (x.mass > xmax) xmax = Math.ceil(x.mass / 500) * 500; if (x.aeg > ymax) ymax = Math.ceil(x.aeg / 10) * 10; });
    var pw = W - L - Rm, ph = H - T - B;
    function X(v) { return L + v / xmax * pw; }
    function Y(v) { return T + ph - v / ymax * ph; }
    var s = '';
    for (var v = 0; v <= ymax + 1e-9; v += 10) {
      s += '<line x1="' + L + '" x2="' + (W - Rm) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e9ecef"/>';
      s += '<text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="12" fill="#5f6672">' + v + '</text>';
    }
    for (var g = 0; g <= xmax + 1e-9; g += 500) {
      s += '<text x="' + X(g) + '" y="' + (H - B + 18) + '" text-anchor="middle" font-size="12" fill="#5f6672">' + nr(g, 0) + '</text>';
    }
    s += '<line x1="' + L + '" x2="' + (W - Rm) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#b9c0ca"/>';
    s += '<text x="' + (L + pw / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="12" fill="#5f6672">aku mass (g)</text>';
    s += '<text x="14" y="' + (T + ph / 2) + '" text-anchor="middle" font-size="12" fill="#5f6672" transform="rotate(-90 14 ' + (T + ph / 2) + ')">hõljumisaeg (min)</text>';
    var VARV = { lipo: '#f47230', liion: '#257de0', oma: '#6d3fc4' };
    ['lipo', 'liion'].forEach(function (sr) {
      var p = R.filter(function (x) { return x.seeria === sr; }).map(function (x) { return X(x.mass) + ',' + Y(x.aeg); });
      if (p.length > 1) s += '<polyline points="' + p.join(' ') + '" fill="none" stroke="' + VARV[sr] + '" stroke-width="2" stroke-linejoin="round" opacity="0.7"/>';
    });
    var tapid = '';
    R.forEach(function (x) {
      var ok = x.imax >= x.itais, c = VARV[x.seeria];
      s += '<circle cx="' + X(x.mass) + '" cy="' + Y(x.aeg) + '" r="6" fill="' + (ok ? c : '#fff') + '" stroke="' + c + '" stroke-width="2.5"/>';
      tapid += '<circle cx="' + X(x.mass) + '" cy="' + Y(x.aeg) + '" r="12" fill="transparent" data-t="' + x.nimi + ' · ' + nr(x.aeg, 1) + ' min · ' + (ok ? 'täisgaas lubatud' : 'täisgaas ei ole lubatud') + '"/>';
    });
    var host = el('va-graafik');
    host.innerHTML =
      '<div class="pealkiri">Hõljumisaeg ja aku mass</div>' +
      '<div class="legend"><span><i class="tapp" style="background:#f47230"></i>LiPo</span><span><i class="tapp" style="background:#257de0"></i>Li-ion</span>' +
      '<span><i class="tapp" style="background:#6d3fc4"></i>Oma aku</span><span><i class="tapp" style="background:#fff;border:2px solid #5f6672"></i>Aku ei luba täisgaasi</span></div>' +
      '<div style="position:relative"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Hõljumisaeg sõltuvalt aku massist">' + s + tapid + '</svg><div class="kohtspikker peida"></div></div>';
    var spikker = host.querySelector('.kohtspikker');
    Array.prototype.forEach.call(host.querySelectorAll('circle[data-t]'), function (t) {
      t.addEventListener('mouseenter', function () {
        spikker.textContent = t.getAttribute('data-t');
        spikker.style.left = (t.getAttribute('cx') / W * 100) + '%';
        spikker.style.top = (t.getAttribute('cy') / H * 100) + '%';
        spikker.classList.remove('peida');
      });
      t.addEventListener('mouseleave', function () { spikker.classList.add('peida'); });
    });
  }

  /* ---------- vorm ---------- */
  function vormi() {
    el('va-kere').value = o.kere;
    el('va-aku').value = o.akuId;
    el('va-oma').classList.toggle('peida', o.akuId !== 'oma');
    el('va-oma-mah').value = o.oma.mAh; el('va-oma-mass').value = o.oma.mass; el('va-oma-c').value = o.oma.C;
  }
  function muutus() {
    vormi(); naita();
    Object.keys(K).forEach(function (n) { K[n].nulli(); });
    DL.salvesta();
  }

  function alusta() {
    var d = vaikimisi();
    o = DL.olek.valik || (DL.olek.valik = d);
    Object.keys(d).forEach(function (k) { if (o[k] === undefined) o[k] = d[k]; });

    var valik = el('va-aku'), grupp = {};
    [['lipo', 'LiPo 6S, 150C (nagu kooli CNHL)'], ['liion', 'Li-ion 6S, 10C (nagu kooli PILOTIX)']].forEach(function (g) {
      grupp[g[0]] = document.createElement('optgroup'); grupp[g[0]].label = g[1]; valik.appendChild(grupp[g[0]]);
    });
    F.VALIKU_AKUD.forEach(function (a) { grupp[a.seeria].appendChild(new Option(a.nimi + ' · ' + a.mass + ' g', a.id)); });
    var og = document.createElement('optgroup'); og.label = 'Oma aku'; og.appendChild(new Option('Oma aku (mahutavus, mass, C-arv)', 'oma')); valik.appendChild(og);
    valik.addEventListener('change', function () { o.akuId = valik.value; muutus(); });

    function arvuvali(id, min, max, kuiMuutub) {
      el(id).addEventListener('change', function () {
        var v = DL.loe(el(id).value);
        if (!isNaN(v)) kuiMuutub(F.piira(Math.round(v), min, max));
        muutus();
      });
    }
    arvuvali('va-kere', 100, 6000, function (v) { o.kere = v; });
    arvuvali('va-oma-mah', 100, 30000, function (v) { o.oma.mAh = v; });
    arvuvali('va-oma-mass', 10, 4000, function (v) { o.oma.mass = v; });
    arvuvali('va-oma-c', 1, 300, function (v) { o.oma.C = v; });
    el('va-tyhjenda').addEventListener('click', function () {
      if (!Object.keys(o.read).length || !window.confirm('Kustutan võrdlustabeli read? Kontrollitud vastused jäävad alles.')) return;
      o.read = {}; DL.salvesta(); joonistaVordlus();
    });

    var y = el('va-ylesanded');
    function ahV() { return DL.nrl(aku().mAh / 1000) + ' Ah'; }
    K.m = DL.kontroll(y, { kysimus: 'Lennumass (droon ilma akuta + aku)', yhik: 'g', koht: 0, rel: 0, abs: 1,
      oige: function () { return arvuta().m; },
      lahendus: function () { var a = aku(); return ['lennumass = mass ilma akuta + aku mass', nr(o.kere, 0) + ' + ' + nr(a.mass, 0) + ' = <b>' + nr(o.kere + a.mass, 0) + ' g</b>',
        'Miks: suurem aku annab rohkem energiat, aga see kõik tuleb ka üles tõsta.']; },
      vihje: 'Liida drooni mass ilma akuta ja aku mass.' });
    K.tw = DL.kontroll(y, { kysimus: 'Tõukejõu ja kaalu suhe täisgaasil', yhik: '', koht: 2, rel: 0.03,
      oige: function () { return arvuta().tw; },
      lahendus: function () { var r = arvuta(), fm = F.maxToukejoud(DL.teg()); return ['suhe = tõukejõud täisgaasil (näit) ÷ lennumass', nr(fm, 0) + ' g ÷ ' + nr(r.m, 0) + ' g = <b>' + nr(r.tw, 2) + '</b>',
        'Miks: rusikareegel on vähemalt 2, siis jääb juhtimiseks ja tuule vastu varu. Raskema akuga suhe väheneb.']; },
      vihje: 'Näit „Tõukejõud täisgaasil“ ÷ lennumass. Mõlemad grammides.' });
    K.aeg = DL.kontroll(y, { kysimus: 'Hõljumisaeg, kui kasutada tohib 80% mahutavusest', yhik: 'min', koht: 1, rel: 0.05,
      oige: function () { return arvuta().aeg; },
      puudub: 'Nii raske droon ei tõuse.',
      kuiOige: lisaRida,
      lahendus: function () { var r = arvuta(); return ['t = Q × 0,8 ÷ I × 60 (I = näit „Hõljumisvool“)',
        nr(aku().mAh, 0) + ' mAh = ' + ahV() + ' → ' + ahV() + ' × 0,8 ÷ ' + nr(r.h.I_kokku, 2) + ' A × 60 = <b>' + nr(r.aeg, 1) + ' min</b>',
        'Näidikul on vool ühe komakohaga (' + nr(r.h.I_kokku, 1) + ' A). Sellega tuleb ' + nr(aku().mAh / 1000 * 0.8 / Number(r.h.I_kokku.toFixed(1)) * 60, 1) + ' min, leht lubab ±5 %.',
        'Miks: mahutavus kasvab, aga raskem droon vajab rohkem gaasi ja voolu. Sellepärast lend pikeneb üha vähem ja lõpuks lüheneb.']; },
      vihje: 't = Q × 0,8 ÷ I × 60. Q on mahutavus amprit-tundides (mAh ÷ 1000), I on näit „Hõljumisvool“.' });
    K.imax = DL.kontroll(y, { kysimus: 'Suurim vool, mida see aku lubab', yhik: 'A', koht: 0, rel: 0.01,
      oige: function () { return arvuta().imax; },
      kuiOige: function () { joonistaVordlus(); },
      lahendus: function () { var a = aku(), r = arvuta(); return ['I = C-arv × Q (amprit-tundides)', nr(a.C, 0) + ' × ' + ahV() + ' = <b>' + nr(r.imax, 0) + ' A</b>',
        'Mootorid täisgaasil: ' + nr(r.itais, 0) + ' A → ' + (r.imax >= r.itais ? 'aku lubab täisgaasi ✓' : 'aku ei luba täisgaasi ✗'),
        'Miks: LiPo C-arv on suur (palju voolu), Li-ioni oma väike (palju energiat, vähe voolu). Väike LiPo ei anna täisgaasi, sest tal on vähe ampertunde.']; },
      vihje: 'I = C-arv × mahutavus amprit-tundides. Võrdle seda näiduga „Mootorite vool täisgaasil“.' });

    var ym = el('va-mootor-ylesanded');
    K.kv = DL.kontroll(ym, { kysimus: 'Mitu pööret minutis teeks see mootor 6S aku nimipingel ilma propellerita?', yhik: 'p/min', koht: 0, rel: 0.01,
      kontekst: 'mootor 2807 1300KV, aku 6S',
      oige: function () { return KV * U_NIM; },
      lahendus: function () { return ['pöörded = KV × pinge', '6S nimipinge: 6 × 3,7 V = 22,2 V', nr(KV, 0) + ' × 22,2 = <b>' + nr(KV * U_NIM, 0) + ' p/min</b>',
        'Miks: KV = pöördeid minutis iga volti kohta ilma koormata. Propelleriga pöörleb mootor aeglasemalt: tootja tabelis täisgaasil ' + nr(F.TABEL.rpm[8], 0) + ' p/min. Kooli 1100KV mootoril: 1100 × 22,2 = ' + nr(1100 * U_NIM, 0) + ' p/min.']; },
      vihje: 'Pöörded = KV × pinge. 6S nimipinge = 6 × 3,7 V.' });
    K.esc = DL.kontroll(ym, { kysimus: 'Kooli kiirusregulaator (ESC) lubab 60 A mootori kohta. Mitu amprit jääb varu, kui üks mootor on täisgaasil?', yhik: 'A', koht: 1, rel: 0, abs: 0.3,
      kontekst: 'mootor 2807 1300KV, ESC 60 A',
      oige: function () { return 60 - F.mootor(100, DL.teg()).I; },
      lahendus: function () { var i1 = F.mootor(100, DL.teg()).I; return ['varu = 60 A − ühe mootori vool täisgaasil',
        'Ühe mootori vool: ' + nr(4 * i1, 1) + ' A ÷ 4 = ' + nr(i1, 2) + ' A (näit „Mootorite vool täisgaasil“ ÷ 4)', '60 − ' + nr(i1, 2) + ' = <b>' + nr(60 - i1, 1) + ' A</b>',
        'Miks: iga mootori jaoks on ESC-s oma kanal, mis peab vastu ühe mootori voolule. Aku peab andma kõigi nelja voolu korraga.']; },
      vihje: 'Ühe mootori vool täisgaasil on näit „Mootorite vool täisgaasil“ ÷ 4 (või tõukejõustendi 100% rida).' });

    vormi(); naita(); joonistaVordlus();
  }

  return {
    alusta: alusta,
    kontekst: function () { var a = aku(); return 'aku ' + a.nimi + ', lennumass ' + nr(o.kere + a.mass, 0) + ' g'; },
    stendMuutus: function () { naita(); Object.keys(K).forEach(function (n) { K[n].nulli(); }); },
    _arvuta: arvuta
  };
})());
