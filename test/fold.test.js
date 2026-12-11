const test = require('node:test');
const assert = require('node:assert/strict');
const { fold } = require('../page/fold.js');

const ev = (id, at, body) => ({ id, at, ...body });

test('a project with one branch and one task folds into a map', () => {
  const map = fold([
    ev('e1', '2026-12-11T10:00:00Z', { type: 'project.setup', name: 'Whale', description: 'A game' }),
    ev('e2', '2026-12-11T10:01:00Z', { type: 'branch.added', branch: 'b-orca', name: 'Orca unit' }),
    ev('e3', '2026-12-11T10:02:00Z', { type: 'task.added', branch: 'b-orca', task: 't1', title: 'Add orca unit', summary: 'New enemy', status: 'todo' }),
  ]);
  assert.deepEqual(map.project, { name: 'Whale', description: 'A game' });
  assert.deepEqual(map.branches.map(b => [b.id, b.name]), [['b-orca', 'Orca unit']]);
  const [task] = map.branches[0].tasks;
  assert.deepEqual([task.id, task.title, task.summary, task.status], ['t1', 'Add orca unit', 'New enemy', 'todo']);
  assert.equal(map.skipped, 0);
});

test('events are applied in time order, then id order, whatever order they arrive in', () => {
  const map = fold([
    ev('e5', '2026-12-11T10:03:00Z', { type: 'task.added', branch: 'b2', task: 't3', title: 'Third', status: 'todo' }),
    ev('e3', '2026-12-11T10:02:00Z', { type: 'task.added', branch: 'b1', task: 't2', title: 'Second', status: 'todo' }),
    ev('e2b', '2026-12-11T10:01:00Z', { type: 'branch.added', branch: 'b2', name: 'Two' }),
    ev('e2a', '2026-12-11T10:01:00Z', { type: 'branch.added', branch: 'b1', name: 'One' }),
    ev('e1', '2026-12-11T10:01:30Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'First', status: 'todo' }),
  ]);
  assert.deepEqual(map.branches.map(b => b.name), ['One', 'Two']);
  assert.deepEqual(map.branches[0].tasks.map(t => t.title), ['First', 'Second']);
  assert.deepEqual(map.branches[1].tasks.map(t => t.title), ['Third']);
});

const base = [
  ev('e1', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b1', name: 'Orca unit' }),
  ev('e2', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca', status: 'todo' }),
];

test('a status change moves the task to its new status', () => {
  const map = fold([...base,
    ev('e3', '2026-12-11T10:02:00Z', { type: 'task.status', task: 't1', status: 'in-progress' }),
    ev('e4', '2026-12-11T10:03:00Z', { type: 'task.status', task: 't1', status: 'done', note: 'Shipped' }),
  ]);
  assert.equal(map.branches[0].tasks[0].status, 'done');
});

test('every status is accepted: todo, in-progress, done, blocked, dropped', () => {
  for (const status of ['todo', 'in-progress', 'done', 'blocked', 'dropped']) {
    const map = fold([...base, ev('e3', '2026-12-11T10:02:00Z', { type: 'task.status', task: 't1', status })]);
    assert.equal(map.branches[0].tasks[0].status, status);
    assert.equal(map.skipped, 0);
  }
});

test('a renamed branch keeps its tasks under the new name', () => {
  const map = fold([...base,
    ev('e3', '2026-12-11T10:02:00Z', { type: 'branch.renamed', branch: 'b1', name: 'Orca' }),
  ]);
  assert.equal(map.branches[0].name, 'Orca');
  assert.deepEqual(map.branches[0].tasks.map(t => t.id), ['t1']);
});

test('malformed and unknown events are skipped and counted, and the rest still folds', () => {
  const bad = [
    ['unknown type', { type: 'task.exploded', task: 't1' }],
    ['task on a branch that does not exist', { type: 'task.added', branch: 'nope', task: 't9', title: 'X', status: 'todo' }],
    ['task without a title', { type: 'task.added', branch: 'b1', task: 't9', status: 'todo' }],
    ['task with an unknown status', { type: 'task.added', branch: 'b1', task: 't9', title: 'X', status: 'maybe' }],
    ['second task with the same id', { type: 'task.added', branch: 'b1', task: 't1', title: 'Again', status: 'todo' }],
    ['second branch with the same id', { type: 'branch.added', branch: 'b1', name: 'Again' }],
    ['branch without a name', { type: 'branch.added', branch: 'b9' }],
    ['status for a task that does not exist', { type: 'task.status', task: 'nope', status: 'done' }],
    ['unknown status', { type: 'task.status', task: 't1', status: 'finished' }],
    ['rename of a branch that does not exist', { type: 'branch.renamed', branch: 'nope', name: 'X' }],
    ['project without a name', { type: 'project.setup' }],
  ];
  for (const [why, body] of bad) {
    const map = fold([...base, ev('e9', '2026-12-11T10:05:00Z', body)]);
    assert.equal(map.skipped, 1, why);
    assert.deepEqual(map.branches.map(b => b.name), ['Orca unit'], why);
    assert.deepEqual(map.branches[0].tasks.map(t => [t.title, t.status]), [['Add orca', 'todo']], why);
  }
});

test('events that are not objects or have no time are skipped and counted', () => {
  const map = fold([...base, null, 'text', { id: 'e9', type: 'branch.added', branch: 'b2', name: 'No time' }]);
  assert.equal(map.skipped, 3);
  assert.equal(map.branches.length, 1);
});

test('a task added without a status starts as to do', () => {
  const map = fold([base[0], ev('e2', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca' })]);
  assert.equal(map.branches[0].tasks[0].status, 'todo');
});

test('a task keeps its phase, from when it was added or from a later phase change', () => {
  const map = fold([base[0],
    ev('e2', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca', phase: 'M1' }),
    ev('e3', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b1', task: 't2', title: 'Balance orca' }),
    ev('e4', '2026-12-11T10:02:00Z', { type: 'task.phase', task: 't2', phase: 'M2' }),
  ]);
  assert.deepEqual(map.branches[0].tasks.map(t => t.phase), ['M1', 'M2']);
});

test('a task carries its history: every event about it, in order', () => {
  const map = fold([...base,
    ev('e3', '2026-12-11T10:02:00Z', { type: 'task.status', task: 't1', status: 'in-progress' }),
    ev('e4', '2026-12-11T10:03:00Z', { type: 'task.note', task: 't1', text: 'Sprite done',
      links: [{ label: 'Commit 1a2b3c', url: 'https://github.com/x/y/commit/1a2b3c' }] }),
    ev('e5', '2026-12-11T10:04:00Z', { type: 'task.status', task: 't1', status: 'done', note: 'Shipped' }),
  ]);
  const history = map.branches[0].tasks[0].history;
  assert.deepEqual(history.map(h => [h.at, h.type]), [
    ['2026-12-11T10:01:00Z', 'task.added'], ['2026-12-11T10:02:00Z', 'task.status'],
    ['2026-12-11T10:03:00Z', 'task.note'], ['2026-12-11T10:04:00Z', 'task.status'],
  ]);
  assert.equal(history[2].text, 'Sprite done');
  assert.deepEqual(history[2].links, [{ label: 'Commit 1a2b3c', url: 'https://github.com/x/y/commit/1a2b3c' }]);
  assert.equal(history[3].note, 'Shipped');
  assert.equal(history[3].status, 'done');
});

test('malformed phase and note events are skipped and counted', () => {
  for (const body of [
    { type: 'task.phase', task: 'nope', phase: 'M1' },
    { type: 'task.phase', task: 't1' },
    { type: 'task.note', task: 'nope', text: 'x' },
    { type: 'task.note', task: 't1' },
    { type: 'task.note', task: 't1', text: 'x', links: 'https://a.b' },
    { type: 'task.note', task: 't1', text: 'x', links: [{ label: 'no url' }] },
  ]) {
    const map = fold([...base, ev('e9', '2026-12-11T10:05:00Z', body)]);
    assert.equal(map.skipped, 1, JSON.stringify(body));
    assert.equal(map.branches[0].tasks[0].history.length, 1, JSON.stringify(body));
  }
});

const twoBranches = [
  ev('e1', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b1', name: 'Orca unit' }),
  ev('e2', '2026-12-11T10:00:00Z', { type: 'branch.added', branch: 'b2', name: 'Tide system' }),
  ev('e3', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b1', task: 't1', title: 'Add orca' }),
  ev('e4', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b2', task: 't2', title: 'Add tides' }),
  ev('e5', '2026-12-11T10:01:00Z', { type: 'task.added', branch: 'b2', task: 't3', title: 'Add currents' }),
];
const blockedBy = (map, id) => map.branches.flatMap(b => b.tasks).find(t => t.id === id).blockedBy;

test('a task can be blocked by tasks on other branches, and unblocked again', () => {
  let map = fold([...twoBranches,
    ev('e6', '2026-12-11T10:02:00Z', { type: 'task.blocked', task: 't1', by: ['t2', 't3'] }),
  ]);
  assert.deepEqual(blockedBy(map, 't1'), ['t2', 't3']);
  assert.deepEqual(blockedBy(map, 't2'), []);

  map = fold([...twoBranches,
    ev('e6', '2026-12-11T10:02:00Z', { type: 'task.blocked', task: 't1', by: ['t2', 't3'] }),
    ev('e7', '2026-12-11T10:03:00Z', { type: 'task.blocked', task: 't1', by: ['t2'] }),
    ev('e8', '2026-12-11T10:04:00Z', { type: 'task.unblocked', task: 't1', by: ['t2'] }),
  ]);
  assert.deepEqual(blockedBy(map, 't1'), ['t3']);
  assert.equal(map.skipped, 0);
  const history = map.branches[0].tasks[0].history.map(h => h.type);
  assert.deepEqual(history, ['task.added', 'task.blocked', 'task.blocked', 'task.unblocked']);
});

test('malformed blocker events are skipped and counted', () => {
  for (const body of [
    { type: 'task.blocked', task: 'nope', by: ['t2'] },
    { type: 'task.blocked', task: 't1', by: ['nope'] },
    { type: 'task.blocked', task: 't1', by: ['t1'] },
    { type: 'task.blocked', task: 't1', by: [] },
    { type: 'task.blocked', task: 't1', by: 't2' },
    { type: 'task.unblocked', task: 't1' },
  ]) {
    const map = fold([...twoBranches, ev('e9', '2026-12-11T10:05:00Z', body)]);
    assert.equal(map.skipped, 1, JSON.stringify(body));
    assert.deepEqual(blockedBy(map, 't1'), [], JSON.stringify(body));
  }
});
