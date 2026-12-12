
const D = window.VroomData;
const $ = id => document.getElementById(id);
const PERIODS = { daily: 1, weekly: 7, monthly: 30 };
const iso = d => d.toISOString().slice(0, 10);
const stationName = id => D.stations.find(s => s.id === id).name;

D.stations.forEach(s => $('station').insertAdjacentHTML('beforeend', `<option value="${s.id}">${s.name}</option>`));

function lastDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(D.today); d.setDate(d.getDate() - i);
    out.push({ key: iso(d), label: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }) });
  }
  return out;
}

function level(n, avg) {
  if (avg && n >= avg * 1.25) return '<span class="badge occupied">Overused</span>';
  if (avg && n <= avg * 0.75) return '<span class="badge suspended">Underused</span>';
  return '<span class="badge active">Normal</span>';
}

function render() {
  const days = lastDays(PERIODS[$('period').value]);
  const keys = new Set(days.map(d => d.key));
  const st = $('station').value;
  const list = D.reservations.filter(r => keys.has(r.date) && (st === 'all' || r.stationId === st));

  ['summary', 'trend', 'utilization'].forEach(id => $(id).innerHTML = '');

  if (!list.length) {
    $('message').innerHTML = '<div class="msg info">No data found for the selected period and station.</div>';
    return;
  }
  $('message').innerHTML = '';

  const done = list.filter(r => r.status === 'Completed');
  const cancelled = list.filter(r => r.status === 'Cancelled').length;
  const chargers = D.chargers.filter(c => st === 'all' || c.stationId === st);
  const rows = chargers.map(c => ({ c, n: done.filter(r => r.chargerId === c.id).length }));
  const avg = rows.reduce((t, x) => t + x.n, 0) / rows.length;
  rows.sort((a, b) => b.n - a.n);

  // summary cards
  $('summary').innerHTML = [
    ['Reservations', list.length],
    ['Completed sessions', done.length],
    ['Cancellation rate', Math.round(cancelled / list.length * 100) + '%'],
    ['Avg sessions per charger', avg.toFixed(1)]
  ].map(([l, v]) => `<div class="card stat"><div class="label">${l}</div><div class="value">${v}</div></div>`).join('');

 
  const groups = days.length > 1
    ? days.map(d => ({ label: d.label, l: list.filter(r => r.date === d.key) }))
    : D.stations.filter(s => list.some(r => r.stationId === s.id))
        .map(s => ({ label: s.name, l: list.filter(r => r.stationId === s.id) }));
  const max = Math.max(...groups.map(g => g.l.length), 1);
  $('trend').innerHTML = groups.map((g, i) => {
    const can = g.l.filter(r => r.status === 'Cancelled').length;
    const showLabel = groups.length <= 7 || i % 5 === 0;
    return `<div class="day"><div class="pair">
      <div class="b res" style="height:${g.l.length / max * 100}%" title="${g.label}: ${g.l.length} reservations"></div>
      <div class="b can" style="height:${can / max * 100}%" title="${g.label}: ${can} cancellations"></div></div>
      <span class="tag">${showLabel ? g.label : '&nbsp;'}</span></div>`;
  }).join('');


  const top = Math.max(...rows.map(x => x.n), 1);
  $('utilization').innerHTML = rows.map(x =>
    `<div class="bar-row"><span>${x.c.id}<br><span class="tag">${stationName(x.c.stationId)}</span></span>
     <div class="bar-track"><div class="bar-fill" style="width:${Math.round(x.n / top * 100)}%"></div></div>
     <span>${x.n}<br>${level(x.n, avg)}</span></div>`).join('');
}

$('period').addEventListener('change', render);
$('station').addEventListener('change', render);
render();