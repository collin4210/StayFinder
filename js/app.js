/* StayFinder V2 – Web-Prototyp (Masterarbeit, Nutzertest)
 * Reines HTML/CSS/JavaScript ohne Build-Schritt. Daten liegen nur im Browser (localStorage).
 */
(function () {
  var CFG = window.SF_CONFIG || {};
  var STORE = 'stayfinder-v2-sessions';
  var CUR = 'stayfinder-v2-current';
  var app = document.getElementById('app');
  var H = window.HOTELS, SF = window.SF;
  var byId = {}; H.forEach(function (h) { byId[h.id] = h; });

  /* ---------- Speicher ---------- */
  function load(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privat/gesperrt: läuft ohne Speicherung weiter */ } }
  var sessions = load(STORE, {});
  var state = null;
  function newState(pid) {
    return { participant: pid, started: new Date().toISOString(), finished: null,
      profile: SF.emptyProfile(), trip: SF.emptyTrip(), profileMode: 'show', unknownMode: 'consider',
      nameFilter: '', budgetMin: '', budgetMax: '', sort: 'rec', ratings: {}, decision: { hotel: '', confidence: '', comment: '' }, events: [] };
  }
  function persist() { if (!state) return; sessions[state.participant] = state; save(STORE, sessions); save(CUR, state.participant); }
  function log(type, detail) { if (!state) return; state.events.push({ t: new Date().toISOString(), type: type, detail: detail || null }); persist(); }
  (function restore() { var pid = load(CUR, null); if (pid && sessions[pid]) state = sessions[pid]; })();
  if (!state && !CFG.testMode) { state = newState('demo'); }

  /* ---------- Hilfen ---------- */
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function stars(n) { return '★★★★★'.slice(0, n); }
  function euro(n) { return n + ' €'; }
  function route() { return (location.hash || '#/').replace(/^#/, ''); }
  function go(r) { location.hash = r; }
  var ui = { profileOpen: false, draft: null, errors: [], scenarioOpen: false, toast: '' };
  function toast(msg) { ui.toast = msg; render(); setTimeout(function () { ui.toast = ''; render(); }, 2600); }

  /* ---------- Rahmen ---------- */
  function header() {
    var test = CFG.testMode && state ? '<div class="testbar" role="region" aria-label="Testmodus"><span>Testperson <strong>' + esc(state.participant) + '</strong></span>' +
      '<button class="link" data-action="scenario">Szenario anzeigen</button>' +
      '<button class="link" data-action="finish">Test abschließen</button></div>' : '';
    return test + '<header class="top"><a class="brand" href="#/" aria-label="StayFinder Startseite"><span>Stay</span>Finder</a>' +
      '<nav aria-label="Konto"><span class="muted">Einloggen</span><span class="muted">Registrieren</span></nav></header>' +
      '<div class="searchbar" role="search"><div class="field"><span class="lbl">Reiseziel</span>Köln, Nordrhein-Westfalen</div>' +
      '<div class="field"><span class="lbl">Anreise</span>Fr., 15. Jan.</div><div class="field"><span class="lbl">Abreise</span>So., 17. Jan.</div>' +
      '<div class="field"><span class="lbl">Personen und Zimmer</span>2 Personen · 1 Zimmer</div>' +
      '<button class="btn primary" data-action="search">Hotels suchen</button></div>';
  }

  /* ---------- Testbeginn ---------- */
  function viewTestStart() {
    var list = Object.keys(sessions);
    return '<main class="narrow"><h1>Nutzertest StayFinder</h1>' +
      '<p>Dieser Prototyp ist Teil einer Masterarbeit. Alle Unterkünfte und Angaben sind erfunden. Eine Buchung ist nicht möglich.</p>' +
      '<form data-form="start" class="card"><label for="pid">Kennung der Testperson (z.&nbsp;B. T1)</label>' +
      '<input id="pid" name="pid" required autocomplete="off" pattern="[A-Za-z0-9_\\-]{1,12}">' +
      '<button class="btn primary" type="submit">Test starten</button></form>' +
      (list.length ? '<p class="muted">Bereits in diesem Browser gespeichert: ' + list.map(esc).join(', ') + ' · <a href="#/auswertung">Auswertung</a></p>' : '') +
      '</main>';
  }

  function scenarioHTML() {
    return '<h2 id="sc-title">Szenario</h2>' +
      '<p>Sie planen ein Wochenende in Köln (Freitag bis Sonntag, zwei Nächte, ein Doppelzimmer) für sich und Ihre Freundin <strong>Petra (61)</strong>. Sie reisen mit der Bahn an.</p>' +
      '<p>Petra nutzt seit einem Unfall einen manuellen Rollstuhl. Sie kann nicht gehen, wechselt aber selbstständig seitlich vom Rollstuhl aufs Bett oder auf die Toilette. In der Unterkunft möchte sie sich ohne fremde Hilfe bewegen können.</p>' +
      '<table class="tbl"><caption>Petras Rollstuhl</caption><tbody><tr><td>Breite inkl. Handraum</td><td>70 cm</td></tr><tr><td>Länge</td><td>120 cm</td></tr></tbody></table>' +
      '<table class="tbl"><caption>Unverzichtbar – fehlt eine Anforderung, ist die Unterkunft ungeeignet</caption><tbody>' +
      '<tr><td>Stufenloser Weg vom Gehweg bis ins Zimmer</td><td>keine Stufen, Türschwellen höchstens 2 cm</td></tr>' +
      '<tr><td>Zimmer nicht im Erdgeschoss</td><td>Aufzug mit Kabine von mindestens 110 × 140 cm</td></tr>' +
      '<tr><td>Türen (Eingang, Zimmer, Bad)</td><td>mindestens 90 cm Durchgangsbreite</td></tr>' +
      '<tr><td>Bewegungsfläche neben dem Bett</td><td>mindestens 150 × 150 cm</td></tr>' +
      '<tr><td>Bewegungsfläche vor dem WC und in der Dusche</td><td>mindestens 150 × 150 cm</td></tr>' +
      '<tr><td>Rezeption: Kommunikation auf Augenhöhe</td><td>Tresen höchstens 80 cm oder Kommunikation im Sitzen möglich</td></tr></tbody></table>' +
      '<table class="tbl"><caption>Wünschenswert – Petra kommt auch ohne zurecht</caption><tbody>' +
      '<tr><td>Unterfahrbares Waschbecken</td><td>Oberkante höchstens 80 cm, freie Höhe darunter mindestens 67 cm, freie Tiefe mindestens 30 cm</td></tr>' +
      '<tr><td>Bedienelemente (Lichtschalter, Türgriffe)</td><td>erreichbar bis höchstens 105 cm</td></tr>' +
      '<tr><td>Toilettensitzhöhe</td><td>46–48 cm</td></tr><tr><td>WC-Haltegriffe</td><td>beidseitig, Montagehöhe 75–85 cm</td></tr>' +
      '<tr><td>Duschsitz</td><td>vorhanden</td></tr><tr><td>Spiegel</td><td>im Sitzen nutzbar</td></tr></tbody></table>' +
      '<p>Sie möchten eine geeignete Unterkunft finden und vor der Buchung nachvollziehen können, ob die Anforderungen tatsächlich erfüllt sind.</p>';
  }

  /* ---------- Startseite ---------- */
  function viewHome() {
    var p = state.profile;
    return header() + '<main class="wide"><section class="hero"><h1>Wie möchtest du starten?</h1><div class="entry">' +
      '<article class="card"><p class="eyebrow">Persönliche Einstellungen</p><h2>Dein Mobilitätsprofil</h2>' +
      '<p>Hinterlege deine individuellen Anforderungen einmalig. Deine Angaben werden bei jeder Unterkunftssuche berücksichtigt.</p>' +
      (p.saved ? '<p class="ok-text">✓ Profil angelegt</p>' : '') +
      '<button class="btn secondary" data-action="profile">' + (p.saved ? 'Mobilitätsprofil bearbeiten' : 'Mobilitätsprofil öffnen') + '</button></article>' +
      '<article class="card"><p class="eyebrow">Unterkunft finden</p><h2>Passende Unterkunft finden</h2>' +
      '<p>Suche nach Hotels und ergänze reisebezogene Kriterien. Dein Mobilitätsprofil wird bei der Suche berücksichtigt.</p>' +
      '<button class="btn primary" data-action="search">Unterkunft suchen</button></article></div></section></main>';
  }

  /* ---------- Profil (Overlay) ---------- */
  function fieldNum(path, label, help, unit, narrow) {
    var f = get(ui.draft, path), dis = f.none;
    var id = 'f-' + path.replace(/\./g, '-');
    return '<div class="numfield' + (narrow ? ' narrow' : '') + '"><label for="' + id + '">' + esc(label) + '</label>' + (help ? '<p class="help" id="' + id + '-h">' + esc(help) + '</p>' : '') +
      '<div class="numrow"><span class="inputwrap' + (dis ? ' disabled' : '') + '"><input id="' + id + '" inputmode="decimal" data-num="' + path + '" value="' + esc(f.val) + '" ' + (dis ? 'disabled ' : '') + 'placeholder="beliebig"' + (help ? ' aria-describedby="' + id + '-h"' : '') + '><span class="unit">' + esc(unit) + '</span></span>' +
      '<label class="chk small"><input type="checkbox" data-none="' + path + '"' + (dis ? ' checked' : '') + '> Keine Vorgabe</label></div></div>';
  }
  function chk(path, label, extra) { return '<label class="chk"><input type="checkbox" data-bool="' + path + '"' + (get(ui.draft, path) ? ' checked' : '') + (extra || '') + '> ' + esc(label) + '</label>'; }
  function get(o, path) { return path.split('.').reduce(function (a, k) { return a[k]; }, o); }
  function set(o, path, v) { var ks = path.split('.'), last = ks.pop(); ks.reduce(function (a, k) { return a[k]; }, o)[last] = v; }

  function viewProfile() {
    var d = ui.draft, s = d.steps;
    var hint = SF.aidSelected(d) ? '<p class="note">Bei ausgewählter Mobilitätshilfe werden Türschwellen automatisch mit einer maximalen Höhe von 2 cm und Bordsteine mit 3 cm berücksichtigt.</p>' : '';
    var errs = ui.errors.length ? '<div class="error" role="alert"><strong>Bitte prüfe deine Angaben:</strong><ul>' + ui.errors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div>' : '';
    return '<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="pf-title"><div class="modal">' +
      '<div class="modal-head"><h2 id="pf-title">Dein Mobilitätsprofil</h2><button class="icon" data-action="profile-cancel" aria-label="Schließen">×</button></div>' +
      '<div class="modal-body">' + errs +
      '<section class="pcard"><h3>1. Welche Mobilitätsanforderungen treffen auf dich zu?</h3><p class="help">Pflichtauswahl · Mindestens eine Auswahl · Mehrfachauswahl möglich</p>' +
      '<div class="cols">' + chk('needs.walk', 'Gehbehinderung / Gehhilfennutzung') + chk('needs.wheelchair', 'Rollstuhlnutzung') + '</div></section>' +
      '<section class="pcard"><h3>2. Verwendest du Mobilitätshilfen?</h3><p class="help">Mehrfachauswahl möglich. „Keine Mobilitätshilfe“ ist exklusiv.</p><div class="cols three">' +
      chk('aids.none', 'Keine Mobilitätshilfe') + chk('aids.rollator', 'Rollator') + chk('aids.crutches', 'Gehstützen / Krücken') +
      chk('aids.manualWc', 'Manueller Rollstuhl') + chk('aids.electricWc', 'Elektrorollstuhl') + chk('aids.other', 'Sonstige Mobilitätshilfe') + '</div>' +
      '<p class="help">Hilfsmittel berechnen keine Mindestmaße. Alle Maße legst du unten selbst fest.</p>' + hint + '</section>' +
      '<section class="pcard"><h3>Deine räumlichen Mindestanforderungen</h3><p class="help">Alle Angaben sind optional. Angaben mit „Keine Vorgabe“ werden bei der Suche nicht berücksichtigt.</p>' +
      '<h4>1. Mindest-Tür-/Wegbreite</h4>' + fieldNum('minWidth', 'Mindestbreite', 'Die kleinste nutzbare Durchgangsbreite (lichte Breite), die an Türen und entlang von Wegen frei passierbar sein muss.', 'cm') +
      '<h4>2. Mindestabmessungen von Bewegungsflächen</h4><p class="help">Freie Fläche (Breite × Tiefe), z. B. neben dem Bett, vor dem WC und in der Dusche.</p><div class="cols">' +
      fieldNum('areaW', 'Mindestbreite', '', 'cm') + fieldNum('areaD', 'Mindesttiefe', '', 'cm') + '</div>' +
      '<div class="sub">' + chk('steps.enabled', 'Stufenbegrenzung berücksichtigen') +
      '<p class="help">Als stufenlos gelten Türschwellen bis 2 cm und Bordsteine bis 3 cm. Diese Grenzwerte gelten automatisch, sobald du eine Mobilitätshilfe auswählst.</p>' +
      (s.enabled ? '<div class="indent">' + chk('steps.noSteps', 'Keine Stufen – ich brauche einen stufenlosen Zugang') +
        (s.noSteps ? '' : fieldNum('steps.maxCount', '3. Maximale Stufenanzahl', 'Wie viele Stufen darf ein Weg für dich höchstens haben?', 'Stufen') +
          fieldNum('steps.maxHeight', '4. Maximale Stufenhöhe', 'Wie hoch darf eine einzelne Stufe höchstens sein?', 'cm')) + '</div>' : '') + '</div>' +
      '<h4>Unterfahrbarkeit von Einrichtungen</h4><div class="cols three">' +
      fieldNum('underTop', 'Maximale Oberkantenhöhe', 'Tisch- oder Waschbeckenoberkante', 'cm', true) +
      fieldNum('underKnee', 'Freie Höhe darunter', 'Platz zwischen Boden und Unterseite', 'cm', true) +
      fieldNum('underDepth', 'Freie Tiefe darunter', 'Wie weit du mit den Knien darunter fährst', 'cm', true) + '</div>' +
      '<h4>Ergonomische Anforderungen</h4>' + fieldNum('reachMax', 'Maximal erreichbare Bedienhöhe', 'Bis zu welcher Höhe kannst du Bedienelemente wie Lichtschalter oder Türgriffe sicher erreichen? Ein Wert genügt.', 'cm') +
      '</section>' +
      '<section class="pcard"><h3>Dein Sanitärraum</h3><p class="help">Alle Angaben sind optional. Angaben mit „Keine Vorgabe“ werden bei der Suche nicht berücksichtigt.</p>' +
      '<h4>Erforderliche Toilettensitzhöhe</h4><div class="cols">' + fieldNum('seatMin', 'Mindestwert', '', 'cm') + fieldNum('seatMax', 'Höchstwert', '', 'cm') + '</div>' +
      '<div class="cols">' + chk('mirror', 'Spiegel muss im Sitzen nutzbar sein') + chk('showerSeat', 'Duschsitz erforderlich') + '</div>' +
      '<h4>Position der WC-Haltegriffe</h4><p class="help">Aus Sicht einer auf dem WC sitzenden Person.</p><div class="cols">' + chk('wcLeft', 'Links') + chk('wcRight', 'Rechts') + '</div>' +
      '<div class="cols">' + fieldNum('wcMin', 'Minimale Montagehöhe', '', 'cm') + fieldNum('wcMax', 'Maximale Montagehöhe', '', 'cm') + '</div>' +
      '<h4>Position der Duschhaltegriffe</h4><div class="cols">' + chk('shLeft', 'Links') + chk('shRight', 'Rechts') + '</div>' +
      '<div class="cols">' + fieldNum('shMin', 'Minimale Montagehöhe', '', 'cm') + fieldNum('shMax', 'Maximale Montagehöhe', '', 'cm') + '</div></section>' +
      '<section class="pcard"><h3>3. Berücksichtigte Unterkunftsbereiche</h3><p class="help">Diese Bereiche werden immer berücksichtigt.</p>' +
      '<ul class="tags"><li>Gebäudezugang und notwendige Wege zum Zimmer</li><li>Schlafraum</li><li>Sanitärraum</li></ul>' +
      '<p class="help">Weitere Bereiche wie Behindertenparkplatz, Pool oder Restaurant wählst du je Reise in der Ergebnisliste unter „Barrierefreiheit in weiteren Bereichen dieser Reise“ aus.</p></section>' +
      '</div><div class="modal-foot"><button class="btn secondary" data-action="profile-cancel">Abbrechen</button><button class="btn primary" data-action="profile-save">Profil übernehmen</button></div></div></div>';
  }
  function validateProfile(d) {
    var e = [];
    if (!d.needs.walk && !d.needs.wheelchair) e.push('Wähle mindestens eine Mobilitätsanforderung.');
    var nums = ['minWidth', 'areaW', 'areaD', 'underTop', 'underKnee', 'underDepth', 'reachMax', 'seatMin', 'seatMax', 'wcMin', 'wcMax', 'shMin', 'shMax'];
    if (d.steps.enabled && !d.steps.noSteps) nums.push('steps.maxCount', 'steps.maxHeight');
    var names = { minWidth: 'Mindestbreite', areaW: 'Bewegungsfläche Breite', areaD: 'Bewegungsfläche Tiefe', underTop: 'Oberkantenhöhe', underKnee: 'Freie Höhe darunter', underDepth: 'Freie Tiefe darunter', reachMax: 'Bedienhöhe', seatMin: 'Toilettensitz Mindestwert', seatMax: 'Toilettensitz Höchstwert', wcMin: 'WC-Haltegriffe min.', wcMax: 'WC-Haltegriffe max.', shMin: 'Duschhaltegriffe min.', shMax: 'Duschhaltegriffe max.', 'steps.maxCount': 'Maximale Stufenanzahl', 'steps.maxHeight': 'Maximale Stufenhöhe' };
    nums.forEach(function (k) { var f = get(d, k); if (!f.none && SF.val(f) === null) e.push(names[k] + ': Wert eintragen oder „Keine Vorgabe“ wählen.'); });
    return e;
  }

  /* ---------- Ergebnisliste ---------- */
  function profileSummary(p) {
    if (!p.saved) return '<p class="help">Noch kein Mobilitätsprofil angelegt.</p><button class="btn secondary small" data-action="profile">Mobilitätsprofil anlegen</button>';
    var bits = [];
    if (p.needs.wheelchair) bits.push('Rollstuhlnutzung'); if (p.needs.walk) bits.push('Gehbehinderung');
    var aids = []; if (p.aids.manualWc) aids.push('manueller Rollstuhl'); if (p.aids.electricWc) aids.push('Elektrorollstuhl'); if (p.aids.rollator) aids.push('Rollator'); if (p.aids.crutches) aids.push('Gehstützen');
    var reqs = [];
    if (SF.val(p.minWidth) !== null) reqs.push('Türen/Wege ab ' + SF.val(p.minWidth) + ' cm');
    if (SF.val(p.areaW) !== null || SF.val(p.areaD) !== null) reqs.push('Bewegungsfläche ' + (SF.val(p.areaW) || '–') + ' × ' + (SF.val(p.areaD) || '–') + ' cm');
    if (p.steps.enabled) reqs.push(p.steps.noSteps ? 'keine Stufen' : 'Stufenbegrenzung');
    if (SF.aidSelected(p)) reqs.push('Schwellen bis 2 cm, Bordsteine bis 3 cm');
    var n = SF.evaluateProfile(H[0], p).length;
    return '<p class="help">Aktiv: ' + esc(bits.concat(aids).join(' · ')) + ' · gilt für alle Suchen</p>' +
      (reqs.length ? '<ul class="mini">' + reqs.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="help">' + n + ' Anforderungen werden je Unterkunft geprüft.</p>' +
      '<button class="link" data-action="profile">Bearbeiten</button>';
  }
  function radio(name, value, cur, label, help) {
    return '<label class="radio"><input type="radio" name="' + name + '" value="' + value + '"' + (cur === value ? ' checked' : '') + ' data-radio="' + name + '"> <span><strong>' + esc(label) + '</strong>' + (help ? '<span class="help">' + esc(help) + '</span>' : '') + '</span></label>';
  }
  function tchk(path, label) { return '<label class="chk"><input type="checkbox" data-trip="' + path + '"' + (get(state.trip, path) ? ' checked' : '') + '> ' + esc(label) + '</label>'; }
  function mustChk(path, note) { return '<label class="chk must"><input type="checkbox" data-trip="' + path + '"' + (get(state.trip, path) ? ' checked' : '') + '> Muss erfüllt sein (Ausschlusskriterium)</label>' + (note ? '<p class="help">' + esc(note) + '</p>' : ''); }
  function group(path, label, inner) {
    var on = get(state.trip, path);
    return '<div class="tgroup"><label class="chk strong"><input type="checkbox" data-trip="' + path + '"' + (on ? ' checked' : '') + ' aria-expanded="' + (on ? 'true' : 'false') + '"> ' + esc(label) + '</label>' + (on ? '<div class="indent">' + inner + '</div>' : '') + '</div>';
  }
  function sidebar() {
    var t = state.trip;
    return '<aside class="sidebar" aria-label="Ergebnisse filtern"><h2>Ergebnisse filtern</h2>' +
      '<label for="nf">Hotel oder Kette</label><input id="nf" data-text="nameFilter" value="' + esc(state.nameFilter) + '" placeholder="Nach Hotelname filtern">' +
      '<h3>Dein Budget</h3><div class="cols"><label class="lbl-in">Minimum<input inputmode="numeric" data-text="budgetMin" value="' + esc(state.budgetMin) + '"></label><label class="lbl-in">Maximum<input inputmode="numeric" data-text="budgetMax" value="' + esc(state.budgetMax) + '"></label></div>' +
      '<section class="box"><h3>Mobilitätsprofil</h3>' + profileSummary(state.profile) +
      (state.profile.saved ? '<fieldset><legend>Wie soll dein Mobilitätsprofil genutzt werden?</legend>' +
        radio('profileMode', 'must', state.profileMode, 'Als Muss-Kriterium filtern', 'Nur nachweislich nicht erfüllende Unterkünfte werden ausgeschlossen.') +
        radio('profileMode', 'show', state.profileMode, 'Erfüllung anzeigen', 'Alle Unterkünfte bleiben sichtbar. Grün: erfüllt. Orange: nicht erfüllt – die Abweichung steht im Ergebniseintrag. Grau: Angaben unbekannt.') + '</fieldset>' : '') +
      '</section>' +
      '<section class="box soft"><h3>Umgang mit unbekannten Angaben</h3><fieldset><legend class="sr">Umgang mit unbekannten Angaben</legend>' +
      radio('unknownMode', 'consider', state.unknownMode, 'Berücksichtigen und kennzeichnen', 'Unterkünfte bleiben enthalten; unbekannte Merkmale werden gekennzeichnet.') +
      radio('unknownMode', 'exclude', state.unknownMode, 'Ausschließen', 'Unterkünfte mit unbekannten Angaben zu ausgewählten Kriterien werden ausgeschlossen.') + '</fieldset></section>' +
      '<section><h3>Barrierefreiheit in weiteren Bereichen dieser Reise</h3><p class="help">Bereich wählen, um die zugehörigen Barrierefreiheitsfilter einzublenden. Unterkünfte ohne das gewählte Angebot (z. B. ohne Pool) gelten als „nicht erfüllt“. Mit „Muss erfüllt sein“ werden Unterkünfte ausgeblendet, die das Kriterium nachweislich nicht erfüllen.</p>' +
      group('parking.on', 'Behindertenparkplatz', tchk('parking.disabled', 'Behindertenparkplatz vorhanden') +
        '<p class="or">ODER</p>' + tchk('parking.alt', 'Stufenlos erreichbarer Parkplatz nahe dem Eingang (max. 50 m)') +
        mustChk('parking.must', 'Gilt für Behindertenparkplatz ODER gleichwertigen Parkplatz.')) +
      group('routes.on', 'Wege zu weiteren Bereichen im Haus (z. B. Frühstücksraum)', '<p class="help">Durchgängig zugänglicher Weg zu weiteren Bereichen (z. B. Frühstücksraum, Restaurant)</p>' + mustChk('routes.must')) +
      group('leisure.on', 'Freizeitangebote (z. B. Pool, Umkleide, Fitnessraum)',
        '<p class="sublabel">Schwimmbad · Beckeneinstieg</p><p class="help">Mehrfachauswahl: Eine der gewählten Einstiegsarten genügt (ODER).</p>' +
        tchk('leisure.pool.lift', 'Personenlift') + tchk('leisure.pool.ramp', 'Rampe') + tchk('leisure.pool.stairs', 'Flache Treppenstufen mit Handlauf') + tchk('leisure.pool.edge', 'Beckenrand auf Sitzhöhe') + tchk('leisure.pool.ladder', 'Leiter mit Handlauf') +
        mustChk('leisure.poolMust', 'Gilt für die gesamte ODER-Gruppe.') +
        '<p class="sublabel">Umkleidekabine</p>' + tchk('leisure.changing', 'Sitzmöglichkeit vorhanden') + mustChk('leisure.changingMust') +
        '<p class="sublabel">Fitnessraum</p>' + tchk('leisure.fitness', 'Stufenloser Zugang') + mustChk('leisure.fitnessMust')) +
      group('service.on', 'Gemeinschafts- und Servicebereiche (z. B. Rezeption mit Tresen, Eingangstüren)',
        tchk('service.counter', 'Tresen höchstens 80 cm hoch ODER gleichwertige Kommunikation im Sitzen') + mustChk('service.counterMust', 'Gilt für Tresen ODER Kommunikation im Sitzen.') +
        tchk('service.revolving', 'Dreh- und Karusselltüren ausschließen') + mustChk('service.revolvingMust')) +
      '</section></aside>';
  }
  function statusBlock(a) {
    if (!a.checks.length) return '';
    var html = '';
    if (a.notMet.length) html += '<div class="status not"><span class="st-title">✕ ' + a.notMet.length + (a.notMet.length === 1 ? ' Anforderung' : ' Anforderungen') + ' nicht erfüllt</span><ul>' +
      a.notMet.map(function (c) { return '<li>' + esc(c.label) + ': ' + esc(c.ist) + (c.soll ? ' (Soll ' + esc(c.soll) + ')' : '') + '</li>'; }).join('') + '</ul></div>';
    if (a.unknown.length) html += '<div class="status unk"><span class="st-title">? Angaben unbekannt</span><ul>' +
      a.unknown.map(function (c) { return '<li>Angabe fehlt: ' + esc(c.label) + '</li>'; }).join('') + '</ul></div>';
    if (!a.notMet.length && !a.unknown.length) html += '<div class="status ok"><span class="st-title">✓ Alle ' + a.met.length + ' geprüften Anforderungen erfüllt</span></div>';
    return html;
  }
  function ratingButtons(id) {
    if (!CFG.testMode) return '';
    var cur = state.ratings[id] && state.ratings[id].value;
    var opts = [['geeignet', 'Geeignet'], ['ungeeignet', 'Ungeeignet'], ['unklar', 'Unklar']];
    return '<div class="rate" role="group" aria-label="Deine Einschätzung"><span class="rate-lbl">Deine Einschätzung:</span>' + opts.map(function (o) {
      return '<button class="seg' + (cur === o[0] ? ' on' : '') + '" aria-pressed="' + (cur === o[0]) + '" data-rate="' + id + '" data-value="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  /* Fotos: img/hotel-<id>.jpg und img/zimmer-<id>.jpg; fehlt eine Datei, bleibt der Platzhalter */
  function photo(h, kind, label, cls) {
    return '<div class="photo' + (cls ? ' ' + cls : '') + '"><span>Beispielansicht</span><img src="img/' + kind + '-' + h.id + '.jpg" alt="' + esc(label + ' ' + h.name + ' (Beispielfoto, kein Maßnachweis)') + '" loading="lazy" onerror="this.remove()"></div>';
  }
  function card(h, a) {
    return '<article class="hcard" aria-labelledby="h' + h.id + '">' + photo(h, 'hotel', 'Außenansicht') + '<div class="hbody">' +
      '<p class="muted small">' + stars(h.stars) + ' STAYFINDER Sterne</p><h3 id="h' + h.id + '">' + esc(h.name) + '</h3>' +
      '<p class="muted small">' + esc(h.plz + ' Köln, ' + h.district) + ' · ' + esc(h.centre) + ' vom Zentrum</p>' +
      '<p class="amen">' + esc(h.amenities.join(' · ')) + '</p>' + statusBlock(a) + ratingButtons(h.id) + '</div>' +
      '<div class="hside"><div class="score"><span class="badge">' + String(h.rating).replace('.', ',') + '</span><span>' + esc(h.word) + '<span class="muted small">' + h.reviews + ' Bewertungen</span></span></div>' +
      '<p class="price">' + euro(h.price) + '<span class="muted small">pro Nacht</span></p><a class="btn primary" href="#/hotel/' + h.id + '">Hoteldetails</a></div></article>';
  }
  function viewResults() {
    var list = window.DEFAULT_ORDER.map(function (i) { return byId[i]; });
    var bmin = parseFloat(state.budgetMin), bmax = parseFloat(state.budgetMax), nf = state.nameFilter.trim().toLowerCase();
    list = list.filter(function (h) { return (!nf || h.name.toLowerCase().indexOf(nf) >= 0) && (isNaN(bmin) || h.price >= bmin) && (isNaN(bmax) || h.price <= bmax); });
    if (state.sort === 'price') list = list.slice().sort(function (a, b) { return a.price - b.price; });
    if (state.sort === 'rating') list = list.slice().sort(function (a, b) { return b.rating - a.rating; });
    var shown = [], hidden = [];
    list.forEach(function (h) { var a = SF.assess(h, state); (a.excluded ? hidden : shown).push({ h: h, a: a }); });
    var banner = hidden.length ? '<div class="banner" role="status"><strong>' + hidden.length + (hidden.length === 1 ? ' Unterkunft' : ' Unterkünfte') + ' ausgeblendet.</strong> Nicht erfüllte Anforderungen bleiben nur sichtbar, solange sie nicht als Muss-Kriterium gelten.' +
      '<details><summary>Gründe anzeigen</summary><ul>' + hidden.map(function (x) { return '<li><strong>' + esc(x.h.name) + ':</strong> ' + esc(x.a.reasons.join('; ')) + '</li>'; }).join('') + '</ul></details></div>' : '';
    return header() + '<main class="results">' + sidebar() + '<section class="list" aria-label="Suchergebnisse"><div class="listhead"><p><strong>' + shown.length + '</strong> passende Hotels gefunden</p>' +
      '<label class="sort">Sortieren nach <select data-text="sort"><option value="rec"' + (state.sort === 'rec' ? ' selected' : '') + '>Empfehlungen</option><option value="price"' + (state.sort === 'price' ? ' selected' : '') + '>Preis</option><option value="rating"' + (state.sort === 'rating' ? ' selected' : '') + '>Bewertung</option></select></label></div>' +
      banner + shown.map(function (x) { return card(x.h, x.a); }).join('') + (shown.length ? '' : '<p class="card">Keine Unterkunft erfüllt alle Muss-Kriterien.</p>') + '</section></main>';
  }

  /* ---------- Detailseite ---------- */
  var CHIP = { V: ['✓', 'Vorhanden', 'v'], N: ['−', 'Nicht vorhanden', 'n'], U: ['?', 'Unbekannt', 'u'] };
  function chip(s) { var c = CHIP[s]; return '<span class="chip ' + c[2] + '"><span aria-hidden="true">' + c[0] + '</span> ' + c[1] + '</span>'; }
  function viewHotel(id) {
    var h = byId[id]; if (!h) return header() + '<main class="narrow"><p>Unterkunft nicht gefunden.</p></main>';
    var secs = SF.detailSections(h);
    return header() + '<main class="detail"><a href="#/ergebnisse" class="back">‹ Zurück zu den Suchergebnissen</a>' +
      '<div class="dhead"><div><p class="muted small">' + stars(h.stars) + ' STAYFINDER Sterne</p><h1>' + esc(h.name) + '</h1><p class="muted">' + esc(h.plz + ' Köln, ' + h.district) + ' · ' + esc(h.centre) + ' vom Zentrum</p>' +
      '<p class="muted small">Fiktive Testunterkunft · alle Angaben sind erfunden.</p></div><div class="score"><span class="badge">' + String(h.rating).replace('.', ',') + '</span><span>' + esc(h.word) + '<span class="muted small">' + h.reviews + ' Bewertungen</span></span></div></div>' +
      ratingButtons(h.id) +
      '<div class="gallery"><div class="gal">' + photo(h, 'hotel', 'Außenansicht', 'big') + photo(h, 'zimmer', 'Zimmeransicht', 'big') + '</div><aside class="book card"><h2>Dein Aufenthalt</h2><p>15.–17. Januar · 2 Nächte<br>2 Personen · 1 Zimmer</p><p class="price">' + euro(h.price) + '<span class="muted small">pro Nacht</span></p>' +
      '<button class="btn primary" data-action="book">Zimmer buchen</button></aside></div>' +
      '<section class="card"><h2>Allgemeine Hotelinformationen</h2><p>' + esc(h.desc) + '</p><p><strong>Ausstattung:</strong> ' + esc(h.amenities.join(' · ')) + '</p><p><strong>Zimmerbezug:</strong> Beispielzimmer ' + esc(h.room) + ' · ' + esc(SF.floorTxt(h.floor)) + '</p></section>' +
      '<section class="bf"><h2>Barrierefreiheit</h2><p>Konkrete Angaben für Zimmer ' + esc(h.room) + ', den Zugang, Schlafraum und Sanitärraum.</p>' +
      '<p class="legend">' + chip('V') + chip('N') + chip('U') + '</p><p class="help">Vorhanden = Merkmal vorhanden · Nicht vorhanden = nachweislich nicht vorhanden · Unbekannt = keine verlässliche Angabe. Die Status beschreiben die Ausstattung, nicht die Erfüllung deines Mobilitätsprofils.</p>' +
      secs.map(function (s) {
        return '<section class="card sec"><h3>' + esc(s.title) + '</h3><p class="help">' + esc(s.sub) + '</p><table class="ftable"><thead><tr><th scope="col">Merkmal</th><th scope="col">Status</th><th scope="col">Maße und Ausprägung</th><th scope="col">Zugeordnetes Foto</th></tr></thead><tbody>' +
          s.rows.map(function (r) { return '<tr><th scope="row">' + esc(r.label) + '</th><td>' + chip(r.status) + '</td><td>' + esc(r.text) + '</td><td class="muted">Kein Foto verfügbar</td></tr>'; }).join('') +
          '</tbody></table><div class="source"><strong>Quelle und Prüfverfahren</strong><br>Quelle: Hotelangabe (fiktive Testangabe) · Prüfverfahren: Selbstauskunft mit Maßbandmessung · Aktualisiert: 01.12.2026 · Keine unabhängige Prüfung.</div></section>';
      }).join('') +
      '<section class="hint"><h3>Hinweise zu den Angaben</h3><p>Unbekannt bedeutet nicht „nicht vorhanden“. Fehlende Fotos sind kein Nachweis für fehlende Ausstattung. Durchgangsbreite bezeichnet die nutzbare Breite bei geöffneter Tür (Fachbegriff: lichte Breite). Prüfverfahren: „Selbstauskunft“ heißt, das Hotel hat selbst gemessen und angegeben; bei einer unabhängigen Prüfung wurden die Angaben von einer externen Stelle erhoben, z. B. im Rahmen von „Reisen für Alle“.</p></section>' +
      '</section></main>';
  }

  /* ---------- Abschluss ---------- */
  function viewFinish() {
    var n = Object.keys(state.ratings).length;
    var opts = '<option value="">Bitte wählen</option>' + H.map(function (h) { return '<option value="' + h.id + '"' + (String(state.decision.hotel) === String(h.id) ? ' selected' : '') + '>' + esc(h.name) + '</option>'; }).join('') + '<option value="keine"' + (state.decision.hotel === 'keine' ? ' selected' : '') + '>Keine der Unterkünfte</option>';
    var conf = [1, 2, 3, 4, 5].map(function (i) { return '<label class="radio inline"><input type="radio" name="conf" value="' + i + '" data-dec="confidence"' + (String(state.decision.confidence) === String(i) ? ' checked' : '') + '> ' + i + '</label>'; }).join('');
    return header() + '<main class="narrow"><h1>Abschluss</h1><p>Du hast ' + n + ' von ' + H.length + ' Unterkünften eingeschätzt.</p>' +
      '<form class="card" data-form="finish"><label for="dec">Welche Unterkunft würden Sie buchen?</label><select id="dec" data-dec="hotel">' + opts + '</select>' +
      '<fieldset><legend>Wie sicher sind Sie sich bei dieser Entscheidung? (1 = gar nicht, 5 = sehr)</legend>' + conf + '</fieldset>' +
      '<label for="cmt">Anmerkungen (optional)</label><textarea id="cmt" data-dec="comment" rows="3">' + esc(state.decision.comment) + '</textarea>' +
      '<button class="btn primary" type="submit">Abschließen und speichern</button></form>' +
      (state.finished ? '<div class="card"><p class="ok-text">✓ Gespeichert.</p>' + (CFG.susUrl ? '<p><a class="btn primary" href="' + esc(CFG.susUrl) + '" target="_blank" rel="noopener">Zum Fragebogen (SUS)</a></p>' : '') +
        '<p><button class="btn secondary" data-action="export-json">Ergebnis herunterladen (JSON)</button> <button class="btn secondary" data-action="copy-json">Ergebnis kopieren</button></p></div>' : '') +
      '</main>';
  }

  /* ---------- Auswertung ---------- */
  function score(s) {
    var r = { n: 0, correct: 0, critical: 0, cautious: 0, strict: 0, rows: [] };
    H.forEach(function (h) {
      var v = s.ratings[h.id] && s.ratings[h.id].value; var exp = h.key; if (!v) return; r.n++;
      var ok = v === exp; if (ok) r.correct++;
      if (v === 'geeignet' && exp !== 'geeignet') r.critical++;
      if (exp === 'unklar' && v === 'ungeeignet') r.cautious++;
      if (exp === 'geeignet' && v !== 'geeignet') r.strict++;
      r.rows.push({ id: h.id, name: h.name, value: v, expected: exp, correct: ok });
    });
    return r;
  }
  function viewAdmin() {
    var keys = Object.keys(sessions);
    return '<main class="wide"><h1>Auswertung (nur für die Testleitung)</h1><p class="help">Daten aus diesem Browser. Ergebnisse anderer Geräte über „Ergebnis kopieren“ unten einfügen.</p>' +
      '<table class="tbl wide"><thead><tr><th>Testperson</th><th>Eingeschätzt</th><th>Richtig</th><th>Kritische Fehler</th><th>Vorsichtig (unklar→ungeeignet)</th><th>Zu streng</th><th>Buchung</th><th>Sicherheit</th></tr></thead><tbody>' +
      keys.map(function (k) { var s = sessions[k], r = score(s), dh = s.decision.hotel; return '<tr><td>' + esc(k) + '</td><td>' + r.n + '/10</td><td>' + r.correct + '</td><td>' + r.critical + '</td><td>' + r.cautious + '</td><td>' + r.strict + '</td><td>' + esc(dh === 'keine' ? 'keine' : (byId[dh] ? byId[dh].name : '–')) + '</td><td>' + esc(s.decision.confidence || '–') + '</td></tr>'; }).join('') +
      '</tbody></table><p><button class="btn primary" data-action="export-csv">Alle Einstufungen als CSV</button> <button class="btn secondary" data-action="export-all">Alle Daten als JSON</button> <a class="btn secondary" href="#/test">Neue Testperson</a></p>' +
      '<form class="card" data-form="import"><label for="imp">Ergebnis eines anderen Geräts einfügen (JSON)</label><textarea id="imp" rows="4"></textarea><button class="btn secondary" type="submit">Hinzufügen</button></form></main>';
  }

  /* ---------- Export ---------- */
  function download(name, text, type) { var b = new Blob([text], { type: type }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function csvAll() {
    var lines = ['testperson;hotel_id;hotel;einstufung;erwartet;richtig;zeitpunkt'];
    Object.keys(sessions).forEach(function (k) { var s = sessions[k]; H.forEach(function (h) { var r = s.ratings[h.id]; if (r) lines.push([k, h.id, h.name, r.value, h.key, r.value === h.key ? 1 : 0, r.t].join(';')); }); });
    return lines.join('\n');
  }

  /* ---------- Rendering ---------- */
  function render() {
    var r = route(), html;
    if (r === '/auswertung') html = viewAdmin();
    else if (CFG.testMode && (!state || r === '/test')) html = viewTestStart();
    else if (r === '/ergebnisse') html = viewResults();
    else if (r.indexOf('/hotel/') === 0) html = viewHotel(parseInt(r.split('/')[2], 10));
    else if (r === '/abschluss') html = viewFinish();
    else html = viewHome();
    if (ui.profileOpen) html += viewProfile();
    if (ui.scenarioOpen) html += '<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="sc-title"><div class="modal"><div class="modal-head"><span></span><button class="icon" data-action="scenario-close" aria-label="Schließen">×</button></div><div class="modal-body">' + scenarioHTML() + '</div></div></div>';
    if (ui.toast) html += '<div class="toast" role="status">' + esc(ui.toast) + '</div>';
    // Fokus und Scrollpositionen merken, damit die Ansicht beim Neuzeichnen nicht springt
    var ae = document.activeElement, focusSel = null, selStart = null;
    if (ae && ae !== document.body && app.contains(ae)) {
      if (ae.id) focusSel = '#' + ae.id;
      else ['data-trip', 'data-bool', 'data-none', 'data-num', 'data-text', 'data-dec'].some(function (a) { if (ae.hasAttribute(a)) { focusSel = '[' + a + '="' + ae.getAttribute(a) + '"]'; return true; } });
      if (!focusSel && ae.hasAttribute('data-radio')) focusSel = '[data-radio="' + ae.getAttribute('data-radio') + '"][value="' + ae.value + '"]';
      if (!focusSel && ae.hasAttribute('data-rate')) focusSel = '[data-rate="' + ae.getAttribute('data-rate') + '"][data-value="' + ae.getAttribute('data-value') + '"]';
      try { selStart = ae.selectionStart; } catch (e) { selStart = null; }
    }
    var winY = window.scrollY, oldSide = document.querySelector('.sidebar'), sideTop = oldSide ? oldSide.scrollTop : 0;
    var oldModal = document.querySelector('.modal-body'), mTop = oldModal ? oldModal.scrollTop : 0;
    app.innerHTML = html;
    var ns = document.querySelector('.sidebar'); if (ns) ns.scrollTop = sideTop;
    var nm = document.querySelector('.modal-body'); if (nm) nm.scrollTop = mTop;
    window.scrollTo(0, winY);
    if (focusSel) { var el = app.querySelector(focusSel); if (el) { el.focus({ preventScroll: true }); try { if (selStart !== null && el.setSelectionRange) el.setSelectionRange(selStart, selStart); } catch (e) { } } }
  }

  /* ---------- Ereignisse ---------- */
  app.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-action],[data-rate]'); if (!t) return;
    if (t.dataset.rate) { var id = t.dataset.rate, v = t.dataset.value; state.ratings[id] = { value: v, t: new Date().toISOString() }; log('rating', { hotel: +id, value: v }); render(); return; }
    var a = t.dataset.action;
    if (a === 'search') { go('/ergebnisse'); }
    else if (a === 'profile') { ui.draft = JSON.parse(JSON.stringify(state.profile)); ui.errors = []; ui.profileOpen = true; log('profile_open'); render(); }
    else if (a === 'profile-cancel') { ui.profileOpen = false; log('profile_cancel'); render(); }
    else if (a === 'profile-save') {
      ui.errors = validateProfile(ui.draft);
      if (ui.errors.length) { render(); var m = document.querySelector('.modal-body'); if (m) m.scrollTop = 0; return; }
      ui.draft.saved = true; state.profile = ui.draft; ui.profileOpen = false; log('profile_saved', JSON.parse(JSON.stringify(state.profile))); render();
    }
    else if (a === 'scenario') { ui.scenarioOpen = true; log('scenario_open'); render(); }
    else if (a === 'scenario-close') { ui.scenarioOpen = false; render(); }
    else if (a === 'finish') { go('/abschluss'); }
    else if (a === 'book') { toast('Eine Buchung ist im Prototyp nicht möglich.'); }
    else if (a === 'export-json') { download('stayfinder-' + state.participant + '.json', JSON.stringify(state, null, 2), 'application/json'); }
    else if (a === 'copy-json') { var txt = JSON.stringify(state); if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('Ergebnis kopiert.'); }, function () { toast('Kopieren nicht möglich – bitte herunterladen.'); }); }
    else if (a === 'export-csv') { download('stayfinder-einstufungen.csv', csvAll(), 'text/csv'); }
    else if (a === 'export-all') { download('stayfinder-alle.json', JSON.stringify(sessions, null, 2), 'application/json'); }
  });
  app.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.dataset.bool) {
      set(ui.draft, t.dataset.bool, t.checked);
      if (t.dataset.bool === 'aids.none' && t.checked) { ['rollator', 'crutches', 'manualWc', 'electricWc', 'other'].forEach(function (k) { ui.draft.aids[k] = false; }); }
      if (t.dataset.bool.indexOf('aids.') === 0 && t.dataset.bool !== 'aids.none' && t.checked) ui.draft.aids.none = false;
      render(); return;
    }
    if (t.dataset.none) { var f = get(ui.draft, t.dataset.none); f.none = t.checked; if (t.checked) f.val = ''; render(); if (!t.checked) { var inp = document.querySelector('[data-num="' + t.dataset.none + '"]'); if (inp) inp.focus(); } return; }
    if (t.dataset.trip) { set(state.trip, t.dataset.trip, t.checked); log('trip', { path: t.dataset.trip, value: t.checked }); render(); return; }
    if (t.dataset.radio) { state[t.dataset.radio] = t.value; log(t.dataset.radio, t.value); render(); return; }
    if (t.dataset.dec) { state.decision[t.dataset.dec] = t.value; persist(); return; }
    if (t.dataset.text === 'sort') { state.sort = t.value; log('sort', t.value); render(); return; }
  });
  app.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.dataset.num) { get(ui.draft, t.dataset.num).val = t.value; return; }
    if (t.dataset.text && t.dataset.text !== 'sort') { state[t.dataset.text] = t.value; persist(); render(); return; }
    if (t.dataset.dec === 'comment') { state.decision.comment = t.value; persist(); }
  });
  app.addEventListener('submit', function (ev) {
    ev.preventDefault(); var f = ev.target.dataset.form;
    if (f === 'start') { var pid = ev.target.pid.value.trim(); if (!pid) return; state = sessions[pid] || newState(pid); persist(); log('start'); go('/'); render(); }
    else if (f === 'finish') { state.finished = new Date().toISOString(); log('finish', state.decision); render(); }
    else if (f === 'import') { try { var o = JSON.parse(document.getElementById('imp').value); if (o.participant) { sessions[o.participant] = o; save(STORE, sessions); render(); } } catch (e) { toast('Ungültige Daten.'); } }
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { if (ui.profileOpen) { ui.profileOpen = false; render(); } else if (ui.scenarioOpen) { ui.scenarioOpen = false; render(); } } });
  window.addEventListener('hashchange', function () { if (state) log('view', route()); render(); window.scrollTo(0, 0); });
  render();
})();