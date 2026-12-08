/* Droonilabor – leht 3: kaalumine (osade massid, võrdlus tootja andmetega, kogumass). */
DL.moodul('mass', (function () {
  'use strict';
  var el = DL.el, nr = DL.nr;
  var o;   // DL.olek.mass = { read: [{ nimi, tk, tootja, kaalutud, liik }] }

  /* Tootja massid: raam PT7 V3 andmelehelt (280 g), mootor 2808 juhendist (~58 g). Ülejäänu tuleb kaaluda. */
  function algne() {
    return [
      { nimi: 'Raam PT7 V3', tk: 1, tootja: 280, kaalutud: '', liik: 'osa' },
      { nimi: 'Mootor 2808', tk: 4, tootja: 58, kaalutud: '', liik: 'osa' },
      { nimi: 'Propeller 7×3,5×3', tk: 4, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Lennukontroller ja kiirusregulaator (ESC)', tk: 1, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Kaamera', tk: 1, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Videosaatja ja antenn', tk: 1, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Vastuvõtja ja antenn', tk: 1, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Akurihm, juhtmed ja muu', tk: 1, tootja: '', kaalutud: '', liik: 'osa' },
      { nimi: 'Aku A: PILOTIX 6S2P 8000 mAh Li-ion', tk: 1, tootja: '', kaalutud: '', liik: 'aku', aku: 'pilotix8000' },
      { nimi: 'Aku B: CNHL 6S 1400 mAh LiPo', tk: 1, tootja: '', kaalutud: '', liik: 'aku', aku: 'cnhl1400' }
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
