/* Droonilabor – ühised abivahendid: arvude vormindus, salvestatud olek, sakid, kontrollitavad vastused. */
var DL = (function () {
  'use strict';
  var F = Fyysika;
  var VOTI = 'droonilabor.v1';
  var olek = {};
  try { olek = JSON.parse(localStorage.getItem(VOTI) || '{}') || {}; } catch (e) { olek = {}; }

  var opetaja = /[?&]opetaja\b/.test(location.search);
  var moodulid = {};
  var jarjekord = [];
  var aktiivne = null;

  function salvesta() { try { localStorage.setItem(VOTI, JSON.stringify(olek)); } catch (e) { /* privaatne aken */ } }
  function el(id) { return document.getElementById(id); }

  /* Arv eesti kirjaviisis: koma kümnendkohana, pikkades arvudes tühik tuhandete vahel. */
  function nr(x, koht) {
    if (x === null || x === undefined || !isFinite(x)) return '–';
    var s = Math.abs(x).toFixed(koht || 0);
    var osad = s.split('.');
    var t = osad[0];
    if (t.length > 4) t = t.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    var miinus = x < 0 && Number(s) !== 0 ? '−' : '';
    return miinus + t + (osad[1] ? ',' + osad[1] : '');
  }

  /* Loeb kasutaja kirjutatud arvu: lubab koma ja punkti, tühikuid ja miinusmärki „−“. */
  function loe(s) {
    if (typeof s === 'number') return s;
    s = String(s === null || s === undefined ? '' : s).replace(/[\s ]/g, '').replace('−', '-').replace(',', '.');
    if (s === '' || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return Number(s);
  }

  function teg() { return F.stendiTegurid(olek.stend || 0); }

  function gauss() {
    var u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function juhuslik(loend) { return loend[Math.floor(Math.random() * loend.length)]; }

  /* Vastuste logi aruande (PDF) jaoks: iga „Kontrolli“ vajutus, millel on arvuline vastus. */
  var LOGI_MAX = 600;
  var kontrolle = 0;   // loomise järjekord = küsimuste järjekord lehel
  function logi(kirje) {
    if (!Array.isArray(olek.logi)) olek.logi = [];
    olek.logi.push(kirje);
    if (olek.logi.length > LOGI_MAX) olek.logi.splice(0, olek.logi.length - LOGI_MAX);
    salvesta();
  }

  /* Arv ilma lõpunullideta (0,720 → 0,72; 8,000 → 8): lahenduskäikude jaoks. */
  function nrl(x, koht) {
    var s = nr(x, koht === undefined ? 3 : koht);
    return s.indexOf(',') >= 0 ? s.replace(/0+$/, '').replace(/,$/, '') : s;
  }

  /* Kontrollitav vastus. o = { kysimus, yhik, oige(): arv | null, rel, abs, koht, vihje, puudub, kuiOige,
     kontekst (aruande rühm; vaikimisi lehe kontekst()), lisa (aruandes küsimuse järel sulgudes),
     lahendus(): [read] – ainult õpetaja vaates: valem, käik praeguste arvudega ja „Miks“ (rida „Miks: …“ läheb kursiivi) } */
  function kontroll(host, o) {
    var k = document.createElement('div');
    k.className = 'kontroll';
    k.innerHTML =
      '<div class="kysimus"></div>' +
      '<div class="rida"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Vastus">' +
      '<span class="yhik"></span><button type="button" class="nupp vaike">Kontrolli</button>' +
      '<span class="tulemus" aria-live="polite"></span><span class="opetaja peida"></span></div>' +
      '<div class="vihje peida"></div>' +
      (opetaja && o.lahendus ? '<details class="lahendus"><summary>Lahenduskäik</summary><div class="lk-sisu"></div></details>' : '');
    host.appendChild(k);
    var kys = k.querySelector('.kysimus'), sis = k.querySelector('input'), tul = k.querySelector('.tulemus');
    var vih = k.querySelector('.vihje'), opt = k.querySelector('.opetaja');
    k.querySelector('.yhik').textContent = o.yhik || '';
    var katseid = 0, loetud = false, minuNr = ++kontrolle;
    var leheEl = host.closest ? host.closest('section.leht') : null, leht = leheEl ? leheEl.id : '';

    function tekst(v) { return typeof v === 'function' ? v() : v; }
    var lk = k.querySelector('.lahendus');
    function lahendus() {
      if (!lk) return;
      var sisu = lk.querySelector('.lk-sisu'), read;
      try {
        var oige = o.oige();
        read = oige === null || !isFinite(oige) ? [tekst(o.puudub) || 'Andmeid on puudu.'] : o.lahendus();
      } catch (e) { read = ['Lahenduskäiku ei saanud praeguste andmetega arvutada.']; }
      sisu.innerHTML = (read || []).map(function (r) {
        var m = /^Miks: /.test(r);
        return '<p' + (m ? ' class="lk-miks"' : '') + '>' + r + '</p>';
      }).join('');
    }
    if (lk) lk.addEventListener('toggle', function () { if (lk.open) lahendus(); });
    function varskenda() {
      kys.textContent = tekst(o.kysimus) || '';
      if (opetaja) {
        var oige = o.oige();
        opt.classList.remove('peida');
        opt.textContent = 'õige: ' + (oige === null || !isFinite(oige) ? '–' : nr(oige, o.koht === undefined ? 2 : o.koht));
        lahendus();
      }
    }
    function kontStr() { return o.kontekst !== undefined ? tekst(o.kontekst) : (moodulid[leht] && moodulid[leht].kontekst ? moodulid[leht].kontekst() : ''); }
    function kysStr() { var lisa = tekst(o.lisa); return (tekst(o.kysimus) || '') + (lisa ? ' (' + lisa + ')' : ''); }
    function lubatud(oige) { return Math.max(o.abs || 0, (o.rel === undefined ? 0.02 : o.rel) * Math.abs(oige)); }
    /* Sama seade (leht, kontekst, küsimus) uuesti ees: näita logist esimest õiget vastust, kui see on ka praegu õige.
       Nii ei kao vastused lahtritest, kui õpilane vahetab aku ja tuleb tagasi või laeb lehe uuesti. Logisse uut kirjet ei tule.
       Stendi numbrit ei võrrelda: kui vastus sõltub stendist, kontrollib seda praeguse õige vastusega võrdlemine. */
    function taasta() {
      var logiR = Array.isArray(olek.logi) ? olek.logi : [];
      if (!logiR.length) return;
      var oige = o.oige();
      if (oige === null || !isFinite(oige)) return;
      var kont = kontStr(), kk = kysStr();
      for (var i = 0; i < logiR.length; i++) {
        var r = logiR[i];
        if (!r.ok || r.leht !== leht || r.kont !== kont || r.k !== kk) continue;
        var x = loe(r.v);
        if (isNaN(x) || Math.abs(x - oige) > lubatud(oige)) continue;
        sis.value = r.v; k.classList.add('oige'); tul.textContent = '✓ Õige';
        loetud = true; if (o.kuiOige) o.kuiOige();
        return;
      }
    }
    function nulli() {
      k.classList.remove('oige', 'vale');
      sis.value = ''; tul.textContent = ''; vih.classList.add('peida'); katseid = 0; loetud = false;
      varskenda();
      taasta();
    }
    function hinda() {
      var oige = o.oige();
      k.classList.remove('oige', 'vale');
      vih.classList.add('peida');
      if (oige === null || !isFinite(oige)) { tul.textContent = tekst(o.puudub) || 'Andmeid on puudu.'; return; }
      var x = loe(sis.value);
      if (isNaN(x)) { tul.textContent = 'Kirjuta vastus arvuna.'; return; }
      var tol = lubatud(oige);
      logi({
        t: Date.now(), n: minuNr, leht: leht, s: olek.stend || 0,
        kont: kontStr(), k: kysStr(), v: String(sis.value).trim().slice(0, 40), y: o.yhik || '',
        ok: Math.abs(x - oige) <= tol
      });
      if (Math.abs(x - oige) <= tol) {
        k.classList.add('oige');
        tul.textContent = '✓ Õige';
        if (!loetud) { loetud = true; if (o.kuiOige) o.kuiOige(); }
        return;
      }
      katseid++;
      k.classList.add('vale');
      tul.textContent = '✗ Ei klapi';
      var yhikuviga = oige !== 0 && (Math.abs(x / 1000 - oige) <= tol || Math.abs(x * 1000 - oige) <= tol);
      if (yhikuviga) {
        vih.textContent = 'Arv on õige, aga 1000 korda vale suurusega. Kontrolli ühikuid: mAh ja Ah, g ja kg, Ω ja mΩ.';
        vih.classList.remove('peida');
      } else if (katseid >= 2 && o.vihje) {
        vih.textContent = 'Vihje: ' + tekst(o.vihje);
        vih.classList.remove('peida');
      }
    }
    k.querySelector('button').addEventListener('click', hinda);
    sis.addEventListener('keydown', function (e) { if (e.key === 'Enter') hinda(); });
    varskenda();
    return { nulli: nulli, varskenda: varskenda, hinda: hinda, el: k, sisend: sis };
  }

  /* Teksti kopeerimine lõikelauale (varuvariant vanematele brauseritele ja file:// lehele). */
  function kopeeri(tekst) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(tekst);
    return new Promise(function (ok, viga) {
      var t = document.createElement('textarea');
      t.value = tekst; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy') ? ok() : viga(); } catch (e) { viga(e); }
      document.body.removeChild(t);
    });
  }

  function moodul(nimi, m) { moodulid[nimi] = m; jarjekord.push(nimi); api[nimi] = m; }

  function naitaLehte(id) {
    if (!moodulid[id]) id = jarjekord[0];
    if (aktiivne === id) return;
    if (aktiivne && moodulid[aktiivne].peida) moodulid[aktiivne].peida();
    aktiivne = id;
    jarjekord.forEach(function (n) { el(n).classList.toggle('aktiivne', n === id); });
    Array.prototype.forEach.call(document.querySelectorAll('#sakid a'), function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('aktiivne', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (moodulid[id].naita) moodulid[id].naita();
    window.scrollTo(0, 0);
  }

  function kaivita() {
    var sn = el('stend-nr');
    sn.value = olek.stend || 0;
    sn.addEventListener('change', function () {
      var v = Math.round(loe(sn.value));
      if (isNaN(v)) v = 0;
      v = F.piira(v, 0, 99);
      sn.value = v; olek.stend = v; salvesta();
      jarjekord.forEach(function (n) { if (moodulid[n].stendMuutus) moodulid[n].stendMuutus(); });
    });
    if (opetaja) {
      var m = document.createElement('span');
      m.className = 'opetaja'; m.textContent = 'Õpetaja vaade';
      document.querySelector('.pais-sees').appendChild(m);
    }
    jarjekord.forEach(function (n) { if (moodulid[n].alusta) moodulid[n].alusta(); });
    window.addEventListener('hashchange', function () { naitaLehte(location.hash.slice(1)); });
    naitaLehte(location.hash.slice(1));
  }

  var api = {
    olek: olek, salvesta: salvesta, el: el, nr: nr, loe: loe, teg: teg, gauss: gauss, juhuslik: juhuslik,
    nrl: nrl, kontroll: kontroll, kopeeri: kopeeri, moodul: moodul, kaivita: kaivita, naitaLehte: naitaLehte,
    opetaja: opetaja, aktiivne: function () { return aktiivne; }
  };
  return api;
})();
