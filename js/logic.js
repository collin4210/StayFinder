/* StayFinder V2 – Filter- und Bewertungslogik
 * Statusmodell je Anforderung: 'met' (erfüllt), 'not' (nicht erfüllt), 'unknown' (unbekannt).
 */
(function () {
  var L = {};

  /* ---------- Mobilitätsprofil ---------- */
  function num() { return { none: true, val: '' }; }
  L.emptyProfile = function () {
    return {
      saved: false,
      needs: { walk: false, wheelchair: false },
      aids: { none: false, rollator: false, crutches: false, manualWc: false, electricWc: false, other: false, otherText: '' },
      minWidth: num(),
      areaW: num(), areaD: num(),
      steps: { enabled: false, noSteps: false, maxCount: num(), maxHeight: num() },
      underTop: num(), underKnee: num(), underDepth: num(),
      reachMax: num(),
      seatMin: num(), seatMax: num(),
      mirror: false, showerSeat: false,
      wcLeft: false, wcRight: false, wcMin: num(), wcMax: num(),
      shLeft: false, shRight: false, shMin: num(), shMax: num()
    };
  };
  L.val = function (f) { if (!f || f.none || f.val === '' || f.val === null) return null; var n = parseFloat(String(f.val).replace(',', '.')); return isNaN(n) ? null : n; };
  L.aidSelected = function (p) { var a = p.aids; return a.rollator || a.crutches || a.manualWc || a.electricWc || a.other; };

  /* ---------- Reisebezogene Filter ---------- */
  L.emptyTrip = function () {
    return {
      parking: { on: false, disabled: false, alt: false, must: false },
      routes: { on: false, must: false },
      leisure: { on: false, pool: { lift: false, ramp: false, stairs: false, edge: false, ladder: false }, poolMust: false,
                 changing: false, changingMust: false, fitness: false, fitnessMust: false },
      service: { on: false, counter: false, counterMust: false, revolving: false, revolvingMust: false }
    };
  };

  function st(cond) { return cond === null || cond === undefined ? 'unknown' : (cond ? 'met' : 'not'); }
  function cm(v) { return String(v).replace('.', ',') + ' cm'; }
  var floorTxt = function (f) { return f === 0 ? 'Erdgeschoss' : f + '. Obergeschoss'; };
  L.floorTxt = floorTxt;

  /* Prüft eine Unterkunft gegen das Profil. Liefert eine Liste von Anforderungsprüfungen. */
  L.evaluateProfile = function (h, p) {
    var d = h.data, out = [];
    if (!p || !p.saved) return out;
    function add(id, label, status, ist, soll) { out.push({ id: id, label: label, status: status, ist: ist, soll: soll }); }

    // Tür- und Wegbreite
    var mw = L.val(p.minWidth);
    if (mw !== null) {
      [['Eingangstür', d.entrance.doorWidth], ['Weg zum Eingang', d.entrance.pathWidth], ['Flur', d.route.corridor],
       ['Zimmertür', d.room.doorWidth], ['Badtür', d.bath.doorWidth]].forEach(function (x, i) {
        add('width' + i, x[0], st(x[1] === null ? null : x[1] >= mw), x[1] === null ? 'unbekannt' : cm(x[1]), 'mindestens ' + cm(mw));
      });
    }
    // Bewegungsflächen
    var aw = L.val(p.areaW), ad = L.val(p.areaD);
    if (aw !== null || ad !== null) {
      [['Bewegungsfläche neben dem Bett', d.room.bedArea], ['Bewegungsfläche vor dem WC', d.bath.wcArea], ['Bewegungsfläche in der Dusche', d.bath.showerArea]].forEach(function (x, i) {
        var a = x[1], ok = a === null ? null : ((aw === null || a[0] >= aw) && (ad === null || a[1] >= ad));
        add('area' + i, x[0], st(ok), a === null ? 'unbekannt' : a[0] + ' × ' + a[1] + ' cm',
          (aw !== null ? aw : '–') + ' × ' + (ad !== null ? ad : '–') + ' cm');
      });
    }
    // Stufen
    var s = p.steps;
    if (s.enabled) {
      var maxC = s.noSteps ? 0 : L.val(s.maxCount), maxH = s.noSteps ? null : L.val(s.maxHeight);
      var eSteps = d.entrance.steps, eH = d.entrance.stepHeight;
      if (maxC !== null) add('steps', 'Stufen am Eingang', st(eSteps === null ? null : eSteps <= maxC),
        eSteps === null ? 'unbekannt' : (eSteps === 0 ? 'keine Stufen' : eSteps + ' Stufen à ' + cm(eH)),
        maxC === 0 ? 'keine Stufen' : 'höchstens ' + maxC + ' Stufen');
      if (maxH !== null && eSteps) add('stepH', 'Stufenhöhe am Eingang', st(eH === null ? null : eH <= maxH), cm(eH), 'höchstens ' + cm(maxH));
      if (d.route.lift && h.floor > 0 && maxC !== null) {
        var lp = d.route.lift.present;
        add('lift', 'Weg zum Zimmer im ' + floorTxt(h.floor), st(lp === null ? null : (lp || maxC >= 999)),
          lp === null ? 'unbekannt' : (lp ? 'Aufzug vorhanden' : 'kein Aufzug, nur Treppe'),
          maxC === 0 ? 'stufenlos (Aufzug)' : 'höchstens ' + maxC + ' Stufen');
      }
    }
    // Schwellen: automatisch bei gewählter Mobilitätshilfe (max. 2 cm)
    if (L.aidSelected(p)) {
      [['Türschwelle am Eingang', d.entrance.threshold], ['Schwellen auf dem Weg zum Zimmer', d.route.threshold],
       ['Schwelle Zimmertür', d.room.doorThreshold], ['Schwelle Badtür', d.bath.doorThreshold]].forEach(function (x, i) {
        add('thr' + i, x[0], st(x[1] === null ? null : x[1] <= 2), x[1] === null ? 'unbekannt' : cm(x[1]), 'höchstens 2 cm');
      });
      // Ohne Stufenbegrenzung gilt bei Mobilitätshilfe trotzdem: Zimmer ohne Aufzug nur über Treppe
    }
    // Unterfahrbarkeit
    var ut = L.val(p.underTop), uk = L.val(p.underKnee), ud = L.val(p.underDepth), sk = d.bath.sink;
    if (ut !== null) add('sinkTop', 'Oberkante Waschbecken', st(sk && sk.top !== null ? sk.top <= ut : null), sk ? cm(sk.top) : 'unbekannt', 'höchstens ' + cm(ut));
    if (uk !== null) add('sinkKnee', 'Freie Höhe unter dem Waschbecken', st(sk && sk.kneeH !== null ? sk.kneeH >= uk : null), sk ? cm(sk.kneeH) : 'unbekannt', 'mindestens ' + cm(uk));
    if (ud !== null) add('sinkDepth', 'Freie Tiefe unter dem Waschbecken', st(sk && sk.depth !== null ? sk.depth >= ud : null), sk ? cm(sk.depth) : 'unbekannt', 'mindestens ' + cm(ud));
    // Bedienhöhe
    var rm = L.val(p.reachMax);
    if (rm !== null) add('reach', 'Lichtschalter', st(d.room.switchHeight === null ? null : d.room.switchHeight <= rm),
      d.room.switchHeight === null ? 'unbekannt' : cm(d.room.switchHeight), 'höchstens ' + cm(rm));
    // Toilettensitz
    var smin = L.val(p.seatMin), smax = L.val(p.seatMax), seat = d.bath.wcSeat;
    if (smin !== null || smax !== null) add('seat', 'Toilettensitzhöhe',
      st(seat === null ? null : ((smin === null || seat >= smin) && (smax === null || seat <= smax))),
      seat === null ? 'unbekannt' : cm(seat), (smin !== null ? smin : '–') + '–' + (smax !== null ? smax : '–') + ' cm');
    if (p.mirror) add('mirror', 'Spiegel im Sitzen nutzbar', st(d.bath.mirrorSitting), d.bath.mirrorSitting === null ? 'unbekannt' : (d.bath.mirrorSitting ? 'ja' : 'nein'), 'ja');
    if (p.showerSeat) add('showerSeat', 'Duschsitz', st(d.bath.showerSeat), d.bath.showerSeat === null ? 'unbekannt' : (d.bath.showerSeat ? 'vorhanden' : 'nicht vorhanden'), 'vorhanden');
    function grabs(id, label, g, left, right, mn, mx) {
      if (!left && !right && mn === null && mx === null) return;
      if (g === null) { add(id, label, 'unknown', 'unbekannt', ''); return; }
      var posOk = (!left || g.left) && (!right || g.right);
      var hOk = g.height === null ? null : ((mn === null || g.height >= mn) && (mx === null || g.height <= mx));
      var sideTxt = (g.left && g.right) ? 'links und rechts' : (g.left ? 'nur links' : (g.right ? 'nur rechts' : 'keine'));
      var sollSide = (left && right) ? 'links und rechts' : (left ? 'links' : (right ? 'rechts' : ''));
      add(id, label, posOk === false ? 'not' : st(mn === null && mx === null ? true : hOk),
        sideTxt + (g.height !== null ? ', ' + cm(g.height) : ''),
        [sollSide, (mn !== null || mx !== null) ? ((mn !== null ? mn : '–') + '–' + (mx !== null ? mx : '–') + ' cm') : ''].filter(Boolean).join(', '));
    }
    grabs('wcGrabs', 'WC-Haltegriffe', d.bath.wcGrabs, p.wcLeft, p.wcRight, L.val(p.wcMin), L.val(p.wcMax));
    grabs('shGrabs', 'Duschhaltegriffe', d.bath.showerGrabs, p.shLeft, p.shRight, L.val(p.shMin), L.val(p.shMax));
    return out;
  };

  /* Prüft reisebezogene Filter. */
  L.evaluateTrip = function (h, t) {
    var e = h.data.extra, out = [];
    function add(id, label, status, ist, must) { out.push({ id: id, label: label, status: status, ist: ist, must: must, trip: true }); }
    if (t.parking.on && t.parking.disabled) {
      var pk = e.parking, ok = null, ist = 'unbekannt';
      if (pk) {
        ok = pk.disabled || (t.parking.alt && pk.nearStepFree === true);
        if (pk.disabled) ist = 'Behindertenparkplatz vorhanden';
        else if (t.parking.alt && pk.nearStepFree) ist = 'gleichwertiger Parkplatz nahe dem Eingang';
        else ist = 'kein Behindertenparkplatz';
        if (!pk.disabled && t.parking.alt && pk.nearStepFree === null) ok = null;
      }
      add('parking', t.parking.alt ? 'Behindertenparkplatz oder gleichwertiger Parkplatz' : 'Behindertenparkplatz', st(ok), ist, t.parking.must);
    }
    if (t.routes.on) add('routes', 'Durchgängig zugänglicher Weg zu weiteren Bereichen', st(e.routesExtra), e.routesExtra === null ? 'unbekannt' : (e.routesExtra ? 'vorhanden' : 'nicht vorhanden'), t.routes.must);
    if (t.leisure.on) {
      var wanted = Object.keys(t.leisure.pool).filter(function (k) { return t.leisure.pool[k]; });
      if (wanted.length) {
        var pool = e.pool, okP = pool === null ? false : (pool.entries ? wanted.some(function (w) { return pool.entries.indexOf(w) >= 0; }) : null);
        add('pool', 'Schwimmbad · Beckeneinstieg (eine der gewählten Arten genügt)', st(okP), pool === null ? 'kein Schwimmbad' : 'Einstieg: ' + pool.entries.map(L.entryName).join(', '), t.leisure.poolMust);
      }
      if (t.leisure.changing) add('changing', 'Umkleidekabine mit Sitzmöglichkeit', st(e.pool === null ? false : e.changingSeat), e.pool === null ? 'kein Schwimmbad' : (e.changingSeat === null ? 'unbekannt' : (e.changingSeat ? 'vorhanden' : 'nicht vorhanden')), t.leisure.changingMust);
      if (t.leisure.fitness) add('fitness', 'Fitnessraum stufenlos zugänglich', st(e.fitness === null ? false : e.fitness.stepFree), e.fitness === null ? 'kein Fitnessraum' : (e.fitness.stepFree === null ? 'unbekannt' : (e.fitness.stepFree ? 'stufenlos' : 'nicht stufenlos')), t.leisure.fitnessMust);
    }
    if (t.service.on) {
      if (t.service.counter) {
        var c = e.counter, okC = c === null ? null : (c.height <= 80 || c.sittingComm);
        add('counter', 'Tresen bis 80 cm ODER Kommunikation im Sitzen', st(okC), c === null ? 'unbekannt' : 'Tresen ' + cm(c.height) + (c.sittingComm ? ', Kommunikation im Sitzen möglich' : ''), t.service.counterMust);
      }
      if (t.service.revolving) add('revolving', 'Keine Dreh- oder Karusselltüren', st(e.revolvingDoor === null ? null : !e.revolvingDoor), e.revolvingDoor === null ? 'unbekannt' : (e.revolvingDoor ? 'Drehtür am Eingang' : 'keine Drehtür'), t.service.revolvingMust);
    }
    return out;
  };
  L.entryName = function (k) { return { lift: 'Personenlift', ramp: 'Rampe', stairs: 'Flache Treppenstufen mit Handlauf', edge: 'Beckenrand auf Sitzhöhe', ladder: 'Leiter mit Handlauf' }[k] || k; };

  /* Gesamtauswertung für die Ergebnisliste */
  L.assess = function (h, state) {
    var prof = L.evaluateProfile(h, state.profile), trip = L.evaluateTrip(h, state.trip);
    var mustProfile = state.profileMode === 'must';
    var excludeUnknown = state.unknownMode === 'exclude';
    var reasons = [];
    prof.forEach(function (c) {
      if (c.status === 'not' && mustProfile) reasons.push(c.label + ' nicht erfüllt (Mobilitätsprofil)');
      if (c.status === 'unknown' && excludeUnknown) reasons.push(c.label + ': Angabe unbekannt');
    });
    trip.forEach(function (c) {
      if (c.status === 'not' && c.must) reasons.push(c.label + ' nicht erfüllt (Muss-Kriterium)');
      if (c.status === 'unknown' && excludeUnknown) reasons.push(c.label + ': Angabe unbekannt');
    });
    var all = prof.concat(trip);
    return {
      checks: all,
      notMet: all.filter(function (c) { return c.status === 'not'; }),
      unknown: all.filter(function (c) { return c.status === 'unknown'; }),
      met: all.filter(function (c) { return c.status === 'met'; }),
      excluded: reasons.length > 0,
      reasons: reasons
    };
  };

  /* ---------- Merkmalszeilen für die Detailseite (Status beschreibt die Ausstattung) ---------- */
  L.detailSections = function (h) {
    var d = h.data, f = h.floor;
    function row(label, status, text) { return { label: label, status: status, text: text }; }
    function S(v) { return v === null || v === undefined ? 'U' : (v ? 'V' : 'N'); }
    var e = d.entrance, r = d.route, ro = d.room, b = d.bath, x = d.extra;
    var sec = [];
    sec.push({ title: '1. Weg zum Gebäudeeingang', sub: 'Vom Gehweg bis durch die Eingangstür', rows: [
      row('Tür- und Wegbreite', 'V', 'Weg: ' + cm(e.pathWidth) + ' · Eingangstür: ' + cm(e.doorWidth)),
      row('Stufenfreier Zugangsweg', e.steps === null ? 'U' : (e.steps === 0 ? 'V' : 'N'), e.steps === null ? 'Stufenanzahl nicht dokumentiert' : (e.steps === 0 ? '0 Stufen · ebener Zugang' : e.steps + ' Stufen à ' + cm(e.stepHeight) + ' · keine Rampe')),
      row('Niedrige Türschwelle am Eingang (max. 2 cm)', e.threshold === null ? 'U' : (e.threshold <= 2 ? 'V' : 'N'), e.threshold === null ? 'Schwellenhöhe nicht erhoben' : 'Höhe: ' + cm(e.threshold))
    ] });
    var routeSub = f === 0 ? 'Eingang → Flur → Zimmer ' + h.room + ' im Erdgeschoss'
      : (r.lift.present ? 'Eingang → Aufzug → Flur → Zimmer ' + h.room + ' im ' + floorTxt(f) : 'Eingang → Treppenhaus → Flur → Zimmer ' + h.room + ' im ' + floorTxt(f));
    sec.push({ title: '2. Weg vom Eingang bis zum Zimmer', sub: routeSub, rows: [
      row('Tür- und Wegbreite', 'V', 'Schmalste Flurbreite: ' + cm(r.corridor)),
      f === 0 ? row('Zimmer im Erdgeschoss', 'V', 'Kein Aufzug erforderlich')
        : row('Aufzug zum ' + floorTxt(f), S(r.lift.present), r.lift.present ? 'Tür: ' + cm(r.lift.doorWidth) + ' · Kabine: ' + r.lift.cabinW + ' × ' + r.lift.cabinD + ' cm' : 'Kein Aufzug · Zugang nur über Treppe'),
      row('Schwellenfreier Weg zum Zimmer', r.threshold === null ? 'U' : (r.threshold === 0 ? 'V' : 'N'), r.threshold === null ? 'Keine Angaben zu Schwellen' : (r.threshold === 0 ? '0 cm · keine Schwellen' : 'Schwellen bis ' + cm(r.threshold)))
    ] });
    sec.push({ title: '3. Schlafraum', sub: 'Beispielzimmer ' + h.room + ' · Maße der freien Flächen, nicht der gesamten Zimmerfläche', rows: [
      row('Zimmertür', 'V', 'Durchgangsbreite: ' + cm(ro.doorWidth) + ' · Schwelle: ' + cm(ro.doorThreshold)),
      row('Bewegungsfläche neben dem Bett', ro.bedArea ? 'V' : 'U', ro.bedArea ? 'Breite × Tiefe: ' + ro.bedArea[0] + ' × ' + ro.bedArea[1] + ' cm' : 'Keine verlässliche Angabe'),
      row('Bedienhöhe der Lichtschalter', ro.switchHeight === null ? 'U' : 'V', ro.switchHeight === null ? 'Keine verlässliche Höhenangabe' : 'Bedienhöhe: ' + cm(ro.switchHeight))
    ] });
    function area(a, extra) { return a ? 'Breite × Tiefe: ' + a[0] + ' × ' + a[1] + ' cm' + (extra || '') : 'Keine verlässliche Angabe'; }
    function grabTxt(g) { if (!g) return 'Keine verlässliche Angabe'; var side = g.left && g.right ? 'Links und rechts' : (g.left ? 'Links' : (g.right ? 'Rechts' : 'Keine')); return side + (g.height !== null ? ' · Montagehöhe: ' + cm(g.height) : ''); }
    sec.push({ title: '4. Sanitärraum', sub: 'Badezimmer des Beispielzimmers ' + h.room + ' · Seitenangaben aus Sicht einer auf dem WC sitzenden Person', rows: [
      row('Badezimmertür', 'V', 'Durchgangsbreite: ' + cm(b.doorWidth) + ' · Schwelle: ' + cm(b.doorThreshold)),
      row('Bewegungsfläche vor dem WC', b.wcArea ? 'V' : 'U', area(b.wcArea)),
      row('Bewegungsfläche in der Dusche', b.showerArea ? 'V' : 'U', area(b.showerArea, b.showerLevel ? ' · bodengleich' : '')),
      row('Unterfahrbares Waschbecken', b.sink ? 'V' : 'U', b.sink ? 'Oberkante: ' + cm(b.sink.top) + ' · freie Höhe darunter: ' + cm(b.sink.kneeH) + ' · freie Tiefe darunter: ' + cm(b.sink.depth) : 'Keine verlässliche Angabe'),
      row('Toilettensitz', b.wcSeat === null ? 'U' : 'V', b.wcSeat === null ? 'Keine verlässliche Angabe' : 'Sitzhöhe: ' + cm(b.wcSeat)),
      row('Im Sitzen nutzbarer Spiegel', S(b.mirrorSitting), b.mirrorSitting === null ? 'Keine verlässliche Angabe' : (b.mirrorSitting ? 'Spiegel bis zur Waschbeckenoberkante' : 'Spiegel beginnt erst 110 cm über dem Boden')),
      row('Duschsitz', S(b.showerSeat), b.showerSeat === null ? 'Keine verlässliche Angabe' : (b.showerSeat ? 'Klappbarer Duschsitz vorhanden' : 'Kein Duschsitz vorhanden')),
      row('WC-Haltegriffe', b.wcGrabs ? 'V' : 'U', grabTxt(b.wcGrabs)),
      row('Duschhaltegriffe', b.showerGrabs ? 'V' : 'U', grabTxt(b.showerGrabs))
    ] });
    var pk = x.parking;
    var rows5 = [
      row('Behindertenparkplatz', pk === null ? 'U' : S(pk.disabled), pk === null ? 'Keine verlässliche Angabe'
        : (pk.disabled ? 'Ausgewiesener Behindertenparkplatz · ' + pk.distance + ' m bis zum Eingang'
          : (pk.nearStepFree ? 'Kein ausgewiesener Behindertenparkplatz · stufenlos erreichbarer Parkplatz ' + pk.distance + ' m vom Eingang' : 'Kein Behindertenparkplatz'))),
      row('Durchgängig zugänglicher Weg zu weiteren Bereichen', S(x.routesExtra), x.routesExtra === null ? 'Keine verlässliche Angabe' : (x.routesExtra ? 'Frühstücksraum und Restaurant stufenlos erreichbar' : 'Frühstücksraum nur über Stufen erreichbar')),
      row('Tresen oder Kommunikation im Sitzen', x.counter === null ? 'U' : ((x.counter.height <= 80 || x.counter.sittingComm) ? 'V' : 'N'),
        x.counter === null ? 'Tresenhöhe nicht erhoben' : 'Tresenhöhe: ' + cm(x.counter.height) + (x.counter.sittingComm ? ' · Kommunikation im Sitzen möglich' : '')),
      row('Keine Dreh- oder Karusselltür am Eingang', x.revolvingDoor === null ? 'U' : (x.revolvingDoor ? 'N' : 'V'), x.revolvingDoor === null ? 'Keine verlässliche Angabe' : (x.revolvingDoor ? 'Drehtür am Haupteingang' : 'Automatische Schiebetür'))
    ];
    if (x.pool) rows5.push(row('Schwimmbad – Beckeneinstieg', x.pool.entries ? 'V' : 'U', x.pool.entries ? x.pool.entries.map(L.entryName).join(', ') : 'Keine verlässliche Angabe'));
    if (x.pool) rows5.push(row('Umkleidekabine mit Sitzmöglichkeit', S(x.changingSeat), x.changingSeat === null ? 'Keine verlässliche Angabe' : (x.changingSeat ? 'Sitzbank vorhanden' : 'Keine Sitzmöglichkeit')));
    if (x.fitness) rows5.push(row('Fitnessraum – stufenloser Zugang', S(x.fitness.stepFree), x.fitness.stepFree === null ? 'Keine verlässliche Angabe' : (x.fitness.stepFree ? 'Stufenlos erreichbar' : 'Zugang nur über 3 Stufen')));
    sec.push({ title: '5. Weitere Bereiche', sub: 'Parkplatz, Rezeption und Freizeitangebote · relevant, wenn du diese Bereiche für deine Reise auswählst', rows: rows5 });
    return sec;
  };

  window.SF = L;
})();
