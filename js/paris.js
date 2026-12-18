/* Droonilabor – leht 2: päris akud (elementide pinged laadija ekraanilt, whoopi lennukatse). */
DL.moodul('paris', (function () {
  'use strict';
  var F = Fyysika, el = DL.el, nr = DL.nr;
  var o;                 // DL.olek.paris
  var K = {};            // pingete kontrollid
  var W = {};            // lennukatse kontrollid
  var MAX_RIDU = 40;
  var korduv = '';       // kinnitust ootav korduv salvestus

  var SEIS = {
    yle:       { klass: 'viga',    tekst: 'Pinge on suurem kui täis elemendil. Kas valisid õige aku?', lyhike: 'üle täis?' },
    tais:      { klass: 'hea',     tekst: 'Täis laetud', lyhike: 'täis' },
    hoiu:      { klass: 'hea',     tekst: 'Hoiupinge: nii jäetakse aku seisma', lyhike: 'hoiupinge' },
    osaline:   { klass: '',        tekst: 'Osaliselt laetud', lyhike: 'osaliselt' },
    tyhi:      { klass: 'hoiatus', tekst: 'Tühi: maandumispinge või vähem', lyhike: 'tühi' },
    liigatyhi: { klass: 'viga',    tekst: 'Liiga tühi: aku saab kahjustada', lyhike: 'liiga tühi' }
  };

  function vaikimisi() {
    return { id: F.KOOLI_AKUD[0].id, mustand: {}, pinged: [], lend: 1, lennud: {} };
  }
  function aku(id) {
    var a = null;
    F.KOOLI_AKUD.forEach(function (x) { if (x.id === (id || o.id)) a = x; });
    return a || F.KOOLI_AKUD[0];
  }
  function mustand() {
    var m = o.mustand[o.id];
    if (!m) m = o.mustand[o.id] = { nr: '', pinged: [] };
    var S = aku().S;
    while (m.pinged.length < S) m.pinged.push('');
    if (m.pinged.length > S) m.pinged.length = S;
    return m;
  }
  function arvud(pinged) { return pinged.map(function (v) { return DL.loe(v); }); }
  function mootmine() { return F.elemendid(arvud(mustand().pinged)); }
  function vark(v) { return String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function akuKontekst() {
    var n = String(mustand().nr || '').trim();
    return aku().nimi + (n ? ' nr ' + n : '');
  }

  /* ---------- 1. Pinged laadijalt ---------- */
  function joonistaElemendid() {
    var m = mustand(), h = '';
    m.pinged.forEach(function (v, i) {
      h += '<label class="pa-element"><span>Element ' + (i + 1) + '</span>' +
        '<span class="pa-sisend"><input type="text" inputmode="decimal" autocomplete="off" data-el="' + i + '" value="' + vark(v) + '" aria-label="Element ' + (i + 1) + ', volti"> <span class="yhik">V</span></span></label>';
    });
    el('pa-elemendid').innerHTML = h;
  }

  function uuendaSeis() {
    var a = aku(), mm = mootmine(), mark = el('pa-seis'), hoi = el('pa-hoiatus');
    var veidrad = [];
    arvud(mustand().pinged).forEach(function (u, i) {
      if (!isNaN(u) && (u > 4.5 || u < 2)) veidrad.push('Element ' + (i + 1) + ': ' + nr(u, 2) + ' V');
    });
    if (veidrad.length) {
      hoi.textContent = veidrad.join(', ') + ' ei sobi ühe elemendi pingeks. Laadija näitab iga elemendi pinget eraldi (umbes 3–4,35 V). Kas kirjutasid aku kogupinge?';
      hoi.classList.remove('peida');
    } else hoi.classList.add('peida');
    if (!mm) {
      mark.className = 'mark';
      mark.textContent = 'Kirjuta kõigi ' + a.S + ' elemendi pinged.';
      return;
    }
    var s = SEIS[F.elemendiSeis(mm.keskmine, a.keemia)];
    mark.className = 'mark ' + s.klass;
    mark.textContent = s.tekst;
  }

  function nulliPinged() { Object.keys(K).forEach(function (n) { K[n].nulli(); }); }

  function akuMuutus() {
    el('pa-aku').value = o.id;
    el('pa-nr').value = mustand().nr;
    joonistaElemendid(); uuendaSeis(); nulliPinged();
    el('pa-teade').textContent = '';
    korduv = '';
    DL.salvesta();
  }

  function salvestaMootmine() {
    var m = mustand(), mm = mootmine(), t = el('pa-teade');
    if (!mm) { t.textContent = 'Kirjuta enne kõigi elementide pinged.'; return; }
    var nrT = String(m.nr || '').trim(), pinged = arvud(m.pinged);
    var sama = function (r) { return r.pinged.length === pinged.length && r.pinged.every(function (u, i) { return Math.abs(u - pinged[i]) < 1e-9; }); };
    if (o.pinged.some(function (r) { return r.id === o.id && String(r.number || '') === nrT && sama(r); })) {
      t.textContent = 'See mõõtmine on juba salvestatud.'; return;
    }
    var voti = o.id + '|' + nrT + '|' + pinged.join(';');
    if (korduv !== voti && o.pinged.some(function (r) { return r.id === o.id && sama(r); })) {
      korduv = voti;
      t.textContent = 'Need pinged on täpselt samad mis ühel varem salvestatud akul. Kui mõõtsid uue aku, kirjuta selle pinged. Kui pinged ongi samad, vajuta uuesti.';
      return;
    }
    if (o.pinged.length >= MAX_RIDU) { t.textContent = 'Tabelis on juba ' + MAX_RIDU + ' mõõtmist. Kustuta mõni rida.'; return; }
    korduv = '';
    o.pinged.push({ id: o.id, nimi: aku().nimi, number: nrT, pinged: pinged, aeg: Date.now() });
    DL.salvesta();
    joonistaTabel();
    t.textContent = 'Salvestatud. Vali järgmine aku.';
  }

  function reaAndmed(r) {
    var a = aku(r.id), mm = F.elemendid(r.pinged);
    return { r: r, a: a, mm: mm, seis: mm ? SEIS[F.elemendiSeis(mm.keskmine, a.keemia)] : null };
  }

  function joonistaTabel() {
    var keha = el('pa-tabel').querySelector('tbody');
    if (!o.pinged.length) {
      keha.innerHTML = '<tr class="tyhi-rida"><td colspan="5">Siia tulevad salvestatud mõõtmised.</td></tr>';
      return;
    }
    keha.innerHTML = o.pinged.map(function (r, i) {
      var d = reaAndmed(r);
      return '<tr><td class="vasak pa-nimi"><b>' + esc(r.nimi) + '</b>' + (r.number ? ' nr ' + esc(r.number) : '') +
        '<br><span class="markus">' + r.pinged.map(function (u) { return nr(u, 2); }).join(' · ') + '</span>' +
        (d.seis ? '<br><span class="mark pa-vaike ' + d.seis.klass + '">' + d.seis.lyhike + '</span>' : '') + '</td>' +
        '<td>' + (d.mm ? nr(d.mm.kokku, 2) : '–') + '</td><td>' + (d.mm ? nr(d.mm.keskmine, 2) : '–') + '</td><td>' + (d.mm ? nr(d.mm.vahe_mV, 0) : '–') + '</td>' +
        '<td><button class="nupp vaike" type="button" data-kustuta="' + i + '" aria-label="Kustuta rida">×</button></td></tr>';
    }).join('');
  }

  function joonistaKeemia() {
    var h = '<thead><tr><th>Keemia</th><th>Täis</th><th>Hoiupinge</th><th>Maanduda</th></tr></thead><tbody>';
    ['lipo', 'lihv', 'liion'].forEach(function (k) {
      var x = F.KEEMIA[k];
      h += '<tr><td>' + x.nimi + '</td><td>' + nr(x.tais, 2) + ' V</td><td>' + nr(x.hoiu, 2) + ' V</td><td>' + nr(x.maandu, 2) + ' V</td></tr>';
    });
    el('pa-keemia').innerHTML = h + '</tbody>';
  }

  /* ---------- 2. Whoopi lennukatse ---------- */
  var LENNU_VALJAD = ['markus', 'mah', 'juurde', 'min', 's', 'tagasi'];
  function lend() {
    var L = o.lennud[o.lend];
    if (!L) L = o.lennud[o.lend] = { markus: '', mah: '720', juurde: '', min: '', s: '', tagasi: '' };
    return L;
  }
  function lArv(v) { var x = DL.loe(v); return isNaN(x) ? null : x; }
  function sekundid(L) {
    var m = lArv(L.min), s = lArv(L.s);
    if (m === null && s === null) return null;
    var t = (m || 0) * 60 + (s || 0);
    return t > 0 ? t : null;
  }
  function mahutavus(L) { var c = lArv(L.mah); return c && c > 0 ? c : null; }
  function vool(L) {
    var q = lArv(L.tagasi), t = sekundid(L);
    return q === null || t === null ? null : F.lennuVool(q, t);
  }
  function lennuKontekst() { return 'Whoopi lend ' + o.lend; }

  function vormiLend() {
    var L = lend();
    el('pa-lend').value = String(o.lend);
    LENNU_VALJAD.forEach(function (k) { el('pa-l-' + k).value = L[k]; });
    uuendaLennuaeg();
  }
  function uuendaLennuaeg() {
    var t = sekundid(lend()), p = el('pa-lend-aeg');
    if (t === null) { p.textContent = ''; return; }
    var m = Math.floor(t / 60), s = t - m * 60;
    p.textContent = 'Mõõdetud lennuaeg: ' + m + ' min ' + nr(s, s % 1 ? 1 : 0) + ' s';
  }
  function nulliLend() { Object.keys(W).forEach(function (n) { W[n].nulli(); }); }

  /* ---------- käivitus ---------- */
  function alusta() {
    o = DL.olek.paris || (DL.olek.paris = vaikimisi());
    var d = vaikimisi();
    Object.keys(d).forEach(function (k) { if (o[k] === undefined || o[k] === null) o[k] = d[k]; });
    if (!Array.isArray(o.pinged)) o.pinged = [];
    if (!F.KOOLI_AKUD.some(function (x) { return x.id === o.id; })) o.id = d.id;

    var valik = el('pa-aku');
    F.KOOLI_AKUD.forEach(function (a) { valik.add(new Option(a.nimi, a.id)); });
    valik.addEventListener('change', function () { o.id = valik.value; akuMuutus(); });

    el('pa-nr').addEventListener('input', function () { mustand().nr = el('pa-nr').value.slice(0, 30); korduv = ''; DL.salvesta(); });
    /* Numbri muutus: elementide lahtreid uuesti ei joonista (fookus jääks muidu kaduma, kui õpilane klõpsab kohe elemendi lahtrisse),
       ainult kontrollid algseisu, et need loeksid uue numbri konteksti. */
    el('pa-nr').addEventListener('change', function () { mustand().nr = el('pa-nr').value.slice(0, 30); el('pa-teade').textContent = ''; nulliPinged(); DL.salvesta(); });

    var host = el('pa-elemendid');
    host.addEventListener('input', function (e) {
      var i = e.target.getAttribute('data-el');
      if (i === null) return;
      mustand().pinged[Number(i)] = e.target.value.slice(0, 12);
      korduv = '';
      uuendaSeis(); DL.salvesta();
    });
    host.addEventListener('change', function (e) { if (e.target.getAttribute('data-el') !== null) nulliPinged(); });

    el('pa-salvesta').addEventListener('click', salvestaMootmine);
    el('pa-tabel').addEventListener('click', function (e) {
      var n = e.target.closest('[data-kustuta]');
      if (!n) return;
      o.pinged.splice(Number(n.getAttribute('data-kustuta')), 1);
      DL.salvesta(); joonistaTabel();
      el('pa-teade').textContent = '';
    });

    var y = el('pa-ylesanded');
    var puudu = 'Kirjuta enne kõigi elementide pinged.';
    function pinged() { return arvud(mustand().pinged).map(function (u) { return nr(Number(u), 2); }); }
    function lah(q) { return DL.nrl(q / 1000) + ' Ah'; }
    K.kokku = DL.kontroll(y, { kysimus: 'Aku pinge kokku', yhik: 'V', koht: 2, rel: 0, abs: 0.006, kontekst: akuKontekst, puudub: puudu,
      oige: function () { var m = mootmine(); return m ? m.kokku : null; },
      lahendus: function () { var m = mootmine(); return ['U = U₁ + U₂ + … (kõik elemendid)', pinged().join(' + ') + ' = <b>' + nr(m.kokku, 2) + ' V</b>',
        'Miks: aku elemendid on jadamisi, nende pinged liituvad.']; },
      vihje: 'Liida kõigi elementide pinged kokku.' });
    K.kesk = DL.kontroll(y, { kysimus: 'Keskmine elemendi pinge', yhik: 'V', koht: 2, rel: 0, abs: 0.006, kontekst: akuKontekst, puudub: puudu,
      oige: function () { var m = mootmine(); return m ? m.keskmine : null; },
      lahendus: function () { var m = mootmine(); return ['U kesk = U kokku ÷ elementide arv', nr(m.kokku, 2) + ' V ÷ ' + m.n + ' = <b>' + nr(m.keskmine, 2) + ' V</b>',
        'Miks: ühe elemendi pinge järgi saab aku seisu võrrelda lehe 1 skaalaga (täis, hoiupinge, tühi), sõltumata sellest, mitu elementi akus on.']; },
      vihje: 'Jaga aku pinge kokku elementide arvuga.' });
    K.vahe = DL.kontroll(y, { kysimus: 'Suurim vahe elementide vahel', yhik: 'mV', koht: 0, rel: 0, abs: 0.6, kontekst: akuKontekst, puudub: puudu,
      oige: function () { var m = mootmine(); return m ? m.vahe_mV : null; },
      lahendus: function () { var m = mootmine(); return ['vahe = (suurim − väikseim) × 1000', '(' + nr(m.max, 2) + ' − ' + nr(m.min, 2) + ') V × 1000 = <b>' + nr(m.vahe_mV, 0) + ' mV</b>',
        'Miks: elemendid peaksid olema sama pingega. Suur vahe tähendab, et aku on balansseerimata või üks element on nõrk. Laadija balansijuhe ühtlustab elemente.']; },
      vihje: 'Suurim pinge miinus väikseim, siis korda 1000.' });
    K.puudu = DL.kontroll(y, { kysimus: 'Mitu volti puudub akul täis laadimisest?', yhik: 'V', koht: 2, rel: 0, abs: 0.012, kontekst: akuKontekst, puudub: puudu,
      oige: function () { var m = mootmine(), a = aku(); return m ? a.S * F.KEEMIA[a.keemia].tais - m.kokku : null; },
      lahendus: function () { var m = mootmine(), a = aku(), t = F.KEEMIA[a.keemia].tais; return ['puudu = S × täis elemendi pinge − U kokku',
        a.S + ' × ' + nr(t, 2) + ' V − ' + nr(m.kokku, 2) + ' V = ' + nr(a.S * t, 2) + ' − ' + nr(m.kokku, 2) + ' = <b>' + nr(a.S * t - m.kokku, 2) + ' V</b>',
        'Miks: täis ' + F.KEEMIA[a.keemia].nimi + ' element on ' + nr(t, 2) + ' V. Täis aku pinge on elementide arv × ' + nr(t, 2) + ' V.']; },
      vihje: 'Täis element: LiPo ja Li-ion 4,20 V, LiHV 4,35 V. Korruta elementide arvuga.' });

    var lv = el('pa-lend');
    lv.addEventListener('change', function () { o.lend = Number(lv.value) || 1; vormiLend(); nulliLend(); DL.salvesta(); });
    LENNU_VALJAD.forEach(function (k) {
      var v = el('pa-l-' + k);
      v.addEventListener('input', function () { lend()[k] = v.value.slice(0, k === 'markus' ? 60 : 12); uuendaLennuaeg(); DL.salvesta(); });
      v.addEventListener('change', function () { if (k !== 'markus') nulliLend(); });
    });

    var ly = el('pa-lend-ylesanded');
    W.juurde = DL.kontroll(ly, { kysimus: 'Mitu protsenti mahutavusest laeti enne lendu juurde?', yhik: '%', koht: 0, rel: 0, abs: 0.6, kontekst: lennuKontekst,
      oige: function () { var L = lend(), c = mahutavus(L), q = lArv(L.juurde); return c === null || q === null ? null : q / c * 100; },
      puudub: function () { return mahutavus(lend()) === null ? 'Kirjuta enne aku mahutavus.' : 'Kirjuta enne, mitu mAh laeti enne lendu juurde.'; },
      lahendus: function () { var L = lend(), c = mahutavus(L), q = lArv(L.juurde); return ['% = juurde laetud mAh ÷ mahutavus × 100',
        nr(q, 0) + ' ÷ ' + nr(c, 0) + ' × 100 = <b>' + nr(q / c * 100, 0) + ' %</b>',
        'Miks: näitab, kui palju akust oli enne lendu puudu. Ideaalis alustatakse täis akuga (0 %).']; },
      vihje: 'Juurde laetud mAh ÷ aku mahutavus × 100.' });
    W.vool = DL.kontroll(ly, { kysimus: 'Keskmine vool lennul', yhik: 'A', koht: 2, rel: 0.02, kontekst: lennuKontekst,
      oige: function () { return vool(lend()); },
      puudub: function () { return sekundid(lend()) === null ? 'Kirjuta enne lennuaeg.' : 'Kirjuta enne, mitu mAh laeti pärast lendu tagasi.'; },
      lahendus: function () { var L = lend(), q = lArv(L.tagasi), t = sekundid(L); return ['I = Q ÷ t (Q amprit-tundides, t tundides)',
        'Q = ' + nr(q, 0) + ' mAh = ' + lah(q) + ' · t = ' + nr(t, 0) + ' s = ' + nr(t, 0) + ' ÷ 3600 = ' + nr(t / 3600, 4) + ' h',
        lah(q) + ' ÷ ' + nr(t / 3600, 4) + ' h = <b>' + nr(vool(L), 2) + ' A</b>',
        'Miks: pärast lendu akusse tagasi laetud mAh = lennul kulunud laeng. Laeng jagatud ajaga on keskmine vool.']; },
      vihje: 'I = Q ÷ t. Q ampertundides (mAh ÷ 1000), aeg tundides (sekundid ÷ 3600).' });
    W.kasutas = DL.kontroll(ly, { kysimus: 'Mitu protsenti mahutavusest lend ära kasutas?', yhik: '%', koht: 0, rel: 0, abs: 0.6, kontekst: lennuKontekst,
      oige: function () { var L = lend(), c = mahutavus(L), q = lArv(L.tagasi); return c === null || q === null ? null : q / c * 100; },
      puudub: function () { return mahutavus(lend()) === null ? 'Kirjuta enne aku mahutavus.' : 'Kirjuta enne, mitu mAh laeti pärast lendu tagasi.'; },
      lahendus: function () { var L = lend(), c = mahutavus(L), q = lArv(L.tagasi); return ['% = tagasi laetud mAh ÷ mahutavus × 100',
        nr(q, 0) + ' ÷ ' + nr(c, 0) + ' × 100 = <b>' + nr(q / c * 100, 0) + ' %</b>',
        'Miks: nii palju akust lend ära kasutas. Üle 80 % kasutamine kulutab akut ja pinge langeb lõpus kiiresti.']; },
      vihje: 'Tagasi laetud mAh ÷ aku mahutavus × 100.' });
    W.aeg = DL.kontroll(ly, { kysimus: 'Lennuaeg valemiga: 80 % akust ja mõõdetud vool', yhik: 'min', koht: 1, rel: 0.02, kontekst: lennuKontekst,
      oige: function () { var L = lend(), c = mahutavus(L), I = vool(L); return c === null || !(I > 0) ? null : F.lennuaeg(c, I); },
      puudub: function () { var L = lend(); return mahutavus(L) === null ? 'Kirjuta enne aku mahutavus.' : (sekundid(L) === null ? 'Kirjuta enne lennuaeg.' : 'Kirjuta enne, mitu mAh laeti pärast lendu tagasi.'); },
      lahendus: function () { var L = lend(), c = mahutavus(L), I = vool(L); return ['t = Q × 0,8 ÷ I × 60 (I = eelmise küsimuse keskmine vool)',
        lah(c) + ' × 0,8 ÷ ' + nr(I, 2) + ' A × 60 = <b>' + nr(F.lennuaeg(c, I), 1) + ' min</b>',
        'Miks: sama valem nagu lehel 1, aga vool on päris lennult mõõdetud. Võrdle mõõdetud lennuajaga: kui lend lõppes varem, langes pinge koormuse all piirini enne, kui 80 % akust oli kasutatud.']; },
      vihje: 't = Q × 0,8 ÷ I, siis tundidest minutiteks × 60.' });

    joonistaKeemia();
    joonistaTabel();
    vormiLend();
    akuMuutus();
    nulliLend();
  }

  return {
    alusta: alusta,
    kontekst: akuKontekst,
    aruanne: function () {
      var lennud = [];
      [1, 2, 3].forEach(function (n) {
        var L = o.lennud[n];
        if (!L) return;
        var on = ['juurde', 'min', 's', 'tagasi', 'markus'].some(function (k) { return String(L[k] || '').trim() !== ''; });
        if (!on) return;
        var t = sekundid(L);
        lennud.push({ lend: n, markus: L.markus, mah: L.mah, juurde: L.juurde, sekundid: t, tagasi: L.tagasi, vool: vool(L) });
      });
      return {
        pinged: o.pinged.map(function (r) {
          var d = reaAndmed(r);
          return { nimi: r.nimi, number: r.number, pinged: r.pinged, kokku: d.mm ? d.mm.kokku : null, keskmine: d.mm ? d.mm.keskmine : null,
            vahe_mV: d.mm ? d.mm.vahe_mV : null, seis: d.seis ? d.seis.lyhike : '' };
        }),
        lennud: lennud
      };
    }
  };
})());
