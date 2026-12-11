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
  assert.deepEqual(map.branches, [
    { id: 'b-orca', name: 'Orca unit', tasks: [
      { id: 't1', title: 'Add orca unit', summary: 'New enemy', status: 'todo' },
    ] },
  ]);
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
