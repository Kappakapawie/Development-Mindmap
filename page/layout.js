// Layout: places a folded map on a radial tree. The project sits at the origin, each branch
// gets its own direction, and its tasks run outward in order. Pure; needs d3 (global).
(function (root) {
  const STEP = 90; // distance between rings, in px

  function layout(map) {
    const chain = tasks => tasks.length === 0 ? [] :
      [{ kind: 'task', data: tasks[0], children: chain(tasks.slice(1)) }];
    const tree = {
      kind: 'project', data: map.project || { name: 'Project' },
      children: map.branches.map(b => ({ kind: 'branch', data: b, children: chain(b.tasks) })),
    };

    const rootNode = d3.hierarchy(tree);
    d3.tree().size([2 * Math.PI, 1]).separation(() => 1)(rootNode);

    const place = n => {
      const r = n.depth * STEP;
      const angle = n.x - Math.PI / 2; // first branch points up
      return { x: r * Math.cos(angle), y: r * Math.sin(angle), angle };
    };

    const nodes = rootNode.descendants().map(n => ({ kind: n.data.kind, data: n.data.data, depth: n.depth, ...place(n) }));
    const links = rootNode.links().map(l => ({ source: place(l.source), target: place(l.target) }));
    const radius = Math.max(STEP, ...nodes.map(n => Math.hypot(n.x, n.y))) + STEP;
    return { nodes, links, radius };
  }

  root.MindmapLayout = { layout };
})(typeof self !== 'undefined' ? self : this);
