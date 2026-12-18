/* Droonilabor – leht 6: raskuskese (massid ja asukohad, mootoripaaride koormus). */
DL.moodul('tasakaal', (function () {
  'use strict';
  var F = Fyysika, el = DL.el, nr = DL.nr;
  var o;                 // DL.olek.tasakaal
  var K = {};
  var KX = 350, KY = 150, PXMM = 1.6, PIIR = 140;   // joonise keskpunkt, mõõtkava (px/mm) ja lohistamise piir (mm)

  function vaikimisi() { return { a: 99, kere: 800, aku: 900, akux: 0, koorem: 150, koormx: 110, sama: false }; }

  function arvuta() {
    var rk = F.raskuskese([{ m: o.kere, x: 0 }, { m: o.aku, x: o.akux }, { m: o.koorem, x: o.koormx }]);
    var pr = F.paarid(rk.m, rk.x, o.a);
    var t = DL.teg();
    return {
      m: rk.m, x: rk.x, ees: pr.ees, taga: pr.taga,
      gEes: pr.ees >= 0 ? F.gaasToukejoule(pr.ees / 2, t) : null,     // paaris on kaks mootorit
      gTaga: pr.taga >= 0 ? F.gaasToukejoule(pr.taga / 2, t) : null
    };
  }

  function X(mm) { return KX + mm * PXMM; }

  function joonista() {
    var r = arvuta();
    var kalle = o.sama ? F.piira(r.x / o.a * 30, -25, 25) : 0;
    var h = '';
    // telg
    var ty = 286;
    h += '<line x1="' + X(-PIIR) + '" x2="' + X(PIIR) + '" y1="' + ty + '" y2="' + ty + '" stroke="#b9c0ca"/>';
    for (var mm = -PIIR; mm <= PIIR; mm += 20) {
      var pikk = mm % 40 === 0;
      h += '<line x1="' + X(mm) + '" x2="' + X(mm) + '" y1="' + ty + '" y2="' + (ty + (pikk ? 8 : 4)) + '" stroke="#8d96a3"/>';
      if (pikk) h += '<text x="' + X(mm) + '" y="' + (ty + 22) + '" text-anchor="middle" font-size="12" fill="#5f6672">' + nr(mm, 0) + '</text>';
    }
    h += '<text x="' + KX + '" y="' + (ty + 40) + '" text-anchor="middle" font-size="12" fill="#5f6672">asukoht raami keskelt (mm)</text>';
    h += '<text x="' + X(PIIR) + '" y="' + (ty + 40) + '" text-anchor="end" font-size="12" font-weight="700" fill="#191919">ette →</text>';
    h += '<text x="' + X(-PIIR) + '" y="' + (ty + 40) + '" font-size="12" font-weight="700" fill="#191919">← taha</text>';
    // raskuskeskme märk teljel
    h += '<line x1="' + X(r.x) + '" x2="' + X(r.x) + '" y1="' + (KY + 60) + '" y2="' + ty + '" stroke="#b3261e" stroke-width="2"/>';
    h += '<path d="M' + (X(r.x) - 9) + ',' + (ty + 1) + ' L' + X(r.x) + ',' + (ty - 14) + ' L' + (X(r.x) + 9) + ',' + (ty + 1) + ' Z" fill="#b3261e"/>';
    h += '<text x="' + X(r.x) + '" y="' + (KY + 54) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#b3261e">raskuskese</text>';

    // droon (kaldub, kui kõik mootorid on sama gaasiga)
    h += '<g transform="rotate(' + kalle.toFixed(1) + ' ' + KX + ' ' + KY + ')">';
    // tõukejõu nooled mootorite kohal
    var osaEes = o.sama ? 0.5 : F.piira(r.ees / r.m, 0, 1), osaTaga = o.sama ? 0.5 : F.piira(r.taga / r.m, 0, 1);
    [[o.a, osaEes, 'ees'], [-o.a, osaTaga, 'taga']].forEach(function (n) {
      var x = X(n[0]), pikkus = 12 + n[1] * 110, y1 = KY - 34, y2 = y1 - pikkus;
      h += '<line x1="' + x + '" x2="' + x + '" y1="' + y1 + '" y2="' + y2 + '" stroke="#257de0" stroke-width="5" stroke-linecap="round"/>';
      h += '<path d="M' + (x - 9) + ',' + y2 + ' L' + x + ',' + (y2 - 14) + ' L' + (x + 9) + ',' + y2 + ' Z" fill="#257de0"/>';
      h += '<text x="' + (x + 14) + '" y="' + (y2 + 4) + '" font-size="12" fill="#191919">' + n[2] + '</text>';
    });
    // kere, mootorid, propellerid
    h += '<rect x="' + X(-135) + '" y="' + (KY - 8) + '" width="' + (270 * PXMM) + '" height="16" rx="5" fill="#3b4250"/>';
    [o.a, -o.a].forEach(function (mx) {
      h += '<rect x="' + (X(mx) - 12) + '" y="' + (KY - 26) + '" width="24" height="18" rx="3" fill="#5f6672"/>';
      h += '<ellipse cx="' + X(mx) + '" cy="' + (KY - 30) + '" rx="76" ry="4" fill="#3b4250" opacity="0.45"/>';
    });
    h += '<circle cx="' + KX + '" cy="' + KY + '" r="4" fill="#fff"/>';
    // aku (üleval) ja koorem (all) – lohistatavad
    h += '<g id="tk-l-aku" style="cursor:ew-resize" tabindex="0" role="slider" aria-label="Aku asukoht" aria-valuenow="' + o.akux + '">' +
      '<rect x="' + (X(o.akux) - 50) + '" y="' + (KY - 8 - 36) + '" width="100" height="34" rx="6" fill="#e8f0fd" stroke="#1d5fd1" stroke-width="2"/>' +
      '<text x="' + X(o.akux) + '" y="' + (KY - 22) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#174fb0" style="pointer-events:none">aku ' + nr(o.aku, 0) + ' g</text></g>';
    if (o.koorem > 0) {
      h += '<g id="tk-l-koorem" style="cursor:ew-resize" tabindex="0" role="slider" aria-label="Koorma asukoht" aria-valuenow="' + o.koormx + '">' +
        '<rect x="' + (X(o.koormx) - 54) + '" y="' + (KY + 10) + '" width="108" height="28" rx="6" fill="#fdf1dc" stroke="#a35a00" stroke-width="2"/>' +
        '<text x="' + X(o.koormx) + '" y="' + (KY + 29) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#6b3b00" style="pointer-events:none">koorem ' + nr(o.koorem, 0) + ' g</text></g>';
    }
    h += '</g>';
    el('tasakaal-joonis').innerHTML = h;
    seoLohistamine('tk-l-aku', 'akux', 'tk-aku-x');
    if (o.koorem > 0) seoLohistamine('tk-l-koorem', 'koormx', 'tk-koorem-x');
    naita(r);
  }

  function naita(r) {
    r = r || arvuta();
    el('tk-m').textContent = nr(r.m, 0);
    var voimatu = r.gEes === null || r.gTaga === null;
    el('tk-g-ees').textContent = o.sama || r.gEes === null ? '–' : nr(r.gEes, 1);
    el('tk-g-taga').textContent = o.sama || r.gTaga === null ? '–' : nr(r.gTaga, 1);
    el('tk-ees-kast').classList.toggle('ohus', r.gEes === null);
    el('tk-taga-kast').classList.toggle('ohus', r.gTaga === null);
    var t = el('tk-teade');
    var suund = r.x > 0 ? 'ette' : 'taha', kumb = r.x > 0 ? 'Eesmised' : 'Tagumised';
    if (Math.abs(r.x) < 1) {
      t.className = 'teade hea';
      t.textContent = 'Raskuskese on keskel: kõik neli mootorit teevad sama palju tööd.';
    } else if (o.sama) {
      t.className = 'teade hoiatus';
      t.textContent = 'Sama gaasiga vajub droon ' + suund + ', sest raskuskese ei ole mootorite keskel.';
    } else if (voimatu) {
      t.className = 'teade viga';
      t.textContent = 'Nii ei saa droon otse hõljuda: raskuskese on mootoritest väljaspool või mootorid ei jõua nii palju tõsta.';
    } else {
      t.className = 'teade';
      t.textContent = 'Raskuskese on keskelt ' + suund + ' nihkes. ' + kumb + ' mootorid peavad andma rohkem gaasi, et droon püsiks otse.';
    }
  }

  /* Lohistamine: hiire või sõrme liikumine teisendatakse joonise millimeetriteks. */
  function seoLohistamine(id, voti, valjaId) {
    var g = el(id), svg = el('tasakaal-joonis'), algus = null;
    function mmKohal(e) {
      var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      return (p.matrixTransform(svg.getScreenCTM().inverse()).x - KX) / PXMM;
    }
    g.addEventListener('pointerdown', function (e) {
      algus = { hiir: mmKohal(e), vaartus: o[voti] };
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
      function liigu(ev) {
        if (!algus) return;
        var uus = F.piira(Math.round(algus.vaartus + mmKohal(ev) - algus.hiir), -PIIR, PIIR);
        if (uus === o[voti]) return;
        o[voti] = uus;
        el(valjaId).value = uus;
        joonista();          // haare on joonisel endal, seega võib sisu uuesti joonistada
      }
      function lopp() {
        svg.removeEventListener('pointermove', liigu);
        svg.removeEventListener('pointerup', lopp);
        svg.removeEventListener('pointercancel', lopp);
        algus = null;
        muutus();
      }
      svg.addEventListener('pointermove', liigu);
      svg.addEventListener('pointerup', lopp);
      svg.addEventListener('pointercancel', lopp);
    });
    g.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
      if (!d) return;
      e.preventDefault();
      o[voti] = F.piira(o[voti] + d * (e.shiftKey ? 10 : 1), -PIIR, PIIR);
      muutus();
      el(id).focus();
    });
  }

  function vormi() {
    el('tk-a').value = o.a; el('tk-kere').value = o.kere;
    el('tk-aku').value = o.aku; el('tk-aku-x').value = o.akux;
    el('tk-koorem').value = o.koorem; el('tk-koorem-x').value = o.koormx;
    el('tk-sama').checked = !!o.sama;
  }

  function muutus() {
    vormi(); joonista();
    Object.keys(K).forEach(function (n) { K[n].nulli(); });
    DL.salvesta();
  }

  function alusta() {
    var d = vaikimisi();
    o = DL.olek.tasakaal || (DL.olek.tasakaal = d);
    Object.keys(d).forEach(function (k) { if (o[k] === undefined) o[k] = d[k]; });

    function vali(id, voti, min, max) {
      el(id).addEventListener('change', function () {
        var v = DL.loe(el(id).value);
        if (!isNaN(v)) o[voti] = F.piira(Math.round(v), min, max);
        muutus();
      });
    }
    vali('tk-a', 'a', 40, 300); vali('tk-kere', 'kere', 50, 6000);
    vali('tk-aku', 'aku', 0, 3000); vali('tk-aku-x', 'akux', -PIIR, PIIR);
    vali('tk-koorem', 'koorem', 0, 2000); vali('tk-koorem-x', 'koormx', -PIIR, PIIR);
    el('tk-sama').addEventListener('change', function () { o.sama = el('tk-sama').checked; vormi(); joonista(); DL.salvesta(); });
    el('tk-votamass').addEventListener('click', function () {
      var k = DL.mass.kokku(), akuId = (DL.olek.lend && DL.olek.lend.akuId) || 'pilotix8000';
      if (k.kere > 0) o.kere = Math.round(k.kere);
      if (k.akud[akuId]) o.aku = Math.round(k.akud[akuId]);
      muutus();
      if (!(k.kere > 0)) { el('tk-teade').className = 'teade hoiatus'; el('tk-teade').textContent = 'Kaalumistabel on veel tühi.'; }
    });

    var y = el('tk-ylesanded');
    K.x = DL.kontroll(y, { kysimus: 'Raskuskeskme asukoht (ette +, taha −)', yhik: 'mm', koht: 1, rel: 0.03, abs: 1,
      oige: function () { return arvuta().x; },
      lahendus: function () { var r = arvuta(), sm = o.aku * o.akux + o.koorem * o.koormx; return ['x = (m₁ × x₁ + m₂ × x₂ + m₃ × x₃) ÷ (m₁ + m₂ + m₃)',
        '(' + nr(o.kere, 0) + ' × 0 + ' + nr(o.aku, 0) + ' × ' + nr(o.akux, 0) + ' + ' + nr(o.koorem, 0) + ' × ' + nr(o.koormx, 0) + ') ÷ ' + nr(r.m, 0) + ' = ' + nr(sm, 0) + ' ÷ ' + nr(r.m, 0) + ' = <b>' + nr(r.x, 1) + ' mm</b>',
        'Miks: raskuskese on massiga kaalutud keskmine asukoht. Raske osa tõmbab seda enda poole. Kere on keskel (x = 0), seega selle korrutis on null. Jagada tuleb kogumassiga, mitte ainult aku ja koorma massiga.']; },
      vihje: 'x = (m₁ · x₁ + m₂ · x₂ + m₃ · x₃) ÷ kogumass. Kere on keskel, seega selle x = 0.' });
    K.ees = DL.kontroll(y, { kysimus: 'Kui palju peab eesmine mootoripaar kokku tõstma, et droon hõljuks otse?', yhik: 'g', koht: 0, rel: 0.02, abs: 2,
      oige: function () { return arvuta().ees; },
      lahendus: function () { var r = arvuta(); return ['F ees = m × (½ + x ÷ (2 × a)), a = mootorite kaugus keskelt',
        nr(r.m, 0) + ' × (0,5 + ' + nr(r.x, 2) + ' ÷ (2 × ' + nr(o.a, 0) + ')) = ' + nr(r.m, 0) + ' × ' + nr(0.5 + r.x / (2 * o.a), 4) + ' = <b>' + nr(r.ees, 0) + ' g</b>',
        'Tagumine paar: ' + nr(r.m, 0) + ' − ' + nr(r.ees, 0) + ' = ' + nr(r.taga, 0) + ' g. Raskuskese keskel → kumbki ' + nr(r.m / 2, 0) + ' g.',
        'Miks: mootoripaarid on nagu kiige otsad. Raskuskeskmele lähemal olev paar peab kandma rohkem. Kasuta a = ' + nr(o.a, 0) + ' mm (keskelt), mitte mootorite vahet.']; },
      vihje: 'F_ees = m × (½ + x ÷ (2 · a)), kus x on raskuskeskme asukoht ja a mootorite kaugus keskelt. Ees ja taga kokku tõstavad kogu massi.' });
    vormi(); joonista();
  }

  return {
    alusta: alusta,
    kontekst: function () {
      return 'kere ' + DL.nr(o.kere, 0) + ' g, aku ' + DL.nr(o.aku, 0) + ' g kohal ' + DL.nr(o.akux, 0) + ' mm, koorem ' + DL.nr(o.koorem, 0) +
        ' g kohal ' + DL.nr(o.koormx, 0) + ' mm, mootorid ' + DL.nr(o.a, 0) + ' mm keskelt';
    },
    stendMuutus: function () { naita(); },
    _arvuta: function () { return arvuta(); }
  };
})());
