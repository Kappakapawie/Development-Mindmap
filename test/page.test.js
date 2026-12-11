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

const detailed = [
  ev('e1', '2026-12-11T10:00:00Z', { type: 'project.setup', name: 'Whale' }),
  ev('e2', '2026-12-11T10:01:00Z', { type: 'branch.added', branch: 'b1', name: 'Orca unit' }),
  ev('e3', '2026-12-11T10:02:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca unit',
    summary: 'A new enemy that rams towers.', phase: 'M1' }),
  ev('e4', '2026-12-11T10:03:00Z', { type: 'task.status', task: 't1', status: 'in-progress' }),
  ev('e5', '2026-12-11T10:04:00Z', { type: 'task.note', task: 't1', text: 'Sprite and movement done.', links: [
    { label: 'Commit 1a2b3c', url: 'https://github.com/example/whale/commit/1a2b3c' },
    { label: 'Sneaky', url: 'javascript:alert(1)' },
    { label: 'Plain http', url: 'http://example.com/spec' },
  ] }),
  ev('e6', '2026-12-11T10:05:00Z', { type: 'task.status', task: 't1', status: 'done', note: 'Shipped in build 12.' }),
];
const taskNode = (page, title) => page.locator(`svg .task:has(text:text-is("${title}")) circle`);

test('hovering a task shows a popup with its title, status, summary and phase', async () => {
  const { page, close } = await openMap({ events: detailed });
  await taskNode(page, 'Add orca unit').hover();
  const popup = page.getByRole('tooltip');
  await popup.waitFor();
  const text = await popup.textContent();
  for (const part of ['Add orca unit', 'Done', 'A new enemy that rams towers.', 'M1']) assert.ok(text.includes(part), part);
  await page.mouse.move(5, 5);
  await popup.waitFor({ state: 'hidden' });
  await close();
});

test('clicking a task opens a card with its history in order, and it can be closed', async () => {
  const { page, close } = await openMap({ events: detailed });
  await taskNode(page, 'Add orca unit').click();
  const card = page.getByRole('dialog', { name: 'Add orca unit' });
  await card.waitFor();
  const items = await card.locator('li').allTextContents();
  assert.equal(items.length, 4);
  assert.match(items[0], /Added/);
  assert.match(items[1], /In progress/);
  assert.match(items[2], /Sprite and movement done\./);
  assert.match(items[3], /Done/);
  assert.match(items[3], /Shipped in build 12\./);
  await card.getByRole('button', { name: 'Close' }).click();
  await card.waitFor({ state: 'hidden' });
  await taskNode(page, 'Add orca unit').click();
  await card.waitFor();
  await page.keyboard.press('Escape');
  await card.waitFor({ state: 'hidden' });
  await close();
});

test('only https links in a history are clickable; others are shown as text', async () => {
  const { page, close } = await openMap({ events: detailed });
  await taskNode(page, 'Add orca unit').click();
  const card = page.getByRole('dialog', { name: 'Add orca unit' });
  await card.waitFor();
  const links = card.getByRole('link');
  assert.equal(await links.count(), 1);
  assert.equal(await links.first().textContent(), 'Commit 1a2b3c');
  assert.equal(await links.first().getAttribute('href'), 'https://github.com/example/whale/commit/1a2b3c');
  const text = await card.textContent();
  assert.ok(text.includes('Sneaky') && text.includes('Plain http'));
  await close();
});

test('markup in a task note or summary is shown as text in the popup and the card', async () => {
  const events = [
    ev('e1', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b1', name: 'Orca' }),
    ev('e2', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'T', summary: '<b>bold</b>' }),
    ev('e3', '2026-12-11T10:02:00Z', { type: 'task.note', task: 't1', text: '<img src=x onerror="window.pwned=1">',
      links: [{ label: '<i>x</i>', url: 'https://example.com' }] }),
  ];
  const { page, close } = await openMap({ events });
  await taskNode(page, 'T').hover();
  await page.getByRole('tooltip').waitFor();
  await taskNode(page, 'T').click();
  await page.getByRole('dialog').waitFor();
  assert.equal(await page.locator('#popup b, #card img, #card i, #card b').count(), 0);
  assert.ok((await page.getByRole('dialog').textContent()).includes('<img src=x onerror="window.pwned=1">'));
  assert.equal(await page.evaluate(() => window.pwned), undefined);
  await close();
});

test('a keyboard user can focus a task to see its popup and press Enter to open its card', async () => {
  const { page, close } = await openMap({ events: detailed });
  await page.getByRole('button', { name: 'Add orca unit, Done' }).focus();
  await page.getByRole('tooltip').waitFor();
  await page.keyboard.press('Enter');
  await page.getByRole('dialog', { name: 'Add orca unit' }).waitFor();
  await close();
});

const blocking = [
  ev('e1', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b1', name: 'Orca unit' }),
  ev('e2', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b2', name: 'Tide system' }),
  ev('e3', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca', status: 'blocked' }),
  ev('e4', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b2', task: 't2', title: 'Add tides' }),
  ev('e5', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b2', task: 't3', title: 'Add currents' }),
  ev('e6', '2026-12-11T10:02:00Z', { type: 'task.blocked', task: 't1', by: ['t2', 't3'] }),
];

// Where an arrow starts and ends, and where the dots of two tasks are, in page coordinates.
async function arrowEnds(page) {
  return page.locator('svg .blockers path').evaluateAll(paths => paths.map(p => {
    const m = p.getScreenCTM(), len = p.getTotalLength();
    const at = d => { const q = p.getPointAtLength(d); return { x: q.x * m.a + m.e, y: q.y * m.d + m.f }; };
    return { start: at(0), end: at(len), colour: getComputedStyle(p).stroke };
  }));
}
async function dotAt(page, title) {
  const b = await page.locator(`svg .task:has(text:text-is("${title}")) circle`).boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
const near = (a, b, px) => Math.hypot(a.x - b.x, a.y - b.y) <= px;

test('each blocker is a red arrow from the blocking task to the blocked one, also across branches', async () => {
  const { page, close } = await openMap({ events: blocking });
  await page.locator('svg .blockers path').first().waitFor();
  const arrows = await arrowEnds(page);
  assert.equal(arrows.length, 2);
  const orca = await dotAt(page, 'Add orca');
  for (const blocker of ['Add tides', 'Add currents']) {
    const from = await dotAt(page, blocker);
    const arrow = arrows.find(a => near(a.start, from, 20));
    assert.ok(arrow, `an arrow starts at ${blocker}`);
    assert.ok(near(arrow.end, orca, 20), `the arrow from ${blocker} ends at Add orca`);
    assert.equal(arrow.colour, 'rgb(214, 69, 69)');
  }
  await close();
});

test('an arrow disappears when its task is unblocked', async () => {
  const { page, close } = await openMap({ events: blocking });
  await page.locator('svg .blockers path').first().waitFor();
  await page.evaluate(() => window.__standIn.add({ id: 'e7', at: '2026-12-11T10:03:00Z',
    type: 'task.unblocked', task: 't1', by: ['t2'] }));
  await page.waitForFunction(() => document.querySelectorAll('svg .blockers path').length === 1);
  await close();
});

test('the card lists what blocks a task, and its history names blocking and unblocking', async () => {
  const events = [...blocking, ev('e7', '2026-12-11T10:03:00Z', { type: 'task.unblocked', task: 't1', by: ['t2'] })];
  const { page, close } = await openMap({ events });
  await taskNode(page, 'Add orca').click();
  const card = page.getByRole('dialog', { name: 'Add orca' });
  await card.waitFor();
  assert.deepEqual(await card.getByRole('list', { name: 'Blocked by' }).getByRole('listitem').allTextContents(), ['Add currents']);
  const history = await card.getByRole('list', { name: 'History' }).getByRole('listitem').allTextContents();
  assert.match(history[1], /Blocked by Add tides, Add currents/);
  assert.match(history[2], /Unblocked from Add tides/);
  await close();
});

test('the map fits inside the window, and beside the card when one is open', async () => {
  const { page, close } = await openMap({ events: detailed });
  await page.locator('svg .task').first().waitFor();
  const inside = async () => {
    const box = await page.locator('#map').boundingBox();
    return box.y + box.height <= 800 + 1 && box.x + box.width <= 1200 + 1;
  };
  assert.ok(await inside(), 'map inside the window');
  await taskNode(page, 'Add orca unit').click();
  await page.getByRole('dialog').waitFor();
  assert.ok(await inside(), 'map inside the window with the card open');
  const map = await page.locator('#map').boundingBox(), card = await page.getByRole('dialog').boundingBox();
  assert.ok(map.x + map.width <= card.x + 1, 'map ends where the card begins');
  await close();
});

const collapsible = [
  ev('e1', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b1', name: 'Orca unit' }),
  ev('e2', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b2', name: 'Tide system' }),
  ev('e3', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca', status: 'done' }),
  ev('e4', '2026-12-11T10:02:00Z', { type: 'task.added', branch: 'b1', task: 't2', title: 'Balance orca' }),
  ev('e5', '2026-12-11T10:03:00Z', { type: 'task.added', branch: 'b1', task: 't3', title: 'Polish orca' }),
  ev('e6', '2026-12-11T10:04:00Z', { type: 'task.added', branch: 'b2', task: 't4', title: 'Add tides' }),
];
const shownTasks = async page => (await page.locator('svg .task text:not(.hidden-count)').allTextContents()).sort();
const branchButton = (page, name) => page.getByRole('button', { name, exact: true });

test('clicking a branch collapses it, shows how many tasks it hides, and clicking again expands it', async () => {
  const { page, close } = await openMap({ events: collapsible });
  await page.locator('svg .task').first().waitFor();
  const orca = branchButton(page, 'Orca unit');
  assert.equal(await orca.getAttribute('aria-expanded'), 'true');
  await orca.click();
  await page.waitForFunction(() => document.querySelectorAll('svg .task').length === 1);
  assert.deepEqual(await shownTasks(page), ['Add tides']);
  assert.equal(await orca.getAttribute('aria-expanded'), 'false');
  assert.equal(await page.locator('svg .branch .hidden-count').textContent(), '+3');
  await orca.click();
  await page.waitForFunction(() => document.querySelectorAll('svg .task').length === 4);
  assert.equal(await page.locator('svg .hidden-count').count(), 0);
  await close();
});

test('a task can be collapsed from its card, hiding only the tasks beyond it', async () => {
  const { page, close } = await openMap({ events: collapsible });
  await taskNode(page, 'Add orca').click();
  await page.getByRole('button', { name: "Collapse what's beyond" }).click();
  await page.waitForFunction(() => document.querySelectorAll('svg .task').length === 2);
  assert.deepEqual(await shownTasks(page), ['Add orca', 'Add tides']);
  assert.equal(await page.locator('svg .task .hidden-count').textContent(), '+2');
  await page.getByRole('button', { name: "Expand what's beyond" }).click();
  await page.waitForFunction(() => document.querySelectorAll('svg .task').length === 4);
  await close();
});

test('collapsed nodes are remembered after a reload', async () => {
  const { page, close } = await openMap({ events: collapsible });
  await page.locator('svg .task').first().waitFor();
  await branchButton(page, 'Tide system').click();
  await page.waitForFunction(() => document.querySelectorAll('svg .task').length === 3);
  await page.waitForTimeout(200); // let the save land
  await page.reload();
  await page.locator('svg .task').first().waitFor();
  await page.waitForFunction(() => document.querySelectorAll('svg .task').length === 3);
  assert.deepEqual(await shownTasks(page), ['Add orca', 'Balance orca', 'Polish orca']);
  await close();
});

test("one viewer's collapsed nodes do not change what another viewer sees", async () => {
  const store = new Map();
  const first = await openMap({ events: collapsible, store, viewer: { id: 'viewer-1', canWrite: true } });
  await first.page.locator('svg .task').first().waitFor();
  await branchButton(first.page, 'Orca unit').click();
  await first.page.waitForFunction(() => document.querySelectorAll('svg .task').length === 1);
  await first.page.waitForTimeout(200);
  const second = await openMap({ events: collapsible, store, viewer: { id: 'viewer-2', canWrite: true } });
  await second.page.locator('svg .task').first().waitFor();
  await second.page.waitForTimeout(200);
  assert.equal(await second.page.locator('svg .task').count(), 4);
  await first.close(); await second.close();
});

test('a viewer who cannot save, or has no id, can still collapse nodes for this visit', async () => {
  for (const viewer of [{ id: 'viewer-3', canWrite: false }, { id: null, canWrite: false }]) {
    const { page, errors, close } = await openMap({ events: collapsible, viewer });
    await page.locator('svg .task').first().waitFor();
    await branchButton(page, 'Orca unit').click();
    await page.waitForFunction(() => document.querySelectorAll('svg .task').length === 1);
    await branchButton(page, 'Tide system').click();
    await page.waitForFunction(() => document.querySelectorAll('svg .task').length === 0);
    await page.waitForTimeout(100);
    assert.deepEqual(errors, [], JSON.stringify(viewer));
    await close();
  }
});
