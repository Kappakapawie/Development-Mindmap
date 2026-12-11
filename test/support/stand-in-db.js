// Stand-in for the claude.ai page runtime's `db` capability, for browser tests.
// Shapes follow the capability's documented types (runtime contract 0.2.110):
// claude.use() resolves later, never in the script's first run; query snapshots carry
// docs (id, exists, data(), metadata), size, empty, docChanges() and metadata.fromCache;
// a terminal error reaches the error callback as { code, message }.
// Runs inside the page via addInitScript(standIn, options).
function standIn({ events = [], mode = 'ok' } = {}) {
  const store = new Map(events.map(({ id, ...body }) => [id, Object.freeze(body)]));
  const listeners = new Set();
  const meta = Object.freeze({ fromCache: false, hasPendingWrites: false });
  const docSnap = id => Object.freeze({ id, exists: true, data: () => store.get(id), metadata: meta });

  function snapshot(added) {
    const docs = [...store.keys()].sort().map(docSnap);
    return Object.freeze({
      docs, size: docs.length, empty: docs.length === 0, metadata: meta,
      docChanges: () => docs.filter(d => added.includes(d.id))
        .map(doc => ({ type: 'added', doc, oldIndex: -1, newIndex: docs.indexOf(doc) })),
    });
  }

  function query(path) {
    const q = {
      where: () => q, orderBy: () => q, limit: () => q,
      onSnapshot(next, error) {
        if (path !== 'events') throw new Error('stand-in only serves the events collection');
        if (mode === 'silent') return () => {};
        if (mode === 'error') {
          setTimeout(() => error && error({ code: 'unavailable', message: 'stand-in failure' }), 0);
          return () => {};
        }
        const listener = { next };
        listeners.add(listener);
        setTimeout(() => listeners.has(listener) && next(snapshot([...store.keys()])), 0);
        return () => listeners.delete(listener);
      },
    };
    return q;
  }

  const db = Object.freeze({ collection: path => query(path), doc: () => { throw new Error('not in stand-in'); } });

  window.__standIn = {
    add(event) {
      const { id, ...body } = event;
      store.set(id, Object.freeze(body));
      for (const l of listeners) l.next(snapshot([id]));
    },
  };
  window.claude = Object.freeze({
    use: name => new Promise(resolve => setTimeout(() => resolve(
      name === 'db' && mode !== 'null' ? db : null), 0)),
  });
}

module.exports = { standIn };
