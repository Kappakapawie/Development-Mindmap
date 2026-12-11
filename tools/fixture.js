// A made-up project's map events, for tests and for checking readability by eye.
// Deterministic: the same events every run. CLI: node tools/fixture.js > fixture.json
const SUBJECTS = [
  'Orca unit', 'Harpoon tower', 'Tide system', 'Wave spawner', 'Reef map',
  'Upgrade shop', 'Save system', 'Main menu', 'Audio', 'Tutorial',
];
const VERBS = [
  'Add', 'Balance damage of', 'Fix collision in', 'Polish visuals of', 'Tune speed of',
  'Rework', 'Add sounds to', 'Test', 'Balance cost of', 'Refactor',
];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function fixtureEvents() {
  const rand = rng(42);
  const events = [];
  let clock = Date.UTC(2026, 0, 5, 9, 0, 0);
  let n = 0;
  const push = body => {
    clock += 60_000 + Math.floor(rand() * 3_600_000);
    n++;
    events.push({ id: 'e' + String(n).padStart(5, '0'), at: new Date(clock).toISOString(), ...body });
  };

  push({ type: 'project.setup', name: 'Tidewatch', description: 'A made-up tower-defence game used as a test fixture.' });
  SUBJECTS.forEach((name, i) => push({ type: 'branch.added', branch: 'b' + i, name }));

  let t = 0;
  SUBJECTS.forEach((subject, i) => {
    const count = 16 + Math.floor(rand() * 9); // 16 to 24 tasks per branch
    for (let k = 0; k < count; k++) {
      const task = 't' + ++t;
      const verb = k === 0 ? 'Add' : VERBS[Math.floor(rand() * VERBS.length)];
      push({ type: 'task.added', branch: 'b' + i, task, title: `${verb} ${subject.toLowerCase()} (${k + 1})`,
        summary: `Step ${k + 1} of the ${subject.toLowerCase()} work.`, status: 'todo' });
      const progress = k / count;
      if (progress < 0.6) {
        push({ type: 'task.status', task, status: 'in-progress' });
        push({ type: 'task.status', task, status: rand() < 0.1 ? 'dropped' : 'done' });
      } else if (progress < 0.75) {
        push({ type: 'task.status', task, status: rand() < 0.3 ? 'blocked' : 'in-progress' });
      }
    }
  });
  return events;
}

module.exports = { fixtureEvents };

if (require.main === module) process.stdout.write(JSON.stringify(fixtureEvents(), null, 2) + '\n');
