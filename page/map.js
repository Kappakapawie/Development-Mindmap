// The map page: reads the project's events from the page database, folds them into the
// map, lays it out and draws it. Redraws whenever new events arrive.
{
  const COLOURS = { todo: '#8a8f98', 'in-progress': '#2f6fde', done: '#2e9e5b', blocked: '#d64545', dropped: '#b9bcc2' };
  const LOAD_LIMIT_MS = 10_000;

  const svg = d3.select('#map');
  const notice = document.getElementById('notice');
  const title = document.getElementById('title');

  const say = text => { notice.textContent = text; notice.hidden = !text; };

  function draw(map) {
    const { nodes, links, radius } = MindmapLayout.layout(map);
    svg.attr('viewBox', [-radius, -radius, radius * 2, radius * 2].join(' '));
    svg.selectAll('*').remove();

    svg.append('g').attr('class', 'links').selectAll('line').data(links).join('line')
      .attr('x1', l => l.source.x).attr('y1', l => l.source.y)
      .attr('x2', l => l.target.x).attr('y2', l => l.target.y);

    const g = svg.append('g').selectAll('g').data(nodes).join('g')
      .attr('class', n => n.kind + (n.kind === 'task' ? ' ' + n.data.status : ''))
      .attr('transform', n => `translate(${n.x},${n.y})`);

    g.filter(n => n.kind === 'project').append('circle').attr('r', 48);
    g.filter(n => n.kind === 'branch').append('circle').attr('r', 14);
    g.filter(n => n.kind === 'task').append('circle').attr('r', 9).attr('fill', n => COLOURS[n.data.status]);

    g.append('text')
      .attr('dy', n => n.kind === 'project' ? '0.35em' : '-1.1em')
      .attr('text-anchor', 'middle')
      .text(n => n.kind === 'project' ? n.data.name : n.kind === 'branch' ? n.data.name : n.data.title);
  }

  function render(events) {
    const map = MindmapFold.fold(events);
    title.textContent = map.project ? map.project.name : 'Mindmap';
    const taskCount = map.branches.reduce((n, b) => n + b.tasks.length, 0);
    say(taskCount === 0 ? 'No tasks yet. Claude adds them here as it works on the project.' : '');
    draw(map);
  }

  async function start() {
    say('Loading map…');
    if (!window.claude) return say("This map loads its data only when opened on claude.ai.");
    const db = await window.claude.use('db');
    if (!db) return say("The map's data can't be loaded in this view.");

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
