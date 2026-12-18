/* Droonilabor – leht 3: tõukejõustend (näidud, mõõteprotokoll, graafikud). */
DL.moodul('stend', (function () {
  'use strict';
  var F = Fyysika, el = DL.el, nr = DL.nr;
  var o;                       // DL.olek.stendileht = { read: [...] }
  var siht = 0, tegelik = 0;   // gaas: kuhu liugur näitab ja kus mootor parajasti on
  var nurk = 0, eelmine = 0, viimaneNait = 0, kaader = null;
  var naidud = { gaas: 0, U: 24.95, I: 0, F: 0, rpm: 0 };
  var MAX_RIDU = 40;

  /* ---------- stendi joonis ---------- */
  function joonistaStend() {
    var h = '';
    h += '<rect x="60" y="262" width="280" height="16" rx="5" fill="#c9cfd6"/>';                       // alus
    h += '<rect x="130" y="228" width="140" height="36" rx="6" fill="#10151c"/>';                      // kaal
    h += '<text x="200" y="252" text-anchor="middle" font-size="16" font-weight="700" fill="#7dffa6" font-family="ui-monospace,Menlo,Consolas,monospace" id="stj-kaal">0 g</text>';
    h += '<rect x="190" y="120" width="20" height="110" fill="#8d96a3"/>';                             // post
    h += '<circle id="stj-kate" cx="200" cy="118" r="108" fill="none" stroke="#b3261e" stroke-width="5" stroke-dasharray="14 10"/>'; // kaitsekate
    h += '<circle id="stj-ketas" cx="200" cy="118" r="92" fill="#257de0" opacity="0"/>';                // pöörlev ketas
    h += '<g id="stj-prop">';
    for (var i = 0; i < 3; i++) {
      h += '<ellipse cx="200" cy="72" rx="13" ry="46" fill="#3b4250" transform="rotate(' + (i * 120) + ' 200 118)"/>';
    }
    h += '</g>';
    h += '<circle cx="200" cy="118" r="22" fill="#5f6672" stroke="#191919" stroke-width="2"/>';        // mootor
    h += '<circle cx="200" cy="118" r="6" fill="#191919"/>';
    h += '<text x="200" y="-8" text-anchor="middle" font-size="13" fill="#b3261e" id="stj-kate-tekst">kaitsekate lahti: mootor ei käivitu</text>';
    el('stend-joonis').innerHTML = h;
  }

  function kateKinni() { return el('stend-kate').checked; }

  function seaGaas(v) {
    siht = kateKinni() ? F.piira(Math.round(v), 0, 100) : 0;
    el('stend-gaas').value = siht;
    el('stend-gaas-nr').textContent = siht;
  }

  function kateMuutus() {
    var kinni = kateKinni();
    el('stend-gaas').disabled = !kinni;
    if (!kinni) seaGaas(0);
    var k = el('stj-kate');
    k.setAttribute('stroke', kinni ? '#0d7a2b' : '#b3261e');
    if (kinni) k.removeAttribute('stroke-dasharray'); else k.setAttribute('stroke-dasharray', '14 10');
    el('stj-kate-tekst').textContent = kinni ? 'kaitsekate kinni' : 'kaitsekate lahti: mootor ei käivitu';
    el('stj-kate-tekst').setAttribute('fill', kinni ? '#0d7a2b' : '#b3261e');
  }

  /* ---------- näidud ---------- */
  function mootoriNaidud() {
    var m = F.mootor(tegelik, DL.teg());
    var kaib = tegelik > 0.3;
    return {
      gaas: siht,
      U: m.U + DL.gauss() * 0.008,
      I: kaib ? Math.max(0, m.I * (1 + DL.gauss() * 0.006) + DL.gauss() * 0.01) : 0,
      F: kaib ? Math.max(0, m.F * (1 + DL.gauss() * 0.004) + DL.gauss() * 1.0) : 0,
      rpm: kaib ? Math.max(0, m.rpm * (1 + DL.gauss() * 0.003)) : 0,
      hinnang: kaib && tegelik < 20
    };
  }

  function naitaNaidud() {
    naidud = mootoriNaidud();
    el('st-f').textContent = nr(naidud.F, 0);
    el('st-i').textContent = nr(naidud.I, 2);
    el('st-u').textContent = nr(naidud.U, 2);
    el('st-n').textContent = nr(naidud.rpm, 0);
    el('stj-kaal').textContent = nr(naidud.F, 0) + ' g';
    el('stend-hinnang').classList.toggle('peida', !naidud.hinnang);
  }

  function samm(aeg) {
    kaader = requestAnimationFrame(samm);
    var dt = Math.min(0.1, (aeg - eelmine) / 1000 || 0);
    eelmine = aeg;
    tegelik += (siht - tegelik) * (1 - Math.exp(-dt / 0.25));
    if (Math.abs(siht - tegelik) < 0.02) tegelik = siht;
    var m = F.mootor(tegelik);
    nurk = (nurk + Math.min(m.rpm, 22048) / 22048 * 1500 * dt) % 360;      // silmale nähtav pöörlemine
    el('stj-prop').setAttribute('transform', 'rotate(' + nurk.toFixed(1) + ' 200 118)');
    el('stj-prop').setAttribute('opacity', (1 - 0.75 * Math.min(1, m.rpm / 12000)).toFixed(2));
    el('stj-ketas').setAttribute('opacity', (0.22 * Math.min(1, m.rpm / 12000)).toFixed(2));
    if (aeg - viimaneNait > 140) { viimaneNait = aeg; naitaNaidud(); }
  }

  /* ---------- protokoll ---------- */
  function oigeP(r) { return r.U * r.I; }
  function oigeS(r) { return r.I > 0 ? r.F / (r.U * r.I) : null; }
  function hinne(sisestus, oige, rel) {
    var x = DL.loe(sisestus);
    if (sisestus === '' || sisestus === undefined) return '';
    if (isNaN(x) || oige === null) return 'vale';
    return Math.abs(x - oige) <= Math.max(0.005, rel * Math.abs(oige)) ? 'oige' : 'vale';
  }

  function joonistaProtokoll() {
    var keha = el('protokoll').querySelector('tbody');
    if (!o.read.length) {
      keha.innerHTML = '<tr class="tyhi-rida"><td colspan="10">Protokoll on tühi. Sulge kaitsekate, anna gaasi ja vajuta „Kirjuta näidud protokolli“.</td></tr>';
    } else {
      keha.innerHTML = o.read.map(function (r, i) {
        var pv = DL.opetaja ? ' placeholder="' + nr(oigeP(r), 1) + '"' : '';
        var sv = DL.opetaja && oigeS(r) !== null ? ' placeholder="' + nr(oigeS(r), 2) + '"' : '';
        return '<tr data-i="' + i + '"><td>' + (i + 1) + '</td><td>' + r.stend + '</td><td>' + nr(r.gaas, 0) + '</td><td>' + nr(r.U, 2) + '</td><td>' + nr(r.I, 2) +
          '</td><td>' + nr(r.F, 0) + '</td><td>' + nr(r.rpm, 0) + '</td>' +
          '<td><input class="vastus ' + hinne(r.P, oigeP(r), 0.01) + '" data-v="P" type="text" inputmode="decimal" autocomplete="off" aria-label="Võimsus, rida ' + (i + 1) + '" value="' + (r.P || '') + '"' + pv + '></td>' +
          '<td><input class="vastus ' + hinne(r.S, oigeS(r), 0.02) + '" data-v="S" type="text" inputmode="decimal" autocomplete="off" aria-label="Tõhusus, rida ' + (i + 1) + '" value="' + (r.S || '') + '"' + sv + '></td>' +
          '<td><button class="nupp vaike" type="button" data-kustuta="' + i + '" aria-label="Kustuta rida ' + (i + 1) + '">×</button></td></tr>';
      }).join('');
    }
    joonistaGraafikud();
  }

  function kirjuta() {
    var teade = el('prot-teade');
    if (o.read.length >= MAX_RIDU) { teade.textContent = 'Protokollis on juba ' + MAX_RIDU + ' rida. Kustuta mõni, et juurde kirjutada.'; return; }
    if (Math.abs(siht - tegelik) > 0.5) { teade.textContent = 'Oota, kuni mootor on uue gaasi peal ja näidud rahunenud.'; return; }
    teade.textContent = '';
    naitaNaidud();
    o.read.push({
      stend: DL.olek.stend || 0, gaas: naidud.gaas,
      U: Number(naidud.U.toFixed(2)), I: Number(naidud.I.toFixed(2)),
      F: Math.round(naidud.F), rpm: Math.round(naidud.rpm), P: '', S: ''
    });
    DL.salvesta();
    joonistaProtokoll();
  }

  function tabelTekstina(eraldaja) {
    var pais = ['Nr', 'Stend', 'Gaas (%)', 'Pinge U (V)', 'Vool I (A)', 'Tõukejõud F (g)', 'Pöörded n (p/min)', 'Võimsus P (W)', 'Tõhusus F/P (g/W)'];
    function arv(x, k) { return x.toFixed(k).replace('.', ','); }
    function oma(s) { var x = DL.loe(s); return isNaN(x) ? '' : String(x).replace('.', ','); }
    var read = o.read.map(function (r, i) {
      return [i + 1, r.stend, r.gaas, arv(r.U, 2), arv(r.I, 2), r.F, r.rpm, oma(r.P), oma(r.S)].join(eraldaja);
    });
    return [pais.join(eraldaja)].concat(read).join('\r\n');
  }

  /* ---------- graafikud: tootja joon ja oma mõõtmised ---------- */
  function graafik(hostId, c) {
    var host = el(hostId);
    var W = 520, H = 300, L = 54, R = 14, T = 12, B = 40;
    var pw = W - L - R, ph = H - T - B;
    function X(g) { return L + g / 100 * pw; }
    function Y(v) { return T + ph - v / c.ymax * ph; }
    var s = '';
    for (var v = 0; v <= c.ymax + 1e-9; v += c.ysamm) {
      s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e9ecef" stroke-width="1"/>';
      s += '<text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="12" fill="#5f6672">' + nr(v, 0) + '</text>';
    }
    for (var g = 0; g <= 100; g += 20) {
      s += '<text x="' + X(g) + '" y="' + (H - B + 18) + '" text-anchor="middle" font-size="12" fill="#5f6672">' + g + '</text>';
    }
    s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#b9c0ca" stroke-width="1"/>';
    s += '<text x="' + (L + pw / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="12" fill="#5f6672">gaas (%)</text>';
    // tootja: alla 20% hinnang (heledam), 20–100% tabel
    var hin = [];
    for (var a = 0; a <= 20; a += 2) hin.push(X(a) + ',' + Y(F.mootor(a)[c.voti]));
    s += '<polyline points="' + hin.join(' ') + '" fill="none" stroke="#257de0" stroke-width="2" opacity="0.4" stroke-linecap="round"/>';
    var joon = F.TABEL.gaas.map(function (gg, i) { return X(gg) + ',' + Y(c.tootja[i]); });
    s += '<polyline points="' + joon.join(' ') + '" fill="none" stroke="#257de0" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    var tapid = '';
    F.TABEL.gaas.forEach(function (gg, i) {
      s += '<circle cx="' + X(gg) + '" cy="' + Y(c.tootja[i]) + '" r="4" fill="#257de0" stroke="#fff" stroke-width="2"/>';
      tapid += '<circle cx="' + X(gg) + '" cy="' + Y(c.tootja[i]) + '" r="11" fill="transparent" data-t="Tootja · ' + gg + '% · ' + nr(c.tootja[i], c.koht) + ' ' + c.yhik + '"/>';
    });
    o.read.forEach(function (r, i) {
      var y = Y(Math.min(r[c.voti], c.ymax * 1.04));
      s += '<circle cx="' + X(r.gaas) + '" cy="' + y + '" r="5" fill="#f47230" stroke="#fff" stroke-width="2"/>';
      tapid += '<circle cx="' + X(r.gaas) + '" cy="' + y + '" r="11" fill="transparent" data-t="Sinu mõõtmine ' + (i + 1) + ' · ' + nr(r.gaas, 0) + '% · ' + nr(r[c.voti], c.koht) + ' ' + c.yhik +
        ' (' + (r.gaas < 20 ? 'hinnang ' : 'tootja ') + nr(F.mootor(r.gaas)[c.voti], c.koht) + ' ' + c.yhik + ')"/>';
    });
    host.innerHTML =
      '<div class="pealkiri">' + c.pealkiri + '</div>' +
      '<div class="legend"><span><i class="joon"></i>Tootja katse (heledam osa: hinnang alla 20%)</span><span><i class="tapp"></i>Sinu mõõtmised</span></div>' +
      '<div class="plats" style="position:relative"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + c.pealkiri + ' sõltuvalt gaasist">' + s + tapid + '</svg>' +
      '<div class="kohtspikker peida"></div></div>';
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

  function joonistaGraafikud() {
    graafik('graafik-f', { pealkiri: 'Tõukejõud (g)', yhik: 'g', voti: 'F', tootja: F.TABEL.F, ymax: 2500, ysamm: 500, koht: 0 });
    graafik('graafik-i', { pealkiri: 'Vool (A)', yhik: 'A', voti: 'I', tootja: F.TABEL.I, ymax: 50, ysamm: 10, koht: 2 });
  }

  function tootjaTabel() {
    var T = F.TABEL;
    var h = '<thead><tr><th>Gaas<br>%</th><th>Pinge<br>V</th><th>Vool<br>A</th><th>Tõukejõud<br>g</th><th>Võimsus<br>W</th><th>Pöörded<br>p/min</th></tr></thead><tbody>';
    T.gaas.forEach(function (g, i) {
      h += '<tr><td>' + g + '</td><td>' + nr(T.U[i], 2) + '</td><td>' + nr(T.I[i], 2) + '</td><td>' + nr(T.F[i], 0) + '</td><td>' + nr(T.P[i], 1) + '</td><td>' + nr(T.rpm[i], 0) + '</td></tr>';
    });
    el('tootja-tabel').innerHTML = h + '</tbody>';
  }

  function opetajaInfo() {
    var k = el('stend-opetaja');
    if (!DL.opetaja) return;
    var t = DL.teg(), m = F.mootor(100, t);
    function pr(x) { return (x >= 1 ? '+' : '−') + nr(Math.abs(x - 1) * 100, 1) + '%'; }
    k.classList.remove('peida');
    var P = m.U * m.I;
    k.textContent = 'Õpetajale: stend ' + t.nr + ' · tõukejõud ' + pr(t.kF) + ' ja vool ' + pr(t.kI) + ' tootja suhtes · täisgaasil ' + nr(m.F, 0) + ' g ja ' + nr(m.I, 2) + ' A. ' +
      'Protokolli lahenduskäik: võimsus P = U × I (täisgaasil ' + nr(m.U, 2) + ' V × ' + nr(m.I, 2) + ' A = ' + nr(P, 1) + ' W), tõhusus = tõukejõud ÷ P (' + nr(m.F, 0) + ' g ÷ ' + nr(P, 1) + ' W = ' + nr(m.F / P, 2) + ' g/W). ' +
      'Õpilane arvutab iga rea oma näitudest; näidud kõiguvad, seega iga õpilase read on veidi erinevad. Tõhusus langeb gaasiga: suure gaasiga tõstab iga vatt vähem.';
  }

  /* ---------- käivitus ---------- */
  function alusta() {
    o = DL.olek.stendileht || (DL.olek.stendileht = { read: [] });
    if (!Array.isArray(o.read)) o.read = [];
    joonistaStend();
    tootjaTabel();
    kateMuutus();
    opetajaInfo();

    el('stend-kate').addEventListener('change', kateMuutus);
    el('stend-gaas').addEventListener('input', function () { seaGaas(Number(el('stend-gaas').value)); });
    Array.prototype.forEach.call(document.querySelectorAll('#stend [data-samm]'), function (n) {
      n.addEventListener('click', function () { seaGaas(siht + Number(n.getAttribute('data-samm'))); });
    });
    el('stend-seis').addEventListener('click', function () { seaGaas(0); });
    el('stend-kirjuta').addEventListener('click', kirjuta);

    var tabel = el('protokoll');
    tabel.addEventListener('change', function (e) {
      var s = e.target;
      if (!s.classList.contains('vastus')) return;
      var r = o.read[Number(s.closest('tr').getAttribute('data-i'))];
      var v = s.getAttribute('data-v');
      r[v] = s.value.trim();
      s.classList.remove('oige', 'vale');
      var h = v === 'P' ? hinne(r.P, oigeP(r), 0.01) : hinne(r.S, oigeS(r), 0.02);
      if (h) s.classList.add(h);
      DL.salvesta();
    });
    tabel.addEventListener('click', function (e) {
      var n = e.target.closest('[data-kustuta]');
      if (!n) return;
      o.read.splice(Number(n.getAttribute('data-kustuta')), 1);
      DL.salvesta(); joonistaProtokoll();
    });
    el('prot-tyhjenda').addEventListener('click', function () {
      if (o.read.length && !window.confirm('Kustutan protokollist kõik ' + o.read.length + ' rida?')) return;
      o.read.length = 0; DL.salvesta(); joonistaProtokoll(); el('prot-teade').textContent = '';
    });
    el('prot-kopeeri').addEventListener('click', function () {
      DL.kopeeri(tabelTekstina('\t')).then(
        function () { el('prot-teade').textContent = 'Kopeeritud. Kleebi Excelis lahtrisse A1.'; },
        function () { el('prot-teade').textContent = 'Kopeerimine ei õnnestunud. Kasuta nuppu „Laadi alla CSV“.'; });
    });
    el('prot-csv').addEventListener('click', function () {
      var fail = new Blob(['﻿' + tabelTekstina(';')], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(fail);
      a.download = 'toukejoustend-protokoll.csv';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
    joonistaProtokoll();
  }

  return {
    alusta: alusta,
    naita: function () { eelmine = performance.now(); if (!kaader) kaader = requestAnimationFrame(samm); },
    peida: function () { if (kaader) cancelAnimationFrame(kaader); kaader = null; el('stend-kate').checked = false; kateMuutus(); tegelik = 0; },
    stendMuutus: function () { opetajaInfo(); },
    aruanne: function () {
      return o.read.map(function (r, i) {
        return { nr: i + 1, stend: r.stend, gaas: r.gaas, U: r.U, I: r.I, F: r.F, rpm: r.rpm,
          P: r.P || '', S: r.S || '', okP: hinne(r.P, oigeP(r), 0.01), okS: hinne(r.S, oigeS(r), 0.02) };
      });
    },
    /* testide jaoks */
    _seis: function () { return { siht: siht, tegelik: tegelik, naidud: naidud }; },
    _tekst: tabelTekstina
  };
})());
