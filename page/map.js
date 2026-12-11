// The map page: reads the project's events from the page database, folds them into the
// map, lays it out and draws it. Redraws whenever new events arrive.
{
  const COLOURS = { todo: '#8a8f98', 'in-progress': '#2f6fde', done: '#2e9e5b', blocked: '#d64545', dropped: '#b9bcc2' };
  const LOAD_LIMIT_MS = 10_000;

  const svg = d3.select('#map');
  const notice = document.getElementById('notice');
  const title = document.getElementById('title');

  const popup = document.getElementById('popup');
  const card = document.getElementById('card');
  const STATUS_LABELS = { todo: 'To do', 'in-progress': 'In progress', done: 'Done', blocked: 'Blocked', dropped: 'Dropped' };

  const say = text => { notice.textContent = text; notice.hidden = !text; };

  // Builds an element whose text comes only from textContent: event data is never markup.
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  const when = at => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  function showPopup(task, target) {
    popup.replaceChildren(el('strong', task.title), el('span', STATUS_LABELS[task.status], 'status ' + task.status));
    if (task.summary) popup.append(el('p', task.summary));
    if (task.phase) popup.append(el('p', 'Phase ' + task.phase, 'phase'));
    // Stay inside the map's own area, left of the card when it is open.
    const box = target.getBoundingClientRect(), area = svg.node().getBoundingClientRect();
    const right = box.right - area.left + 8;
    popup.style.left = (right + 268 <= area.width ? right : Math.max(box.left - area.left - 268, 8)) + 'px';
    popup.style.top = Math.max(box.top - area.top - 8, 8) + 'px';
    popup.hidden = false;
  }

  let currentMap = { branches: [] };
  const titleOf = id => (currentMap.branches.flatMap(b => b.tasks).find(t => t.id === id) || { title: id }).title;

  function historyItem(e) {
    const li = el('li');
    li.append(el('time', when(e.at)));
    const what = e.type === 'task.added' ? 'Added' :
      e.type === 'task.status' ? STATUS_LABELS[e.status] :
      e.type === 'task.phase' ? 'Phase ' + e.phase :
      e.type === 'task.blocked' ? 'Blocked by ' + e.by.map(titleOf).join(', ') :
      e.type === 'task.unblocked' ? 'Unblocked from ' + e.by.map(titleOf).join(', ') : 'Note';
    li.append(el('strong', what));
    const text = e.type === 'task.note' ? e.text : e.note;
    if (text) li.append(el('p', text));
    for (const link of e.links || []) {
      const label = link.label || link.url;
      if (link.url.startsWith('https://')) {
        const a = el('a', label);
        a.href = link.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        li.append(a);
      } else {
        li.append(el('span', label, 'link-text'));
      }
    }
    return li;
  }

  let openTaskId = null;
  function showCard(task) {
    openTaskId = task.id;
    const close = el('button', 'Close', 'close');
    close.type = 'button';
    close.addEventListener('click', hideCard);
    const facts = el('p', STATUS_LABELS[task.status], 'status ' + task.status);
    if (task.phase) facts.append(el('span', ' · Phase ' + task.phase));
    const list = el('ol');
    list.setAttribute('aria-label', 'History');
    list.append(...task.history.map(historyItem));
    card.replaceChildren(close, el('h2', task.title), facts);
    card.querySelector('h2').id = 'card-title';
    if (task.summary) card.append(el('p', task.summary, 'summary'));
    if (task.blockedBy.length) {
      const blockers = el('ul', null, 'blocked-by');
      blockers.setAttribute('aria-label', 'Blocked by');
      blockers.append(...task.blockedBy.map(id => el('li', titleOf(id))));
      card.append(el('h3', 'Blocked by'), blockers);
    }
    const branch = currentMap.branches.find(b => b.tasks.includes(task));
    if (branch && branch.tasks.indexOf(task) < branch.tasks.length - 1) {
      const shut = collapsed.has('t:' + task.id);
      const fold = el('button', shut ? "Expand what's beyond" : "Collapse what's beyond", 'collapse');
      fold.type = 'button';
      fold.addEventListener('click', () => toggle('t:' + task.id));
      card.append(fold);
    }
    card.append(el('h3', 'History'), list);
    card.hidden = false;
    card.parentElement.classList.add('card-open');
  }

  function hideCard() { card.hidden = true; openTaskId = null; card.parentElement.classList.remove('card-open'); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideCard(); });

  // This viewer's collapsed nodes ('b:<branch id>' or 't:<task id>'), kept in their private area
  // of the database when the platform lets them save; otherwise for this visit only.
  const collapsed = new Set();
  let prefs = null, saving = false, saveAgain = false, changedHere = false;

  async function loadPrefs(db) {
    const user = await window.claude.use('user');
    const id = user ? await user.id() : null;
    if (!id) return;
    const doc = db.doc(`data/users/${id}/view`);
    try {
      const snap = await doc.get();
      const saved = snap.exists ? snap.data().collapsed : null;
      if (!changedHere && Array.isArray(saved)) saved.forEach(k => typeof k === 'string' && collapsed.add(k));
      prefs = doc;
    } catch { return; }
    if (lastEvents) render(lastEvents);
    if (changedHere) save();
  }

  async function save() {
    if (!prefs) return;
    if (saving) { saveAgain = true; return; }
    saving = true;
    try { await prefs.set({ collapsed: [...collapsed] }); }
    catch { prefs = null; } // this viewer cannot save: keep collapsing for this visit only
    saving = false;
    if (saveAgain) { saveAgain = false; save(); }
  }

  function toggle(key) {
    changedHere = true;
    collapsed.has(key) ? collapsed.delete(key) : collapsed.add(key);
    if (lastEvents) render(lastEvents);
    save();
  }

  // ---- Drawing, zoom and labels ----
  // Layout positions are in map units. The zoom maps them to the screen; dots and labels keep a
  // fixed on-screen size, so zooming in spreads the map out and makes room for more labels.
  const TASK_LABEL_PRIORITY = { 'in-progress': 0, blocked: 1, todo: 2, done: 3, dropped: 4 };
  const content = svg.append('g');
  const controls = document.getElementById('zoom');
  let view = null, sel = null, t = d3.zoomIdentity, fitted = true, cullQueued = false;

  const zoom = d3.zoom().scaleExtent([0.02, 6])
    .filter(e => (!e.ctrlKey || e.type === 'wheel') && !e.button)
    .on('zoom', e => {
      t = e.transform;
      if (e.sourceEvent) fitted = false;
      position();
    });
  svg.call(zoom).on('dblclick.zoom', null);

  function fitTransform() {
    const { width, height } = svg.node().getBoundingClientRect();
    const k = Math.max(Math.min(width, height) - 80, 80) / (2 * view.radius); // 40px margin for tip labels
    return d3.zoomIdentity.translate(width / 2, height / 2).scale(k);
  }
  function fit() { if (view) { fitted = true; svg.call(zoom.transform, fitTransform()); } }

  controls.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !view) return;
    if (b.dataset.zoom === 'fit') return fit();
    fitted = false;
    zoom.scaleBy(svg, b.dataset.zoom === 'in' ? 1.6 : 1 / 1.6);
  });
  const resized = new ResizeObserver(() => { if (view) fitted ? fit() : position(); });
  resized.observe(svg.node());

  // Dot sizes follow the zoom a little, so the whole map never has dots on top of each other.
  const sizes = () => {
    const step = MindmapLayout.STEP * t.k;
    return {
      project: Math.max(16, Math.min(48, step * 0.9)),
      branch: Math.max(5, Math.min(14, step * 0.4)),
      task: Math.max(3.5, Math.min(9, step * 0.3)),
    };
  };
  const towards = (p, q, d) => {
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    return { x: p.x + (q.x - p.x) * d / len, y: p.y + (q.y - p.y) * d / len };
  };

  function draw(map) {
    view = MindmapLayout.layout(map, collapsed);
    content.selectAll('*').remove();

    const defs = content.append('defs');
    defs.append('marker')
      .attr('id', 'arrow').attr('viewBox', '0 0 10 10').attr('refX', 8).attr('refY', 5)
      .attr('markerWidth', 6).attr('markerHeight', 6).attr('orient', 'auto')
      .append('path').attr('d', 'M0,0L10,5L0,10z').attr('fill', COLOURS.blocked);

    const links = content.append('g').attr('class', 'links').selectAll('line').data(view.links).join('line');

    const g = content.append('g').selectAll('g').data(view.nodes).join('g')
      .attr('class', n => n.kind + (n.kind === 'task' ? ' ' + n.data.status : ''));

    g.append('circle').attr('fill', n => n.kind === 'task' ? COLOURS[n.data.status] : null);

    g.filter(n => n.kind === 'branch')
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', n => n.data.name)
      .attr('aria-expanded', n => String(!collapsed.has('b:' + n.data.id)))
      .on('click', (event, n) => toggle('b:' + n.data.id))
      .on('keydown', (event, n) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggle('b:' + n.data.id); } });

    g.filter(n => n.kind === 'task')
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', n => `${n.data.title}, ${STATUS_LABELS[n.data.status]}`)
      .on('mouseenter focus', (event, n) => showPopup(n.data, event.currentTarget))
      .on('mouseleave blur', () => { popup.hidden = true; })
      .on('click', (event, n) => showCard(n.data))
      .on('keydown', (event, n) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); showCard(n.data); } });

    const blockers = content.append('g').attr('class', 'blockers').selectAll('path').data(view.blockers).join('path')
      .attr('marker-end', 'url(#arrow)');

    // Labels sit beside their dot, on the side facing away from the centre.
    const outward = n => n.kind === 'project' || Math.cos(n.angle) >= -1e-9;
    const labels = g.append('text')
      .attr('class', 'label')
      .attr('dy', '0.35em')
      .attr('text-anchor', n => n.kind === 'project' ? 'middle' : outward(n) ? 'start' : 'end')
      .text(n => n.kind === 'project' ? n.data.name : n.kind === 'branch' ? n.data.name : n.data.title);

    const counts = g.filter(n => n.hidden > 0).append('text')
      .attr('class', 'hidden-count').attr('text-anchor', 'middle')
      .text(n => '+' + n.hidden);

    sel = { g, links, blockers, labels, counts, outward };
    if (fitted) svg.call(zoom.transform, fitTransform()); else position();
  }

  function position() {
    if (!sel) return;
    const r = sizes();
    const at = p => ({ x: t.applyX(p.x), y: t.applyY(p.y) });
    const radiusOf = n => r[n.kind];

    sel.g.attr('transform', n => `translate(${t.applyX(n.x)},${t.applyY(n.y)})`);
    sel.g.select('circle').attr('r', radiusOf);
    sel.links
      .attr('x1', l => t.applyX(l.source.x)).attr('y1', l => t.applyY(l.source.y))
      .attr('x2', l => t.applyX(l.target.x)).attr('y2', l => t.applyY(l.target.y));
    sel.blockers.attr('d', a => {
      const c = at(a.control);
      const s = towards(at(a.start), c, r.task + 3), e = towards(at(a.end), c, r.task + 4);
      return `M${s.x},${s.y}Q${c.x},${c.y} ${e.x},${e.y}`;
    });
    sel.counts.attr('y', n => radiusOf(n) + 12);
    queueCull();
  }

  // Places each label in the first clear spot beside its dot (outward side, above, below, inward
  // side), most important first: project, branches, then tasks in progress, blocked, to do, done,
  // dropped, nearest the centre first. A label with no clear spot is hidden until zooming makes
  // room; the popup always shows a task's title.
  function queueCull() {
    if (cullQueued) return;
    cullQueued = true;
    requestAnimationFrame(() => { cullQueued = false; cull(); });
  }

  const GAP = 5;
  const SPOTS = {
    side: (r, w, h, dir) => ({ box: { x: dir > 0 ? r + GAP : -(r + GAP + w), y: -h / 2 }, x: dir * (r + GAP), y: 0, anchor: dir > 0 ? 'start' : 'end' }),
    above: (r, w, h) => ({ box: { x: -w / 2, y: -(r + GAP + h) }, x: 0, y: -(r + GAP + h / 2), anchor: 'middle' }),
    below: (r, w, h) => ({ box: { x: -w / 2, y: r + GAP }, x: 0, y: r + GAP + h / 2, anchor: 'middle' }),
  };

  // A spot just beyond the tip of a branch, relative to the branch's dot: beside the tip for a
  // mostly sideways branch, above or below it for a mostly upright one.
  function tipSpot(branch, tip, dot, w, h) {
    const ux = Math.cos(tip.angle), uy = Math.sin(tip.angle);
    const tx = (tip.x - branch.x) * t.k, ty = (tip.y - branch.y) * t.k;
    if (Math.abs(uy) < 0.8) {
      const x = tx + Math.sign(ux) * (dot + GAP);
      return { box: { x: ux > 0 ? x : x - w, y: ty - h / 2 }, x, y: ty, anchor: ux > 0 ? 'start' : 'end' };
    }
    const y = ty + Math.sign(uy) * (dot + GAP + h / 2);
    return { box: { x: tx - w / 2, y: y - h / 2 }, x: tx, y, anchor: 'middle' };
  }

  function cull() {
    if (!sel) return;
    const r = sizes();
    const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const sx = n => t.applyX(n.x), sy = n => t.applyY(n.y);

    const dots = sel.g.data().map(n => {
      const d = r[n.kind];
      return { node: n, x: sx(n) - d, y: sy(n) - d, w: 2 * d, h: 2 * d };
    });
    const placed = [];
    sel.counts.each(function (n) {
      const b = this.getBBox();
      placed.push({ x: sx(n) + b.x, y: sy(n) + b.y, w: b.width, h: b.height });
    });

    const order = sel.labels.nodes().map(el => ({ el, n: d3.select(el).datum() })).sort((a, b) => {
      const rank = x => x.n.kind === 'project' ? -2 : x.n.kind === 'branch' ? -1 : TASK_LABEL_PRIORITY[x.n.data.status];
      return rank(a) - rank(b) || a.n.depth - b.n.depth;
    });

    // The outermost shown dot of each branch, where a branch name goes when the centre is crowded.
    const tips = new Map();
    for (const n of sel.g.data()) if (n.kind !== 'project' && !(tips.get(n.branch) && tips.get(n.branch).depth > n.depth)) tips.set(n.branch, n);

    for (const { el, n } of order) {
      if (!el.__size) { const b = el.getBBox(); el.__size = { w: b.width, h: b.height }; }
      const { w, h } = el.__size, d = r[n.kind], dir = sel.outward(n) ? 1 : -1;
      if (n.kind === 'project') { // inside its circle, or not at all: the header names the project too
        el.classList.toggle('culled', w > 2 * d - 8);
        el.setAttribute('x', 0); el.setAttribute('y', 0);
        continue;
      }
      const spots = [SPOTS.side(d, w, h, dir), SPOTS.above(d, w, h), SPOTS.below(d, w, h), SPOTS.side(d, w, h, -dir)];
      const tip = n.kind === 'branch' && tips.get(n.branch);
      if (tip && tip !== n) spots.push(tipSpot(n, tip, r.task, w, h));
      const spot = spots.find(sp => {
        const box = { x: sx(n) + sp.box.x, y: sy(n) + sp.box.y, w, h };
        return !placed.some(p => hits(p, box)) && !dots.some(dt => dt.node !== n && hits(dt, box)) && placed.push(box);
      });
      el.classList.toggle('culled', !spot);
      if (spot) {
        el.setAttribute('x', spot.x);
        el.setAttribute('y', spot.y);
        el.setAttribute('text-anchor', spot.anchor);
      }
    }
  }

  let lastEvents = null;
  function render(events) {
    lastEvents = events;
    const map = MindmapFold.fold(events);
    currentMap = map;
    title.textContent = map.project ? map.project.name : 'Mindmap';
    const taskCount = map.branches.reduce((n, b) => n + b.tasks.length, 0);
    say(taskCount === 0 ? 'No tasks yet. Claude adds them here as it works on the project.' : '');
    draw(map);
    if (openTaskId) {
      const task = map.branches.flatMap(b => b.tasks).find(t => t.id === openTaskId);
      task ? showCard(task) : hideCard();
    }
  }

  async function start() {
    say('Loading map…');
    if (!window.claude) return say("This map loads its data only when opened on claude.ai.");
    const db = await window.claude.use('db');
    if (!db) return say("The map's data can't be loaded in this view.");
    loadPrefs(db);

    let loaded = false;
    const timer = setTimeout(() => {
      if (!loaded) say("The map's data can't be reached yet. It will appear as soon as it loads.");
    }, LOAD_LIMIT_MS);

    db.collection('events').onSnapshot(snap => {
      if (!snap.metadata.fromCache) { loaded = true; clearTimeout(timer); }
      render(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    }, () => {
      clearTimeout(timer);
      say("The map's data can't be loaded right now. Try opening the page again later.");
    });
  }

  start();
}
