/* Droonilabor – leht 1: aku (ehitus, silt, pinge koormuse all, harjutusülesanded). */
DL.moodul('aku', (function () {
  'use strict';
  var F = Fyysika, el = DL.el, nr = DL.nr;
  var o;                 // DL.olek.aku
  var K = {};            // kontrollitavad vastused
  var lahti = { u: false, e: false };   // kas sildi tühjad lahtrid on juba arvutatud
  var harj = null, skoor = 0;

  function vaikimisi() {
    return { id: 'pilotix8000', S: 6, P: 2, mah: 4000, C: 10, keemia: 'liion', uel: 3.70, vool: 15, koormus: 0 };
  }
  function pakk() { return F.pakk(o.S, o.P, o.mah, o.C || null, o.keemia); }
  function keemia() { return F.KEEMIA[o.keemia]; }
  function sisetakistus() { return pakk().R_mudel * DL.teg().kR; }             // Ω
  function koormusMax() {
    var p = pakk();
    var m = p.I_max ? Math.ceil(p.I_max * 1.25) : Math.ceil(40 * p.Q_mAh / 1000);
    return F.piira(m, 10, 250);
  }
  function ah() { return DL.nrl(pakk().Q_mAh / 1000) + ' Ah'; }
  function qRida() { var p = pakk(); return 'Q = ' + (o.P > 1 ? o.P + ' × ' + nr(o.mah, 0) + ' mAh = ' : '') + nr(p.Q_mAh, 0) + ' mAh = ' + ah(); }
  function koormusNait() {          // sama arvutus mis joonistaKoormus(): näidikul on U kahe komakohaga
    var I = o.koormus > 0 ? o.koormus : soojusVool(), U0 = o.S * o.uel, R = sisetakistus();
    return { I: I, U0: U0, U: F.klemmipinge(U0, I, R), R: R, liugurNullis: !(o.koormus > 0) };
  }
  function soojusVool() {                                                      // ümmargune vool soojuse ülesande jaoks
    var m = koormusMax() * 0.5;
    return m >= 20 ? Math.round(m / 10) * 10 : Math.max(2, Math.round(m / 2) * 2);
  }

  /* ---------- joonised ---------- */
  function joonistaPakk() {
    var k = keemia(), S = o.S, P = o.P;
    var W = 640, vahe = 16, serv = 44;
    var cw = Math.min(84, (W - 2 * serv - (S - 1) * vahe) / S);
    var kokkuW = S * cw + (S - 1) * vahe;
    var x0 = (W - kokkuW) / 2, y0 = 34, korgus = 160;
    var ch = (korgus - (P - 1) * 8) / P;
    var osa = F.piira((o.uel - k.min) / (k.tais - k.min), 0, 1);
    var varv = o.uel <= k.min + 0.02 ? '#b3261e' : (o.uel <= k.maandu ? '#d9822b' : '#2e9e4f');
    var h = '';
    // jadaühenduse juhe läbi kõigi rühmade
    h += '<line x1="' + (x0 - 26) + '" y1="' + (y0 + korgus / 2) + '" x2="' + (x0 + kokkuW + 26) + '" y2="' + (y0 + korgus / 2) + '" stroke="#191919" stroke-width="3"/>';
    for (var s = 0; s < S; s++) {
      var x = x0 + s * (cw + vahe);
      if (P > 1) h += '<rect x="' + (x - 5) + '" y="' + (y0 - 5) + '" width="' + (cw + 10) + '" height="' + (korgus + 10) + '" rx="8" fill="#f3f4f6" stroke="#b9c0ca"/>';
      for (var p = 0; p < P; p++) {
        var y = y0 + p * (ch + 8);
        var th = (ch - 6) * osa;
        h += '<rect x="' + x + '" y="' + y + '" width="' + cw + '" height="' + ch + '" rx="7" fill="#fff" stroke="#191919" stroke-width="2"/>';
        h += '<rect x="' + (x + 3) + '" y="' + (y + 3 + (ch - 6 - th)) + '" width="' + (cw - 6) + '" height="' + th + '" rx="4" fill="' + varv + '" opacity="0.85"/>';
        if (cw >= 50 && ch >= 34) {
          h += '<text x="' + (x + cw / 2) + '" y="' + (y + ch / 2 + 5) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#191919" paint-order="stroke" stroke="#fff" stroke-width="3">' + nr(o.uel, 2) + ' V</text>';
        }
      }
    }
    h += '<text x="' + (x0 - 34) + '" y="' + (y0 + korgus / 2 + 7) + '" text-anchor="middle" font-size="22" font-weight="700">−</text>';
    h += '<text x="' + (x0 + kokkuW + 34) + '" y="' + (y0 + korgus / 2 + 7) + '" text-anchor="middle" font-size="22" font-weight="700">+</text>';
    var kirj = S + (S === 1 ? ' element' : ' elementi jadamisi') + (P > 1 ? ' · igas rühmas ' + P + ' elementi rööbiti · kokku ' + (S * P) + ' elementi' : '');
    h += '<text x="320" y="' + (y0 + korgus + 36) + '" text-anchor="middle" font-size="14" fill="#5f6672">' + kirj + '</text>';
    h += '<text x="320" y="20" text-anchor="middle" font-size="13" fill="#5f6672">Ühe elemendi mahutavus ' + nr(o.mah, 0) + ' mAh</text>';
    el('aku-joonis').innerHTML = h;
  }

  function joonistaKoormus() {
    var p = pakk();
    var U0 = o.S * o.uel, R = sisetakistus(), I = o.koormus;
    var U = F.klemmipinge(U0, I, R);
    var kadu = F.piira((U0 - U) / U0, 0, 1);
    var h = '';
    // aku kast
    h += '<rect x="30" y="24" width="250" height="96" rx="10" fill="#f3f4f6" stroke="#b9c0ca"/>';
    h += '<text x="42" y="42" font-size="12" font-weight="700" fill="#5f6672">AKU</text>';
    // pingeallikas
    h += '<line x1="60" y1="72" x2="88" y2="72" stroke="#191919" stroke-width="3"/>';
    h += '<line x1="88" y1="52" x2="88" y2="92" stroke="#191919" stroke-width="3"/>';
    h += '<line x1="98" y1="62" x2="98" y2="82" stroke="#191919" stroke-width="6"/>';
    h += '<text x="93" y="110" text-anchor="middle" font-size="13">U₀</text>';
    h += '<line x1="98" y1="72" x2="140" y2="72" stroke="#191919" stroke-width="3"/>';
    // takisti
    h += '<rect x="140" y="60" width="84" height="24" rx="3" fill="#fff" stroke="#191919" stroke-width="3"/>';
    h += '<text x="182" y="110" text-anchor="middle" font-size="13">R (sisetakistus)</text>';
    h += '<line x1="224" y1="72" x2="330" y2="72" stroke="#191919" stroke-width="3"/>';
    // ampermeeter
    h += '<circle cx="352" cy="72" r="22" fill="#fff" stroke="#191919" stroke-width="3"/><text x="352" y="78" text-anchor="middle" font-size="17" font-weight="700">A</text>';
    h += '<line x1="374" y1="72" x2="500" y2="72" stroke="#191919" stroke-width="3"/>';
    // mootorid
    h += '<circle cx="530" cy="72" r="30" fill="#e8f0fd" stroke="#191919" stroke-width="3"/><text x="530" y="78" text-anchor="middle" font-size="17" font-weight="700">M</text>';
    h += '<text x="530" y="122" text-anchor="middle" font-size="13">mootorid</text>';
    // tagasitee
    h += '<polyline points="560,72 600,72 600,150 44,150 44,72 60,72" fill="none" stroke="#191919" stroke-width="3"/>';
    // voltmeeter klemmidel
    h += '<line x1="300" y1="72" x2="300" y2="128" stroke="#5f6672" stroke-width="2"/><line x1="300" y1="150" x2="300" y2="146" stroke="#5f6672" stroke-width="2"/>';
    h += '<circle cx="300" cy="134" r="14" fill="#fff" stroke="#5f6672" stroke-width="2"/><text x="300" y="139" text-anchor="middle" font-size="13" font-weight="700" fill="#5f6672">V</text>';
    // pingeriba: kui suur osa pingest kaob aku sees
    var bx = 30, bw = 580, by = 168;
    h += '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="12" rx="6" fill="#2e9e4f"/>';
    if (kadu > 0) h += '<rect x="' + (bx + bw * (1 - kadu)) + '" y="' + by + '" width="' + (bw * kadu) + '" height="12" rx="6" fill="#b3261e"/>';
    h += '<text x="' + bx + '" y="' + (by - 5) + '" font-size="12" fill="#5f6672">roheline: pinge, mis jõuab mootoriteni · punane: pinge, mis kaob aku sees</text>';
    el('koormus-joonis').innerHTML = h;

    el('koormus-i').textContent = nr(I, 0);
    el('koormus-u').textContent = nr(U, 2);
    var hoi = el('koormus-hoiatus'), teated = [];
    if (p.I_max && I > p.I_max) teated.push('Vool on suurem, kui see aku lubab (' + nr(p.I_max, 0) + ' A). Päris aku kuumeneks üle.');
    if (U < o.S * keemia().min) teated.push('Pinge on langenud alla piiri, millest allpool aku saab kahjustada.');
    hoi.classList.toggle('peida', teated.length === 0);
    hoi.textContent = teated.join(' ');
    el('koormus-u-kast').classList.toggle('ohus', teated.length > 0);
  }

  /* ---------- silt ja näidud ---------- */
  function joonistaSilt() {
    var p = pakk(), a = null;
    F.KOOLI_AKUD.forEach(function (x) { if (x.id === o.id) a = x; });
    var tyyp = o.S + 'S' + (o.P > 1 ? o.P + 'P' : '');
    el('aku-silt').innerHTML =
      '<div class="nimi">' + (a ? a.nimi : 'Oma aku') + '</div>' +
      '<div class="suur">' + tyyp + ' · ' + nr(p.Q_mAh, 0) + ' mAh</div>' +
      '<div class="read"><span>' + keemia().nimi + '</span>' +
      '<span>' + (o.C ? o.C + 'C' : '<span class="tundmatu">C-arv: loe sildilt</span>') + '</span>' +
      '<span>' + (lahti.u ? nr(p.U_nim, 1) + ' V' : '<span class="tundmatu">? V</span>') + '</span>' +
      '<span>' + (lahti.e ? nr(p.E_Wh, 2) + ' Wh' : '<span class="tundmatu">? Wh</span>') + '</span></div>';
  }

  function uuendaLaetus() {
    var k = keemia();
    var liug = el('aku-uel');
    liug.min = k.min; liug.max = k.tais;
    o.uel = F.piira(o.uel, k.min, k.tais);
    liug.value = o.uel;
    el('aku-skaala-min').textContent = nr(k.min, 2) + ' V';
    el('aku-skaala-hoiu').textContent = 'hoiupinge umbes ' + nr(k.hoiu, 2) + ' V';
    el('aku-skaala-max').textContent = 'täis ' + nr(k.tais, 2) + ' V';
    el('aku-u-kokku').textContent = nr(o.S * o.uel, 2);
    el('aku-u-el').textContent = nr(o.uel, 2);
    var m = el('aku-seis'), klass = '', tekst = 'Osaliselt laetud';
    if (o.uel >= k.tais - 0.02) { klass = 'hea'; tekst = 'Täis laetud'; }
    else if (o.uel <= k.min + 0.02) { klass = 'viga'; tekst = 'Liiga tühi: aku saab kahjustada'; }
    else if (o.uel <= k.maandu) { klass = 'hoiatus'; tekst = 'Tühi: aeg maanduda ja laadida'; }
    else if (Math.abs(o.uel - k.hoiu) <= 0.04) { klass = 'hea'; tekst = 'Hoiupinge: nii jäetakse aku seisma'; }
    m.className = 'mark ' + klass;
    m.textContent = tekst;
  }

  function vormi() {
    el('aku-valik').value = o.id;
    el('aku-keemia').value = o.keemia;
    el('aku-s').value = o.S; el('aku-p').value = o.P; el('aku-mah').value = o.mah;
    el('aku-c').value = o.C || '';
    el('aku-c-markus').textContent = o.C ? 'näitab, kui suurt voolu aku anda suudab' : 'vaata päris aku sildilt ja kirjuta siia';
    el('aku-vool').value = o.vool;
    var liug = el('koormus-vool');
    liug.max = koormusMax();
    o.koormus = F.piira(o.koormus, 0, koormusMax());
    liug.value = o.koormus;
  }

  /* Aku muutus: kõik vastused algseisu. */
  function akuMuutus() {
    lahti.u = false; lahti.e = false;
    vormi(); joonistaPakk(); joonistaSilt(); uuendaLaetus(); joonistaKoormus();
    Object.keys(K).forEach(function (n) { K[n].nulli(); });
    DL.salvesta();
  }

  /* ---------- harjutusülesanded ---------- */
  var TYYBID = [
    function () { var S = DL.juhuslik([2, 3, 4, 6]);
      return { t: 'Aku on ' + S + 'S LiPo. Ühe elemendi nimipinge on 3,7 V. Mis on aku nimipinge?', y: 'V', v: S * 3.7, abs: 0.06, koht: 1,
        vihje: 'Jadamisi ühendatud elementide pinged liituvad: U = S × 3,7 V.' }; },
    function () { var S = DL.juhuslik([3, 4, 6]), m = DL.juhuslik([850, 1300, 1500, 2200, 5000]);
      return { t: 'Aku: ' + S + 'S (' + nr(S * 3.7, 1) + ' V), ' + m + ' mAh. Mitu vatt-tundi energiat akus on?', y: 'Wh', v: S * 3.7 * m / 1000, rel: 0.01, koht: 2,
        vihje: 'E = U × Q. Mahutavus amprit-tundides: jaga mAh 1000-ga.' }; },
    function () { var m = DL.juhuslik([450, 850, 1300, 2200]), C = DL.juhuslik([25, 45, 75, 100, 120]);
      return { t: 'Aku: ' + m + ' mAh, ' + C + 'C. Kui suur on suurim lubatud vool?', y: 'A', v: C * m / 1000, rel: 0.01, koht: 1,
        vihje: 'I = C-arv × mahutavus amprit-tundides.' }; },
    function () { var S = DL.juhuslik([2, 3, 4, 6]), u = DL.juhuslik([3.5, 3.6, 3.7, 3.8, 3.85, 3.9, 4.0, 4.1, 4.2]);
      return { t: 'Multimeeter näitab ' + S + 'S aku pingeks ' + nr(S * u, 2) + ' V. Mitu volti on ühel elemendil?', y: 'V', v: u, abs: 0.011, koht: 2,
        vihje: 'Jaga aku pinge elementide arvuga.' }; },
    function () { var m = DL.juhuslik([850, 1300, 2200, 5000, 8000]), I = DL.juhuslik([6, 10, 15, 18, 25]);
      return { t: 'Aku: ' + m + ' mAh. Keskmine vool lennul on ' + I + ' A ja kasutada tohib 80% mahutavusest. Mitu minutit droon lendab?', y: 'min', v: m / 1000 * 0.8 / I * 60, rel: 0.02, koht: 1,
        vihje: 't = Q × 0,8 ÷ I annab aja tundides. Minutiteks korruta 60-ga.' }; },
    function () { var U = DL.juhuslik([7.4, 14.8, 22.2, 24.9]), I = DL.juhuslik([5, 12, 20, 35, 47]);
      return { t: 'Mootor võtab ' + nr(U, 1) + ' V juures ' + I + ' A. Kui suur on võimsus?', y: 'W', v: U * I, rel: 0.01, koht: 1,
        vihje: 'P = U × I.' }; },
    function () { var U0 = DL.juhuslik([16.8, 25.2]), I = DL.juhuslik([20, 30, 40]), R = DL.juhuslik([15, 20, 30, 45]);
      return { t: 'Tühijooksul on aku pinge ' + nr(U0, 1) + ' V. Kui vool on ' + I + ' A, näitab voltmeeter ' + nr(U0 - I * R / 1000, 2) + ' V. Kui suur on aku sisetakistus?', y: 'mΩ', v: R, rel: 0.03, koht: 0,
        vihje: 'R = pinge langus ÷ vool. Oomid × 1000 = mΩ.' }; },
    function () { var P = DL.juhuslik([150, 360, 720]), U = DL.juhuslik([14.8, 22.2]);
      return { t: 'Mootor vajab ' + P + ' W. Aku pinge on ' + nr(U, 1) + ' V. Kui suur vool akust läheb?', y: 'A', v: P / U, rel: 0.02, koht: 1,
        vihje: 'P = U × I, seega I = P ÷ U.' }; }
  ];
  var eelmineTyyp = -1;
  function uusYlesanne() {
    var i;
    do { i = Math.floor(Math.random() * TYYBID.length); } while (i === eelmineTyyp);
    eelmineTyyp = i;
    harj = TYYBID[i]();
    var host = el('harjuta');
    host.innerHTML = '';
    DL.kontroll(host, {
      kysimus: harj.t, yhik: harj.y, kontekst: 'Harjuta', oige: function () { return harj.v; }, rel: harj.rel === undefined ? 0 : harj.rel, abs: harj.abs, koht: harj.koht, vihje: harj.vihje,
      lahendus: function () { return [harj.vihje, 'Vastus: <b>' + nr(harj.v, harj.koht) + ' ' + harj.y + '</b>']; },
      kuiOige: function () { skoor++; el('harjuta-skoor').textContent = 'Õigeid: ' + skoor; el('harjuta-skoor').className = 'mark hea'; }
    });
  }

  /* ---------- käivitus ---------- */
  function alusta() {
    o = DL.olek.aku || (DL.olek.aku = vaikimisi());
    var d = vaikimisi();
    Object.keys(d).forEach(function (k) { if (o[k] === undefined) o[k] = d[k]; });

    var valik = el('aku-valik');
    F.KOOLI_AKUD.forEach(function (a) { valik.add(new Option(a.nimi, a.id)); });
    valik.add(new Option('Oma aku (muuda välju)', 'oma'));
    valik.addEventListener('change', function () {
      var a = null;
      F.KOOLI_AKUD.forEach(function (x) { if (x.id === valik.value) a = x; });
      o.id = valik.value;
      if (a) { o.S = a.S; o.P = a.P; o.mah = a.mAh_el; o.C = a.C; o.keemia = a.keemia; o.uel = F.KEEMIA[a.keemia].hoiu; }
      akuMuutus();
    });

    function valjaMuutus(id, voti, min, max, taisarv) {
      el(id).addEventListener('change', function () {
        var v = DL.loe(el(id).value);
        if (isNaN(v)) v = voti === 'C' ? null : o[voti];
        else v = F.piira(taisarv ? Math.round(v) : v, min, max);
        var kooliC = voti === 'C' && o.id !== 'oma' && F.KOOLI_AKUD.some(function (x) { return x.id === o.id && x.C === null; });
        if (!kooliC) o.id = 'oma';       // kooli aku C-arvu lisamine ei tee akust „oma akut“
        o[voti] = v;
        akuMuutus();
      });
    }
    valjaMuutus('aku-s', 'S', 1, 6, true);
    valjaMuutus('aku-p', 'P', 1, 4, true);
    valjaMuutus('aku-mah', 'mah', 100, 6000, true);
    valjaMuutus('aku-c', 'C', 1, 200, true);
    el('aku-keemia').addEventListener('change', function () { o.keemia = el('aku-keemia').value; o.id = 'oma'; o.uel = keemia().hoiu; akuMuutus(); });

    el('aku-uel').addEventListener('input', function () {
      o.uel = Number(el('aku-uel').value);
      uuendaLaetus(); joonistaPakk(); joonistaKoormus();
      K.r.nulli(); K.ps.nulli();
      DL.salvesta();
    });
    el('aku-vool').addEventListener('change', function () {
      var v = DL.loe(el('aku-vool').value);
      o.vool = isNaN(v) ? o.vool : F.piira(v, 0.5, 200);
      el('aku-vool').value = o.vool; K.aeg.nulli(); DL.salvesta();
    });
    el('koormus-vool').addEventListener('input', function () { o.koormus = Number(el('koormus-vool').value); joonistaKoormus(); DL.salvesta(); });

    var y = el('aku-ylesanded');
    K.u = DL.kontroll(y, { kysimus: 'Aku nimipinge', yhik: 'V', koht: 1, rel: 0, abs: 0.06,
      oige: function () { return pakk().U_nim; },
      lahendus: function () { var k = keemia(); return ['U = S × ühe elemendi nimipinge (' + k.nimi + ' ' + nr(k.nim, 1) + ' V)',
        o.S + ' × ' + nr(k.nim, 1) + ' V = <b>' + nr(pakk().U_nim, 1) + ' V</b>',
        'Miks: jadamisi (S) ühendatud elementide pinged liituvad. Rööbiti (P) elemendid pinget ei muuda, ainult mahutavust.']; },
      vihje: function () { return 'U = elementide arv jadamisi × ühe elemendi nimipinge (' + keemia().nimi + ': ' + nr(keemia().nim, 1) + ' V).'; },
      kuiOige: function () { lahti.u = true; joonistaSilt(); } });
    K.e = DL.kontroll(y, { kysimus: 'Energia', yhik: 'Wh', koht: 2, rel: 0.01, abs: 0.02,
      oige: function () { return pakk().E_Wh; },
      lahendus: function () { var p = pakk(); return ['E = U × Q (U = nimipinge, Q amprit-tundides)', qRida(),
        nr(p.U_nim, 1) + ' V × ' + ah() + ' = <b>' + nr(p.E_Wh, 2) + ' Wh</b>',
        'Miks: mahutavus ütleb ainult laengu. Energia arvestab ka pinget: sama mAh suurema pingega aku salvestab rohkem energiat. Sama arv on sildil (Wh).']; },
      vihje: 'E = U × Q. Pinge on nimipinge, mahutavus amprit-tundides (jaga mAh 1000-ga).',
      kuiOige: function () { lahti.e = true; joonistaSilt(); } });
    K.tais = DL.kontroll(y, { kysimus: 'Täis laetud aku pinge', yhik: 'V', koht: 2, rel: 0, abs: 0.06,
      oige: function () { return pakk().U_tais; },
      lahendus: function () { var k = keemia(); return ['U täis = S × täis elemendi pinge (' + k.nimi + ' ' + nr(k.tais, 2) + ' V)',
        o.S + ' × ' + nr(k.tais, 2) + ' V = <b>' + nr(pakk().U_tais, 2) + ' V</b>',
        'Miks: nimipinge ' + nr(k.nim, 1) + ' V on keskmine pinge lennu ajal. Laadija laeb elemendi ' + nr(k.tais, 2) + ' V-ni, seega on täis aku pinge suurem kui sildil.']; },
      vihje: function () { return 'Täis ' + keemia().nimi + ' element on ' + nr(keemia().tais, 2) + ' V.'; } });
    K.imax = DL.kontroll(y, { kysimus: 'Suurim lubatud vool', yhik: 'A', koht: 1, rel: 0.01,
      oige: function () { return pakk().I_max; },
      puudub: 'Kirjuta enne C-arv aku sildilt.',
      lahendus: function () { return ['I = C-arv × Q (amprit-tundides)', qRida(),
        o.C + ' × ' + ah() + ' = <b>' + nr(pakk().I_max, 1) + ' A</b>',
        'Miks: 1C tähendab, et aku tühjeneb tunniga. ' + o.C + 'C lubab ' + o.C + ' korda suuremat voolu. Suurema vooluga aku kuumeneb üle.']; },
      vihje: 'I = C-arv × mahutavus amprit-tundides.' });
    K.aeg = DL.kontroll(el('aku-ylesanne-aeg'), { kysimus: 'Mitu minutit see aku selle vooluga kestab, kui kasutada tohib 80% mahutavusest?', yhik: 'min', koht: 1, rel: 0.02,
      oige: function () { return F.lennuaeg(pakk().Q_mAh, o.vool); },
      lisa: function () { return 'keskmine vool ' + nr(o.vool, 1) + ' A'; },
      lahendus: function () { return ['t = Q × 0,8 ÷ I × 60', qRida(),
        ah() + ' × 0,8 ÷ ' + nr(o.vool, 1) + ' A × 60 = <b>' + nr(F.lennuaeg(pakk().Q_mAh, o.vool), 1) + ' min</b>',
        'Miks: kasutame ainult 80 % akust, sest päris tühjaks lennutamine kahjustab akut. Ah ÷ A annab tunnid, × 60 teeb minutid.']; },
      vihje: 't = Q × 0,8 ÷ I annab aja tundides (Q amprit-tundides). Minutiteks korruta 60-ga.' });

    var ky = el('koormus-ylesanded');
    K.r = DL.kontroll(ky, { kysimus: 'Aku sisetakistus', yhik: 'mΩ', koht: 1, rel: 0.05,
      oige: function () { return sisetakistus() * 1000; },
      lahendus: function () { var n = koormusNait(); return ['R = (U₀ − U) ÷ I',
        (n.liugurNullis ? 'Liugur on nullis: lase õpilasel anda vool, nt ' + n.I + ' A. ' : 'Liuguri järgi: ') + 'U₀ = ' + nr(n.U0, 2) + ' V (vool 0, aku pinge laetuse liuguri järgi), U = ' + nr(n.U, 2) + ' V voolul ' + n.I + ' A',
        '(' + nr(n.U0, 2) + ' − ' + nr(n.U, 2) + ') V ÷ ' + n.I + ' A = ' + nr(n.R, 4) + ' Ω = <b>' + nr(n.R * 1000, 1) + ' mΩ</b>',
        'Näidiku arv on ümardatud, seega võib õpilasel tulla veidi teine vastus. Leht lubab ±5 %.',
        'Miks: osa pingest kaob aku enda sees. Pinge langus jagatud vooluga on aku sisetakistus (Ohmi seadus R = U ÷ I).']; },
      vihje: 'R = (U₀ − U) ÷ I. Tulemus on oomides; korruta 1000-ga, et saada mΩ.' });
    K.ps = DL.kontroll(ky, { kysimus: function () { return 'Kui suur võimsus muutub aku sees soojuseks, kui vool on ' + soojusVool() + ' A?'; }, yhik: 'W', koht: 1, rel: 0.07,
      oige: function () { var I = soojusVool(); return I * I * sisetakistus(); },
      lahendus: function () { var I = soojusVool(), R = sisetakistus(); return ['P = I² × R (R oomides)',
        'R = ' + nr(R * 1000, 1) + ' mΩ = ' + nr(R, 4) + ' Ω (eelmine küsimus)',
        I + '² × ' + nr(R, 4) + ' Ω = ' + nr(I * I, 0) + ' × ' + nr(R, 4) + ' = <b>' + nr(I * I * R, 1) + ' W</b>',
        'Kontroll teisiti: pinge langus ' + nr(I * R, 2) + ' V × ' + I + ' A = ' + nr(I * I * R, 1) + ' W.',
        'Miks: kogu vool läbib aku sisetakistuse. Seal kaduv pinge ei jõua mootoriteni, see muutub soojuseks. Kahekordne vool annab neli korda rohkem soojust.']; },
      vihje: 'P = I² × R (R oomides). Sama tulemuse annab pinge langus × vool.' });

    el('harjuta-uus').addEventListener('click', uusYlesanne);
    uusYlesanne();
    akuMuutus();
  }

  function kontekst() {
    var a = null, p = pakk();
    F.KOOLI_AKUD.forEach(function (x) { if (x.id === o.id) a = x; });
    if (a) return a.nimi + (a.C ? ', ' + a.C + 'C' : (o.C ? ', ' + o.C + 'C (sildilt)' : ''));
    return 'Oma aku: ' + o.S + 'S' + (o.P > 1 ? o.P + 'P' : '') + ' ' + nr(p.Q_mAh, 0) + ' mAh ' + keemia().nimi + (o.C ? ', ' + o.C + 'C' : '');
  }

  return {
    alusta: alusta,
    kontekst: kontekst,
    stendMuutus: function () { joonistaKoormus(); K.r.nulli(); K.ps.nulli(); }
  };
})());
