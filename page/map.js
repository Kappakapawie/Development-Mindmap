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

  function draw(map) {
    const { nodes, links, blockers, radius } = MindmapLayout.layout(map, collapsed);
    svg.attr('viewBox', [-radius, -radius, radius * 2, radius * 2].join(' '));
    svg.selectAll('*').remove();

    svg.append('g').attr('class', 'links').selectAll('line').data(links).join('line')
      .attr('x1', l => l.source.x).attr('y1', l => l.source.y)
      .attr('x2', l => l.target.x).attr('y2', l => l.target.y);

    svg.append('defs').append('marker')
      .attr('id', 'arrow').attr('viewBox', '0 0 10 10').attr('refX', 8).attr('refY', 5)
      .attr('markerWidth', 6).attr('markerHeight', 6).attr('orient', 'auto')
      .append('path').attr('d', 'M0,0L10,5L0,10z').attr('fill', COLOURS.blocked);

    const g = svg.append('g').selectAll('g').data(nodes).join('g')
      .attr('class', n => n.kind + (n.kind === 'task' ? ' ' + n.data.status : ''))
      .attr('transform', n => `translate(${n.x},${n.y})`);

    g.filter(n => n.kind === 'project').append('circle').attr('r', 48);
    g.filter(n => n.kind === 'branch').append('circle').attr('r', 14);
    g.filter(n => n.kind === 'task').append('circle').attr('r', 9).attr('fill', n => COLOURS[n.data.status]);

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

    svg.append('g').attr('class', 'blockers').selectAll('path').data(blockers).join('path')
      .attr('d', a => `M${a.start.x},${a.start.y}Q${a.control.x},${a.control.y} ${a.end.x},${a.end.y}`)
      .attr('marker-end', 'url(#arrow)');

    g.append('text')
      .attr('dy', n => n.kind === 'project' ? '0.35em' : '-1.1em')
      .attr('text-anchor', 'middle')
      .text(n => n.kind === 'project' ? n.data.name : n.kind === 'branch' ? n.data.name : n.data.title);

    g.filter(n => n.hidden > 0).append('text')
      .attr('class', 'hidden-count').attr('dy', '2em').attr('text-anchor', 'middle')
      .text(n => '+' + n.hidden);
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
