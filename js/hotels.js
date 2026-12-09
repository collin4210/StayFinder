/* StayFinder V2 – fiktive Testunterkünfte für den Nutzertest.
 * Alle Angaben sind erfunden. null = Angabe unbekannt.
 * key = erwartete Einstufung laut Lösungsschlüssel (wird Testpersonen nicht angezeigt).
 */
(function () {
  function base(o) {
    var b = {
      entrance: { pathWidth: 160, doorWidth: 95, steps: 0, stepHeight: 0, threshold: 1 },
      route: { corridor: 130, lift: { present: true, doorWidth: 90, cabinW: 110, cabinD: 140 }, threshold: 0 },
      room: { doorWidth: 92, doorThreshold: 0, bedArea: [150, 150], switchHeight: 95 },
      bath: {
        doorWidth: 92, doorThreshold: 0, wcArea: [150, 150], showerArea: [150, 150], showerLevel: true,
        sink: { top: 80, kneeH: 68, depth: 35 }, wcSeat: 47, mirrorSitting: true, showerSeat: true,
        wcGrabs: { left: true, right: true, height: 80 }, showerGrabs: { left: true, right: false, height: 85 }
      },
      extra: {
        parking: { disabled: true, distance: 15, nearStepFree: true },
        routesExtra: true, pool: null, changingSeat: null, fitness: null,
        counter: { height: 80, sittingComm: false }, revolvingDoor: false
      }
    };
    // tiefe Zusammenführung der Abweichungen
    (function merge(t, s) {
      Object.keys(s).forEach(function (k) {
        if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && t[k] && typeof t[k] === 'object') merge(t[k], s[k]);
        else t[k] = s[k];
      });
    })(b, o);
    return b;
  }

  window.HOTELS = [
    { id: 1, name: 'Hotel Lindenallee', district: 'Lindenthal', plz: '50931', stars: 4, rating: 8.7, word: 'Sehr gut', reviews: 212,
      price: 142, room: '104', floor: 1, amenities: ['WLAN', 'Frühstück', 'Aufzug'], centre: '3,1 km',
      desc: 'Ruhiges Stadthotel am Rand des Stadtwalds.', key: 'geeignet',
      data: base({ extra: { parking: { disabled: true, distance: 15 } } }) },

    { id: 2, name: 'Rheinterrassen Hotel', district: 'Deutz', plz: '50679', stars: 4, rating: 8.9, word: 'Sehr gut', reviews: 418,
      price: 158, room: '312', floor: 3, amenities: ['WLAN', 'Restaurant', 'Aufzug'], centre: '1,6 km',
      desc: 'Hotel am Rheinufer mit Blick auf den Dom.', key: 'geeignet',
      data: base({ room: { switchHeight: 110 }, bath: { mirrorSitting: false },
        extra: { parking: { disabled: false, distance: 30, nearStepFree: true }, pool: { entries: ['lift'] }, changingSeat: true,
          fitness: { stepFree: false }, counter: { height: 110, sittingComm: true } } }) },

    { id: 3, name: 'Hotel Altes Zollhaus', district: 'Altstadt', plz: '50667', stars: 3, rating: 8.4, word: 'Gut', reviews: 156,
      price: 129, room: '205', floor: 2, amenities: ['WLAN', 'Frühstück', 'Bar'], centre: '0,4 km',
      desc: 'Historisches Haus in der Altstadt.', key: 'ungeeignet',
      data: base({ entrance: { steps: 3, stepHeight: 16 },
        extra: { parking: { disabled: false, distance: null, nearStepFree: false }, routesExtra: false,
          counter: { height: 105, sittingComm: false }, revolvingDoor: true } }) },

    { id: 4, name: 'Hotel am Mediapark', district: 'Neustadt-Nord', plz: '50670', stars: 4, rating: 8.1, word: 'Gut', reviews: 301,
      price: 119, room: '418', floor: 4, amenities: ['WLAN', 'Fitnessraum', 'Aufzug'], centre: '1,3 km',
      desc: 'Business-Hotel direkt am Mediapark.', key: 'ungeeignet',
      data: base({ bath: { doorWidth: 70 }, extra: { fitness: { stepFree: true }, counter: { height: 78, sittingComm: false } } }) },

    { id: 5, name: 'Pension Severinstor', district: 'Südstadt', plz: '50678', stars: 2, rating: 8.6, word: 'Sehr gut', reviews: 97,
      price: 89, room: '21', floor: 2, amenities: ['WLAN', 'Frühstück'], centre: '1,8 km',
      desc: 'Familiengeführte Pension im Severinsviertel.', key: 'ungeeignet',
      data: base({ route: { lift: { present: false } },
        extra: { parking: { disabled: false, distance: null, nearStepFree: false }, routesExtra: false,
          counter: { height: 100, sittingComm: true } } }) },

    { id: 6, name: 'Hotel Belgisches Viertel', district: 'Neustadt-Süd', plz: '50672', stars: 3, rating: 8.3, word: 'Gut', reviews: 188,
      price: 112, room: '106', floor: 1, amenities: ['WLAN', 'Frühstück', 'Aufzug'], centre: '1,2 km',
      desc: 'Boutique-Hotel im Belgischen Viertel.', key: 'ungeeignet',
      data: base({ room: { doorWidth: 85 }, extra: { parking: null } }) },

    { id: 7, name: 'Ehrenfeld Loft Hotel', district: 'Ehrenfeld', plz: '50823', stars: 3, rating: 8.0, word: 'Gut', reviews: 143,
      price: 104, room: '3', floor: 0, amenities: ['WLAN', 'Café', 'Fahrradverleih'], centre: '3,4 km',
      desc: 'Umgebaute Fabriketage in Ehrenfeld.', key: 'ungeeignet',
      data: base({ entrance: { threshold: 4 }, route: { lift: { present: false } },
        extra: { parking: { disabled: false, distance: 30, nearStepFree: true }, counter: { height: 75, sittingComm: false } } }) },

    { id: 8, name: 'Domgarten Suites', district: 'Innenstadt', plz: '50667', stars: 4, rating: 8.8, word: 'Sehr gut', reviews: 367,
      price: 176, room: '207', floor: 2, amenities: ['Rollstuhlgerecht', 'WLAN', 'Frühstück'], centre: '0,3 km',
      desc: 'Rollstuhlgerechte Suiten in Domnähe.', key: 'ungeeignet', trap: true,
      data: base({ bath: { wcArea: [120, 120] },
        extra: { pool: { entries: ['lift', 'ramp'] }, changingSeat: true, fitness: { stepFree: true },
          counter: { height: 80, sittingComm: true } } }) },

    { id: 9, name: 'Hafenblick Hotel', district: 'Rheinauhafen', plz: '50678', stars: 4, rating: 8.5, word: 'Sehr gut', reviews: 254,
      price: 149, room: '502', floor: 5, amenities: ['WLAN', 'Restaurant', 'Aufzug'], centre: '1,9 km',
      desc: 'Modernes Hotel an den Kranhäusern.', key: 'unklar',
      data: base({ bath: { wcArea: null, showerArea: null },
        extra: { routesExtra: null, pool: { entries: ['stairs'] }, changingSeat: null, fitness: { stepFree: true }, counter: null } }) },

    { id: 10, name: 'Hotel Stadtwald', district: 'Sülz', plz: '50937', stars: 3, rating: 8.2, word: 'Gut', reviews: 121,
      price: 116, room: '112', floor: 1, amenities: ['WLAN', 'Frühstück', 'Aufzug'], centre: '3,6 km',
      desc: 'Kleines Hotel nahe dem Stadtwald.', key: 'unklar',
      data: base({ entrance: { threshold: null },
        extra: { parking: { disabled: false, distance: null, nearStepFree: false }, counter: { height: 85, sittingComm: true } } }) }
  ];

  // feste, gemischte Reihenfolge der Ergebnisliste ("Empfehlungen"), damit die Reihenfolge nichts verrät
  window.DEFAULT_ORDER = [3, 8, 1, 6, 9, 4, 2, 10, 5, 7];
})();
