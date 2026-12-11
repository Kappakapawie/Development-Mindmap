const test = require('node:test');
const assert = require('node:assert/strict');
const { openMap, closeBrowser } = require('./support/page.js');

test.after(closeBrowser);

const ev = (id, at, body) => ({ id, at, ...body });
const orca = [
  ev('e1', '2026-12-11T10:00:00Z', { type: 'project.setup', name: 'Whale' }),
  ev('e2', '2026-12-11T10:01:00Z', { type: 'branch.added', branch: 'b1', name: 'Orca unit' }),
  ev('e3', '2026-12-11T10:02:00Z', { type: 'branch.added', branch: 'b2', name: 'Tide system' }),
  ev('e4', '2026-12-11T10:03:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca unit', status: 'done' }),
  ev('e5', '2026-12-11T10:04:00Z', { type: 'task.added', branch: 'b1', task: 't2', title: 'Balance orca damage', status: 'in-progress' }),
  ev('e6', '2026-12-11T10:05:00Z', { type: 'task.added', branch: 'b2', task: 't3', title: 'Add tides', status: 'todo' }),
];

test('the map shows the project in the centre, a branch per subject and its tasks in order', async () => {
  const { page, errors, close } = await openMap({ events: orca });
  await page.locator('svg .task').first().waitFor();
  assert.equal(await page.locator('svg .project').textContent(), 'Whale');
  assert.deepEqual(await page.locator('svg .branch text').allTextContents(), ['Orca unit', 'Tide system']);
  assert.deepEqual((await page.locator('svg .task text').allTextContents()).sort(),
    ['Add orca unit', 'Add tides', 'Balance orca damage']);
  // The centre sits closer to the middle than any task, and later tasks sit further out.
  const dist = async sel => page.locator(sel).evaluate(g => {
    const m = g.transform.baseVal.consolidate().matrix; return Math.hypot(m.e, m.f);
  });
  assert.equal(await dist('svg .project'), 0);
  const task = title => `svg .task:has(text:text-is("${title}"))`;
  assert.ok(await dist(task('Add orca unit')) < await dist(task('Balance orca damage')));
  assert.deepEqual(errors, []);
  await close();
});

test('each task shows its status as a colour, and dropped tasks are struck through', async () => {
  const expected = { todo: 'rgb(138, 143, 152)', 'in-progress': 'rgb(47, 111, 222)', done: 'rgb(46, 158, 91)',
    blocked: 'rgb(214, 69, 69)', dropped: 'rgb(185, 188, 194)' };
  const events = [ev('e1', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b1', name: 'Orca unit' })];
  Object.keys(expected).forEach((status, i) => events.push(
    ev('e2' + i, `2026-12-11T10:0${i + 1}:00Z`, { type: 'task.added', branch: 'b1', task: 't' + i, title: 'Task ' + status, status })));
  const { page, close } = await openMap({ events });
  await page.locator('svg .task').first().waitFor();
  for (const [status, colour] of Object.entries(expected)) {
    const node = page.locator(`svg .task:has(text:text-is("Task ${status}"))`);
    assert.equal(await node.locator('circle').evaluate(c => getComputedStyle(c).fill), colour, status);
    const deco = await node.locator('text').evaluate(t => getComputedStyle(t).textDecorationLine);
    assert.equal(deco === 'line-through', status === 'dropped', status);
  }
  await close();
});

test('a new event arriving while the page is open is drawn without a reload', async () => {
  const { page, close } = await openMap({ events: orca });
  await page.locator('svg .task').first().waitFor();
  await page.evaluate(() => window.__standIn.add({ id: 'e7', at: '2026-12-11T10:06:00Z',
    type: 'task.added', branch: 'b2', task: 't4', title: 'Add rip currents', status: 'todo' }));
  await page.locator('svg .task text', { hasText: 'Add rip currents' }).waitFor();
  await page.evaluate(() => window.__standIn.add({ id: 'e8', at: '2026-12-11T10:07:00Z',
    type: 'task.status', task: 't3', status: 'done' }));
  await page.locator('svg .task.done text', { hasText: 'Add tides' }).waitFor();
  assert.equal(await page.locator('svg .task').count(), 4);
  await close();
});

const notice = page => page.locator('#notice');

test('a map with no events, or with a project but no tasks, says there are no tasks yet', async () => {
  for (const events of [[], orca.slice(0, 3)]) {
    const { page, close } = await openMap({ events });
    await page.locator('#notice', { hasText: 'No tasks yet' }).waitFor();
    assert.equal(await page.locator('svg .task').count(), 0);
    await close();
  }
});

test('the empty state clears once the first task arrives', async () => {
  const { page, close } = await openMap({ events: orca.slice(0, 3) });
  await page.locator('#notice', { hasText: 'No tasks yet' }).waitFor();
  await page.evaluate(() => window.__standIn.add({ id: 'e9', at: '2026-12-11T11:00:00Z',
    type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca unit' }));
  await page.locator('svg .task').first().waitFor();
  assert.equal(await notice(page).isVisible(), false);
  await close();
});

test('the page says it is loading, and after 10 seconds without data that it cannot reach it yet', async () => {
  const { page, close } = await openMap({ mode: 'silent', clock: true });
  await page.clock.runFor(100);
  assert.equal(await notice(page).textContent(), 'Loading map…');
  await page.clock.runFor(9_000);
  assert.equal(await notice(page).textContent(), 'Loading map…');
  await page.clock.runFor(1_000);
  assert.match(await notice(page).textContent(), /can't be reached yet/);
  await close();
});

test('the page says so when the data cannot be loaded', async () => {
  const { page, close } = await openMap({ mode: 'error' });
  await page.locator('#notice', { hasText: "can't be loaded right now" }).waitFor();
  await close();
});

test('the page says so when this view has no database', async () => {
  const { page, close } = await openMap({ mode: 'null' });
  await page.locator('#notice', { hasText: "can't be loaded in this view" }).waitFor();
  await close();
});

test('markup in event text is shown as text, never run or rendered', async () => {
  const events = [
    ev('e1', '2026-12-11T10:00:00Z', { type: 'project.setup', name: '<i>Whale</i>' }),
    ev('e2', '2026-12-11T10:01:00Z', { type: 'branch.added', branch: 'b1', name: '<b>Orca</b>' }),
    ev('e3', '2026-12-11T10:02:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: '<img src=x onerror="window.pwned=1">' }),
  ];
  const { page, close } = await openMap({ events });
  await page.locator('svg .task').first().waitFor();
  assert.equal(await page.locator('svg .task text').textContent(), '<img src=x onerror="window.pwned=1">');
  assert.equal(await page.locator('svg .branch text').textContent(), '<b>Orca</b>');
  assert.equal(await page.locator('#title').textContent(), '<i>Whale</i>');
  assert.equal(await page.locator('img, svg b, svg i, h1 i').count(), 0);
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  await close();
});

test('the same events are always laid out the same way', async () => {
  const { fixtureEvents } = require('../tools/fixture.js');
  const positions = async () => {
    const { page, close } = await openMap({ events: fixtureEvents() });
    await page.locator('svg .task').first().waitFor();
    const all = await page.locator('svg .task').evaluateAll(gs => gs.map(g =>
      g.querySelector('text').textContent + '@' + g.getAttribute('transform')));
    await close();
    return all.sort();
  };
  const first = await positions();
  assert.ok(first.length >= 190);
  assert.deepEqual(await positions(), first);
});
