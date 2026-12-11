// Layout: places a folded map on a radial tree. The project sits at the origin, each branch
// gets its own direction, and its tasks run outward in order. Pure; needs d3 (global).
(function (root) {
  const STEP = 90; // distance between rings, in px

  // `collapsed` holds the keys of nodes a viewer collapsed: 'b:<branch id>' or 't:<task id>'.
  // A collapsed node keeps its place and hides everything beyond it; `hidden` counts those tasks.
  function layout(map, collapsed = new Set()) {
    const chain = tasks => {
      if (tasks.length === 0) return [];
      const [first, ...rest] = tasks;
      const shut = collapsed.has('t:' + first.id);
      return [{ kind: 'task', data: first, hidden: shut ? rest.length : 0, children: shut ? [] : chain(rest) }];
    };
    const tree = {
      kind: 'project', data: map.project || { name: 'Project' },
      children: map.branches.map(b => {
        const shut = collapsed.has('b:' + b.id);
        return { kind: 'branch', data: b, hidden: shut ? b.tasks.length : 0, children: shut ? [] : chain(b.tasks) };
      }),
    };

    const rootNode = d3.hierarchy(tree);
    d3.tree().size([2 * Math.PI, 1]).separation(() => 1)(rootNode);

    const place = n => {
      const r = n.depth * STEP;
      const angle = n.x - Math.PI / 2; // first branch points up
      return { x: r * Math.cos(angle), y: r * Math.sin(angle), angle };
    };

    const nodes = rootNode.descendants().map(n => ({
      kind: n.data.kind, data: n.data.data, depth: n.depth, hidden: n.data.hidden || 0, ...place(n),
    }));
    const links = rootNode.links().map(l => ({ source: place(l.source), target: place(l.target) }));
    const radius = Math.max(STEP, ...nodes.map(n => Math.hypot(n.x, n.y))) + STEP;
    return { nodes, links, blockers: blockerArrows(nodes), radius };
  }

  const DOT = 13; // arrows stop this far from a task's centre, outside its dot

  // One curved arrow per active blocker, from the blocking task to the blocked one. The curve is
  // pulled toward the centre and bent sideways, so it never runs along a branch line or straight
  // through the project.
  function blockerArrows(nodes) {
    const at = new Map(nodes.filter(n => n.kind === 'task').map(n => [n.data.id, n]));
    const arrows = [];
    for (const to of at.values()) {
      for (const id of to.data.blockedBy || []) {
        const from = at.get(id);
        if (!from) continue;
        const dx = to.x - from.x, dy = to.y - from.y;
        const c = { x: (from.x + to.x) * 0.25 - dy * 0.25, y: (from.y + to.y) * 0.25 + dx * 0.25 };
        arrows.push({ from: id, to: to.data.id, start: towards(from, c, DOT), control: c, end: towards(to, c, DOT) });
      }
    }
    return arrows;
  }

  const towards = (p, q, d) => {
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    return { x: p.x + (q.x - p.x) * d / len, y: p.y + (q.y - p.y) * d / len };
  };

  root.MindmapLayout = { layout };
})(typeof self !== 'undefined' ? self : this);
