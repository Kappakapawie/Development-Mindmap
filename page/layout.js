// Layout: places a folded map on a radial tree. The project sits at the origin, each branch
// gets its own direction, and its tasks run outward in order. Pure; needs d3 (global).
(function (root) {
  const STEP = 60;       // distance between tasks along a branch, in map units
  const FIRST_RING = 110; // distance from the project to the branches, in map units
  const ringRadius = depth => depth === 0 ? 0 : FIRST_RING + (depth - 1) * STEP;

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
      const r = ringRadius(n.depth);
      const angle = n.x - Math.PI / 2; // first branch points up
      return { x: r * Math.cos(angle), y: r * Math.sin(angle), angle };
    };

    const nodes = rootNode.descendants().map(n => ({
      kind: n.data.kind, data: n.data.data, depth: n.depth, hidden: n.data.hidden || 0, ...place(n),
      branch: n.depth > 0 ? n.ancestors().find(a => a.depth === 1).data.data.id : null,
    }));
    const links = rootNode.links().map(l => ({ source: place(l.source), target: place(l.target) }));
    const radius = Math.max(FIRST_RING, ...nodes.map(n => Math.hypot(n.x, n.y))) + STEP * 1.5;
    return { nodes, links, blockers: blockerArrows(nodes), radius };
  }

  // One curved arrow per active blocker, from the blocking task to the blocked one, in map units.
  // Between branches the curve is pulled toward the centre and bent sideways, so it never runs
  // along a branch line or straight through the project. Within one branch it bows out to one side.
  function blockerArrows(nodes) {
    const at = new Map(nodes.filter(n => n.kind === 'task').map(n => [n.data.id, n]));
    const arrows = [];
    for (const to of at.values()) {
      for (const id of to.data.blockedBy || []) {
        const from = at.get(id);
        if (!from) continue;
        const dx = to.x - from.x, dy = to.y - from.y;
        const control = from.branch === to.branch
          ? { x: (from.x + to.x) / 2 - dy * 0.3, y: (from.y + to.y) / 2 + dx * 0.3 }
          : { x: (from.x + to.x) * 0.25 - dy * 0.25, y: (from.y + to.y) * 0.25 + dx * 0.25 };
        arrows.push({ from: id, to: to.data.id, start: { x: from.x, y: from.y }, control, end: { x: to.x, y: to.y } });
      }
    }
    return arrows;
  }

  root.MindmapLayout = { layout, STEP };
})(typeof self !== 'undefined' ? self : this);
