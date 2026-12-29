// Run with: node tests/draw.test.js
// Checks the picking rules for many Christmases without printing who got whom.
const assert = require('node:assert');
const path = require('node:path');

const file = path.join(__dirname, '..', 'santa.js');
const fresh = () => {
  delete require.cache[require.resolve(file)];
  return require(file);
};

const Santa = fresh();
const { KIDS, FIRST_YEAR, areSiblings, drawForYear, santasForYear } = Santa;
const LAST = FIRST_YEAR + 60;

assert.strictEqual(KIDS.length, 9);
assert.ok(areSiblings('Lexi', 'Henry') && areSiblings('Aiden', 'Ethan') && areSiblings('Penn', 'Perry'));
assert.ok(!areSiblings('Graham', 'Lexi') && !areSiblings('Lexi', 'Lexi') && !areSiblings('Henry', 'Ethan'));

const seen = new Set();
for (let year = FIRST_YEAR; year <= LAST; year++) {
  const draw = drawForYear(year);

  // Everyone gives once and receives once.
  assert.deepStrictEqual(Object.keys(draw).sort(), KIDS.slice().sort(), `${year}: givers`);
  assert.deepStrictEqual(Object.values(draw).sort(), KIDS.slice().sort(), `${year}: receivers`);

  for (const giver of KIDS) {
    assert.notStrictEqual(draw[giver], giver, `${year}: ${giver} picked themselves`);
    assert.ok(!areSiblings(giver, draw[giver]), `${year}: sibling pick`);
    if (year > FIRST_YEAR) {
      assert.notStrictEqual(draw[giver], drawForYear(year - 1)[giver], `${year}: same pick as last year`);
    }
  }

  // One big circle: following the gifts from anyone reaches everyone.
  const visited = new Set();
  let at = KIDS[0];
  while (!visited.has(at)) {
    visited.add(at);
    at = draw[at];
  }
  assert.strictEqual(visited.size, KIDS.length, `${year}: not one circle`);

  const santaOf = santasForYear(year);
  for (const kid of KIDS) assert.strictEqual(draw[santaOf[kid]], kid, `${year}: santasForYear`);

  seen.add(JSON.stringify(draw));
}

// The same year always gives the same picks, whatever order years are asked for.
const again = fresh();
for (const year of [LAST, FIRST_YEAR + 7, FIRST_YEAR, FIRST_YEAR + 30, FIRST_YEAR + 1]) {
  assert.deepStrictEqual(again.drawForYear(year), drawForYear(year), `${year}: not repeatable`);
}

// Picks really do change from year to year.
assert.ok(seen.size > 55, `only ${seen.size} different draws in ${LAST - FIRST_YEAR + 1} years`);

console.log(`ok: ${LAST - FIRST_YEAR + 1} Christmases checked (${seen.size} different draws)`);
