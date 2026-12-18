/* Droonilabor – „Minu vastused“: kõik kontrollitud vastused, mõõteprotokoll ja kaalumistabel ühel lehel.
   PDF tehakse brauseri printimisega (Prindi → Salvesta PDF-ina), lisateeke ei ole vaja. */
(function () {
  'use strict';
  var el = DL.el, nr = DL.nr;
  var LEHED = [['aku', '1 · Aku'], ['paris', '2 · Päris akud'], ['stend', '3 · Tõukejõustend'], ['mass', '4 · Kaalumine'], ['lend', '5 · Hõljumine'], ['tasakaal', '6 · Raskuskese'], ['valik', '7 · Valik']];
  var vanaPealkiri = document.title;

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function kuupaev(t, kell) {
    var d = new Date(t);
    var s = d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear();
    return kell ? s + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) : s;
  }
  function oma(v) { var x = DL.loe(v); return isNaN(x) ? esc(v) : nr(x, String(v).split(/[.,]/)[1] ? String(v).split(/[.,]/)[1].length : 0); }
  function mark(ok) { return ok === 'oige' ? ' <span class="ar-ok">✓</span>' : ok === 'vale' ? ' <span class="ar-vale">✗</span>' : ''; }

  /* Rühmad: leht → kontekst + stend → küsimused (iga küsimuse kohta: vastus, kas õige, mitu katset). */
  function ryhmad() {
    var logi = Array.isArray(DL.olek.logi) ? DL.olek.logi : [];
    var lehed = {};
    logi.forEach(function (r) {
      var L = lehed[r.leht] || (lehed[r.leht] = { jrk: [], g: {} });
      var gk = r.kont + '\u0001' + r.s;
      var g = L.g[gk];
      if (!g) { g = L.g[gk] = { kont: r.kont, s: r.s, jrk: [], k: {} }; L.jrk.push(gk); }
      var q = g.k[r.k];
      if (!q) { q = g.k[r.k] = { k: r.k, n: r.n || 0, katseid: 0, oige: null, viimane: null }; g.jrk.push(r.k); }
      q.katseid++;
      q.viimane = r;
      if (r.ok && !q.oige) { q.oige = r; q.mitmes = q.katseid; }
    });
    return lehed;
  }

  function kysimusteTabel(g) {
    g.jrk.sort(function (a, b) { return g.k[a].n - g.k[b].n; });
    var h = '<table class="ar-tabel"><thead><tr><th>Küsimus</th><th class="ar-arv">Sinu vastus</th><th>Tulemus</th></tr></thead><tbody>';
    g.jrk.forEach(function (key) {
      var q = g.k[key], r = q.oige || q.viimane;
      var tul = q.oige
        ? '<span class="ar-ok">✓ õige</span>' + (q.mitmes > 1 ? ' (' + q.mitmes + '. katsel)' : '')
        : '<span class="ar-vale">✗ ei klapi</span>' + ' (' + q.katseid + (q.katseid === 1 ? ' katse' : ' katset') + ')';
      h += '<tr><td>' + esc(q.k) + '</td><td class="ar-arv">' + esc(r.v) + (r.y ? ' ' + esc(r.y) : '') + '</td><td>' + tul + '</td></tr>';
    });
    return h + '</tbody></table>';
  }

  function protokoll() {
    var read = DL.stend && DL.stend.aruanne ? DL.stend.aruanne() : [];
    if (!read.length) return '';
    var h = '<h3>Mõõteprotokoll</h3><table class="ar-tabel ar-protokoll"><thead><tr><th>Nr</th><th>Stend</th><th>Gaas %</th><th>U (V)</th><th>I (A)</th>' +
      '<th>F (g)</th><th>n (p/min)</th><th>P (W)</th><th>F/P (g/W)</th></tr></thead><tbody>';
    read.forEach(function (r) {
      h += '<tr><td>' + r.nr + '</td><td>' + r.stend + '</td><td>' + nr(r.gaas, 0) + '</td><td>' + nr(r.U, 2) + '</td><td>' + nr(r.I, 2) + '</td><td>' + nr(r.F, 0) +
        '</td><td>' + nr(r.rpm, 0) + '</td><td>' + (r.P === '' ? '' : oma(r.P)) + mark(r.okP) + '</td><td>' + (r.S === '' ? '' : oma(r.S)) + mark(r.okS) + '</td></tr>';
    });
    return h + '</tbody></table><p class="ar-markus">P ja F/P arvutas õpilane ise; ✓ ja ✗ näitavad, kas leht luges arvutuse õigeks.</p>';
  }

  function kaalumineWhoop() {
    var read = DL.mass && DL.mass.aruanneWhoop ? DL.mass.aruanneWhoop() : [];
    if (!read.some(function (r) { return String(r.kaalutud).trim() !== ''; })) return '';
    var h = '<h3>Whoopi kaalumine</h3><table class="ar-tabel"><thead><tr><th>Osa</th><th class="ar-arv">Tootja g</th><th class="ar-arv">Kaalutud g</th><th class="ar-arv">Erinevus</th></tr></thead><tbody>';
    read.forEach(function (r) {
      h += '<tr><td>' + esc(r.nimi) + '</td><td class="ar-arv">' + (r.tootja === null ? '–' : nr(r.tootja, String(r.tootja).split('.')[1] ? String(r.tootja).split('.')[1].length : 0)) +
        '</td><td class="ar-arv">' + oma(r.kaalutud) + '</td><td class="ar-arv">' + esc(r.erinevus) + '</td></tr>';
    });
    return h + '</tbody></table>';
  }

  function kaalumine() {
    var a = DL.mass && DL.mass.aruanne ? DL.mass.aruanne() : null;
    if (!a || !a.kokku.kaalutud) return '';
    var h = '<table class="ar-tabel"><thead><tr><th>Osa</th><th class="ar-arv">Tükke</th><th class="ar-arv">Tootja g/tk</th><th class="ar-arv">Kaalutud g/tk</th>' +
      '<th class="ar-arv">Kokku g</th><th class="ar-arv">Erinevus</th></tr></thead><tbody>';
    a.read.forEach(function (r) {
      if (r.kokku === null && String(r.kaalutud).trim() === '') return;   // tühi rida: ei kaalutud, tootja massi ei ole
      h += '<tr><td>' + esc(r.nimi) + '</td><td class="ar-arv">' + esc(r.tk) + '</td><td class="ar-arv">' + oma(r.tootja) + '</td><td class="ar-arv">' + oma(r.kaalutud) +
        '</td><td class="ar-arv">' + (r.kokku === null ? '–' : nr(r.kokku, 1)) + '</td><td class="ar-arv">' + esc(r.erinevus) + '</td></tr>';
    });
    var k = a.kokku;
    function akuga(id) { return k.akud[id] === null || k.akud[id] === undefined ? '–' : nr(k.kere + k.akud[id], 1); }
    h += '<tr class="ar-summa"><td colspan="4">Droon ilma akuta</td><td class="ar-arv">' + nr(k.kere, 1) + '</td><td></td></tr>' +
      '<tr class="ar-summa"><td colspan="4">Lennumass akuga A</td><td class="ar-arv">' + akuga('pilotix8000') + '</td><td></td></tr>' +
      '<tr class="ar-summa"><td colspan="4">Lennumass akuga B</td><td class="ar-arv">' + akuga('cnhl1400') + '</td><td></td></tr></tbody></table>' +
      (k.puudu ? '<p class="ar-markus">' + k.puudu + ' osal ei ole massi; need ei ole kogumassis.</p>' : '');
    return h;
  }

  function parisAkud() {
    var a = DL.paris && DL.paris.aruanne ? DL.paris.aruanne() : null;
    if (!a) return '';
    var h = '';
    if (a.pinged.length) {
      h += '<h3>Mõõdetud pinged</h3><table class="ar-tabel"><thead><tr><th>Aku</th><th>Elementide pinged (V)</th><th class="ar-arv">Kokku V</th>' +
        '<th class="ar-arv">Keskmine V</th><th class="ar-arv">Vahe mV</th><th>Seis</th></tr></thead><tbody>';
      a.pinged.forEach(function (r) {
        h += '<tr><td>' + esc(r.nimi) + (r.number ? ' nr ' + esc(r.number) : '') + '</td><td>' + r.pinged.map(function (u) { return nr(u, 2); }).join(' · ') +
          '</td><td class="ar-arv">' + nr(r.kokku, 2) + '</td><td class="ar-arv">' + nr(r.keskmine, 2) + '</td><td class="ar-arv">' + nr(r.vahe_mV, 0) + '</td><td>' + esc(r.seis) + '</td></tr>';
      });
      h += '</tbody></table><p class="ar-markus">Pinged on õpilase loetud laadija ekraanilt.</p>';
    }
    if (a.lennud.length) {
      h += '<h3>Lennukatsed</h3><table class="ar-tabel"><thead><tr><th>Lend</th><th>Märkus</th><th class="ar-arv">Mahutavus mAh</th><th class="ar-arv">Enne lendu juurde mAh</th>' +
        '<th class="ar-arv">Lennuaeg</th><th class="ar-arv">Pärast lendu tagasi mAh</th></tr></thead><tbody>';
      a.lennud.forEach(function (L) {
        var aeg = '–';
        if (L.sekundid !== null) {
          var m = Math.floor(L.sekundid / 60), s = L.sekundid - m * 60;
          aeg = m + ':' + (s < 10 ? '0' : '') + nr(s, s % 1 ? 1 : 0);
        }
        h += '<tr><td>' + L.lend + '</td><td>' + esc(L.markus) + '</td><td class="ar-arv">' + oma(L.mah) + '</td><td class="ar-arv">' + oma(L.juurde) +
          '</td><td class="ar-arv">' + aeg + '</td><td class="ar-arv">' + oma(L.tagasi) + '</td></tr>';
      });
      h += '</tbody></table>';
    }
    return h;
  }

  function koosta() {
    var lehed = ryhmad(), keha = '', oigeid = 0, kokku = 0;
    LEHED.forEach(function (lp) {
      var id = lp[0], L = lehed[id], osa = '';
      if (L) {
        L.jrk.forEach(function (gk) {
          var g = L.g[gk];
          g.jrk.forEach(function (k) { kokku++; if (g.k[k].oige) oigeid++; });
          var pealkiri = (g.kont || 'Ülesanded') + (id === 'mass' || id === 'paris' ? '' : ' · stend ' + g.s);
          osa += '<h3>' + esc(pealkiri) + '</h3>' + kysimusteTabel(g);
        });
      }
      if (id === 'stend') osa += protokoll();
      if (id === 'mass') osa += kaalumineWhoop() + kaalumine();
      if (id === 'paris') osa += parisAkud();
      if (osa) keha += '<section class="ar-leht"><h2>' + lp[1] + '</h2>' + osa + '</section>';
    });
    var nimi = (DL.olek.nimi || '').trim();
    el('aruanne-sisu').innerHTML =
      '<h1>Droonilabor · minu vastused</h1>' +
      '<dl class="ar-pais"><div><dt>Nimi</dt><dd>' + (nimi ? esc(nimi) : '<span class="ar-tyhi">kirjuta nimi üles</span>') + '</dd></div>' +
      '<div><dt>Stend nr</dt><dd>' + (DL.olek.stend || 0) + '</dd></div>' +
      '<div><dt>Kuupäev</dt><dd>' + kuupaev(Date.now(), true) + '</dd></div>' +
      '<div><dt>Kontrollitud</dt><dd>' + kokku + ' vastust, neist õigeid ' + oigeid + '</dd></div></dl>' +
      (keha || '<p class="teade">Sul ei ole veel ühtegi kontrollitud vastust. Kirjuta laboris vastus ja vajuta „Kontrolli“. ' +
        'Kui tegid töö varem ja salvestasid PDF-i, too vastused tagasi nupuga „Laadi varem salvestatud PDF“.</p>') +
      '<p class="ar-markus">Iga küsimuse juures on sinu õige vastus; kui õiget ei olnud, siis viimane katse. ' +
      'Vastused on salvestatud ainult selles brauseris. mitokafander.github.io/droonilabor</p>' +
      '<p class="ar-markus">Kui brauser kustutab sinu vastused, saad need tagasi: laadi see PDF laboris („Minu vastused (PDF)“ → „Laadi varem salvestatud PDF“) ' +
      'või klõpsa PDF-is lingil <a id="ar-taasta" href="' + baas() + '">Taasta vastused laboris</a>.</p>';
    taasteLink();
  }
  function baas() { return location.origin + location.pathname; }
  /* Taastekood läheb lingi aadressi: nii on see PDF-i failis alles ja selle saab laborisse tagasi laadida. */
  function taasteLink() {
    return DL.taastekood().then(function (k) {
      var a = el('ar-taasta');
      if (a) a.href = baas() + '?pdf=1#taasta=' + k;   // ?pdf=1: teine aadress kui praegune leht, muidu teeb Chrome PDF-i sisese viite ja kood kaob
    }, function () { /* vana brauser: link jääb ilma koodita */ });
  }

  function ava() {
    el('aruanne-nimi').value = DL.olek.nimi || '';
    koosta();
    document.body.classList.add('aruanne-vaade');
    el('aruanne').classList.remove('peida');
    window.scrollTo(0, 0);
  }
  function sulge() {
    document.body.classList.remove('aruanne-vaade');
    el('aruanne').classList.add('peida');
  }

  el('aruanne-nupp').addEventListener('click', ava);
  window.addEventListener('hashchange', sulge);   // logo või sakk viib laborisse tagasi
  el('stend-nr').addEventListener('change', function () { if (document.body.classList.contains('aruanne-vaade')) koosta(); });
  el('aruanne-tagasi').addEventListener('click', sulge);
  el('aruanne-nimi').addEventListener('input', function () {
    DL.olek.nimi = el('aruanne-nimi').value.slice(0, 80);
    if (DL.olek.nimi.trim()) el('aruanne-teade').textContent = '';
    DL.salvesta(); koosta();
  });
  el('aruanne-prindi').addEventListener('click', function () {
    var nimi = (DL.olek.nimi || '').trim();
    if (!nimi) { el('aruanne-nimi').focus(); el('aruanne-teade').textContent = 'Kirjuta enne nimi.'; return; }
    el('aruanne-teade').textContent = '';
    koosta();
    taasteLink().then(function () {                 // oota, kuni taastekood on lingis, siis prindi
      document.title = 'Droonilabor - ' + nimi + ' - ' + kuupaev(Date.now(), false);   // PDF-i failinimi
      window.print();
    });
  });
  el('aruanne-laadi').addEventListener('change', function () {
    var f = this.files && this.files[0], teade = el('aruanne-teade');
    this.value = '';
    if (!f) return;
    teade.textContent = '';
    f.arrayBuffer().then(function (buf) {
      var b = new Uint8Array(buf), s = '';
      for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      var m = DL.KOODI_MUSTER.exec(s);
      if (!m) throw new Error('kood puudub');
      return DL.loeTaastekood(m[1]);
    }).then(function (uus) {
      if (!DL.kinnitaImport()) return;
      DL.impordi(uus);
      location.reload();
    }).catch(function (e) {
      teade.textContent = e && e.message === 'kood puudub'
        ? 'Selles PDF-is ei ole taastekoodi. Laadida saab PDF-i, mis on tehtud siin nupuga „Salvesta PDF-ina“ ja printimise aknas sihtkohaga „Salvesta PDF-ina“ (alates 18.12.2026).'
        : 'PDF-i ei õnnestunud lugeda.';
    });
  });
  window.addEventListener('afterprint', function () { document.title = vanaPealkiri; });
  el('aruanne-kustuta').addEventListener('click', function () {
    var n = Array.isArray(DL.olek.logi) ? DL.olek.logi.length : 0;
    if (!n || !window.confirm('Kustutan kõik ' + n + ' kontrollitud vastust? Mõõteprotokoll, kaalumistabel ja päris akude mõõtmised jäävad alles.')) return;
    DL.olek.logi = []; DL.salvesta(); koosta();
  });
})();
