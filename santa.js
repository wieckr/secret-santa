/*
 * The picking rules. No page code in here, so it can be tested on its own.
 *
 * To change who is playing, edit FAMILIES. Each inner list is one set of
 * siblings; siblings never pick each other. Changing the names (or SEED)
 * reshuffles every year's picks, so do it before anyone has looked.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Santa = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const FAMILIES = [
    ['Lexi', 'Rylee', 'Henry'],
    ['Aiden', 'Ethan'],
    ['Penn', 'Murphy', 'Perry'],
    ['Graham'],
  ];

  // The order the names appear on screen.
  const KIDS = ['Lexi', 'Aiden', 'Rylee', 'Henry', 'Ethan', 'Penn', 'Murphy', 'Perry', 'Graham'];

  // First Christmas this was used. Later years build on the year before,
  // so nobody gets the same person two years in a row.
  const FIRST_YEAR = 2026;

  const SEED = 'grandkids-secret-santa';

  const familyOf = {};
  FAMILIES.forEach((family, i) => family.forEach((name) => (familyOf[name] = i)));

  function areSiblings(a, b) {
    return a !== b && familyOf[a] === familyOf[b];
  }

  // Text -> number, and a small random generator that always gives the same
  // sequence for the same starting number. Whole-number maths only, so every
  // phone and browser agrees.
  function hashString(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // Everyone stands in one big circle and gives to the person on their left.
  // One circle means nobody picks themselves, no two people just swap, and on
  // exchange day the turns can pass from person to person through everyone.
  function drawOnce(year, previous) {
    const rng = mulberry32(hashString(SEED + ':' + year));
    for (let attempt = 0; attempt < 200000; attempt++) {
      const ring = shuffled(KIDS, rng);
      let ok = true;
      for (let i = 0; i < ring.length && ok; i++) {
        const giver = ring[i];
        const receiver = ring[(i + 1) % ring.length];
        if (areSiblings(giver, receiver)) ok = false;
        else if (previous && previous[giver] === receiver) ok = false;
      }
      if (!ok) continue;
      const draw = {};
      ring.forEach((giver, i) => (draw[giver] = ring[(i + 1) % ring.length]));
      return draw;
    }
    throw new Error('Could not find a valid draw for ' + year);
  }

  const cache = new Map();

  // { giver: receiver } for that Christmas. Same answer every time for a year.
  function drawForYear(year) {
    year = Math.trunc(year);
    if (cache.has(year)) return cache.get(year);
    if (year <= FIRST_YEAR) {
      cache.set(year, drawOnce(year, null));
      return cache.get(year);
    }
    let y = year;
    while (!cache.has(y - 1) && y - 1 > FIRST_YEAR) y--;
    for (let k = y - 1; k <= year; k++) {
      if (cache.has(k)) continue;
      cache.set(k, drawOnce(k, k > FIRST_YEAR ? cache.get(k - 1) : null));
    }
    return cache.get(year);
  }

  // { receiver: giver }
  function santasForYear(year) {
    const draw = drawForYear(year);
    const santaOf = {};
    Object.keys(draw).forEach((giver) => (santaOf[draw[giver]] = giver));
    return santaOf;
  }

  return { FAMILIES, KIDS, FIRST_YEAR, areSiblings, drawForYear, santasForYear };
});
