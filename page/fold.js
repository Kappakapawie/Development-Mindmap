// Fold: turns a project's map events into the current map.
// Pure. Runs in the map page (global MindmapFold) and in Node (require).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MindmapFold = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const STATUSES = ['todo', 'in-progress', 'done', 'blocked', 'dropped'];

  const isText = v => typeof v === 'string' && v.length > 0;
  const isEvent = e => e !== null && typeof e === 'object' && isText(e.at) && isText(e.type);

  // Time order, then id order, so every reader folds the same log the same way.
  function inOrder(events) {
    return events.slice().sort((a, b) =>
      a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  }

  function fold(events) {
    const map = { project: null, branches: [], skipped: 0 };
    const branches = new Map();
    const tasks = new Map();
    // A non-empty list of known tasks other than the task itself.
    const isTaskList = (ids, self) => Array.isArray(ids) && ids.length > 0 &&
      ids.every(id => tasks.has(id) && id !== self);

    // Each handler applies one event kind and returns false when the event is unusable.
    const apply = {
      'project.setup'(e) {
        if (!isText(e.name)) return false;
        map.project = { name: e.name, description: e.description };
      },
      'branch.added'(e) {
        if (!isText(e.branch) || !isText(e.name) || branches.has(e.branch)) return false;
        const branch = { id: e.branch, name: e.name, tasks: [] };
        branches.set(e.branch, branch);
        map.branches.push(branch);
      },
      'branch.renamed'(e) {
        if (!branches.has(e.branch) || !isText(e.name)) return false;
        branches.get(e.branch).name = e.name;
      },
      'task.added'(e) {
        const status = e.status === undefined ? 'todo' : e.status;
        if (!branches.has(e.branch) || !isText(e.task) || tasks.has(e.task) ||
            !isText(e.title) || !STATUSES.includes(status)) return false;
        if (e.phase !== undefined && !isText(e.phase)) return false;
        const task = { id: e.task, title: e.title, summary: e.summary, status, phase: e.phase, blockedBy: [], history: [] };
        tasks.set(e.task, task);
        branches.get(e.branch).tasks.push(task);
      },
      'task.status'(e) {
        if (!tasks.has(e.task) || !STATUSES.includes(e.status)) return false;
        tasks.get(e.task).status = e.status;
      },
      'task.blocked'(e) {
        if (!tasks.has(e.task) || !isTaskList(e.by, e.task)) return false;
        const list = tasks.get(e.task).blockedBy;
        for (const id of e.by) if (!list.includes(id)) list.push(id);
      },
      'task.unblocked'(e) {
        if (!tasks.has(e.task) || !isTaskList(e.by, e.task)) return false;
        const task = tasks.get(e.task);
        task.blockedBy = task.blockedBy.filter(id => !e.by.includes(id));
      },
      'task.phase'(e) {
        if (!tasks.has(e.task) || !isText(e.phase)) return false;
        tasks.get(e.task).phase = e.phase;
      },
      'task.note'(e) {
        if (!tasks.has(e.task) || !isText(e.text)) return false;
        if (e.links !== undefined && !(Array.isArray(e.links) && e.links.every(l => l && isText(l.url)))) return false;
      },
    };

    const usable = events.filter(isEvent);
    map.skipped = events.length - usable.length;
    for (const e of inOrder(usable)) {
      const handler = Object.prototype.hasOwnProperty.call(apply, e.type) && apply[e.type];
      if (!handler || handler(e) === false) { map.skipped++; continue; }
      if (tasks.has(e.task)) tasks.get(e.task).history.push(e);
    }
    return map;
  }

  return { fold, STATUSES };
});
