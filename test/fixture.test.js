const test = require('node:test');
const assert = require('node:assert/strict');
const { fold, STATUSES } = require('../page/fold.js');
const { fixtureEvents } = require('../tools/fixture.js');

test('the fixture project folds without skipped events into about 200 tasks over 10 branches', () => {
  const map = fold(fixtureEvents());
  assert.equal(map.skipped, 0);
  assert.equal(map.branches.length, 10);
  const tasks = map.branches.flatMap(b => b.tasks);
  assert.ok(tasks.length >= 190 && tasks.length <= 210, `${tasks.length} tasks`);
  for (const s of STATUSES) assert.ok(tasks.some(t => t.status === s), `has a ${s} task`);
});

test('the fixture is the same every time it is generated', () => {
  assert.deepEqual(fixtureEvents(), fixtureEvents());
});
