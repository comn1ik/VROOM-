// AdminReport.js - S28 usage reports, S29 revenue reports, S30 utilization analysis (UC-06)
const D = window.VroomData;
const PERIODS = { daily: 1, weekly: 7, monthly: 30 };
const $ = id => document.getElementById(id);
const iso = d => d.toISOString().slice(0, 10);
const money = n => n.toFixed(2) + ' SAR';
const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
const stationName = id => D.stations.find(s => s.id === id).name;

D.stations.forEach(s => $('reportStation').insertAdjacentHTML('beforeend', `<option value="${s.id}">${s.name}</option>`));

function lastDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(D.today); d.setDate(d.getDate() - i);
    out.push({ key: iso(d), label: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }) });
  }
  return out;
}

function showMessage(kind, text) {
  $('message').innerHTML = text ? `<div class="msg ${kind}">${text}</div>` : '';
}

function clearOutput() {
  showMessage('', '');
  $('summary').innerHTML = '';
  $('chartCard').hidden = true;
  $('tableCard').hidden = true;
  $('exportBtn').disabled = true;
}

function drawSummary(items) {
  $('summary').innerHTML = items.map(([l, v]) =>
    `<div class="card stat"><div class="label">${l}</div><div class="value">${v}</div></div>`).join('');
}

function drawChart(title, items, fmt) {
  const max = Math.max(...items.map(i => i.value), 1);
  $('chartTitle').textContent = title;
  $('chart').innerHTML = items.map(i =>
    `<div class="bar-row"><span>${i.label}</span>
     <div class="bar-track"><div class="bar-fill" style="width:${Math.round(i.value / max * 100)}%"></div></div>
     <span>${fmt(i.value)}</span></div>`).join('');
  $('chartCard').hidden = false;
}

function drawTable(title, headers, rows) {
  $('tableTitle').textContent = title;
  $('tHead').innerHTML = '<tr>' + headers.map(h => `<th>${h}</th>`).join('') + '</tr>';
  $('tBody').innerHTML = rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('');
  $('tableCard').hidden = false;
  $('exportBtn').disabled = false;
}

// weekly / monthly: one bar per day, daily: one bar per station
function chartSeries(list, days, metric) {
  if (days.length > 1) return days.map(d => ({ label: d.label, value: metric(list.filter(r => r.date === d.key)) }));
  return D.stations.filter(s => list.some(r => r.stationId === s.id))
    .map(s => ({ label: s.name, value: metric(list.filter(r => r.stationId === s.id)) }));
}

function level(n, avg) {
  if (!avg) return '<span class="badge active">Normal</span>';
  if (n >= avg * 1.25) return '<span class="badge occupied">Overused</span>';
  if (n <= avg * 0.75) return '<span class="badge suspended">Underused</span>';
  return '<span class="badge active">Normal</span>';
}

const stationsIn = list => D.stations.filter(s => list.some(r => r.stationId === s.id));

// S28 - usage report
function usageReport(list, days, label) {
  const done = list.filter(r => r.status === 'Completed');
  const cancelled = list.filter(r => r.status === 'Cancelled').length;
  drawSummary([
    ['Reservations', list.length],
    ['Completed sessions', done.length],
    ['Cancellation rate', Math.round(cancelled / list.length * 100) + '%'],
    ['Energy delivered', sum(done, r => r.kwh).toFixed(1) + ' kWh']]);
  drawChart('Reservations (' + label + ')', chartSeries(list, days, l => l.length), v => v);
  drawTable('Usage by station', ['Station', 'Reservations', 'Completed', 'Cancelled', 'No-shows', 'Energy (kWh)'],
    stationsIn(list).map(s => {
      const l = list.filter(r => r.stationId === s.id);
      const c = l.filter(r => r.status === 'Completed');
      return [s.name, l.length, c.length, l.filter(r => r.status === 'Cancelled').length,
        l.filter(r => r.status === 'No-show').length, sum(c, r => r.kwh).toFixed(1)];
    }));
}

// S29 - revenue report
function revenueReport(list, days, label) {
  const done = list.filter(r => r.status === 'Completed');
  const total = sum(done, r => r.revenue);
  const byStation = stationsIn(list).map(s => ({ s, rev: sum(done.filter(r => r.stationId === s.id), r => r.revenue) }));
  byStation.sort((a, b) => b.rev - a.rev);
  drawSummary([
    ['Total revenue', money(total)],
    ['Paid sessions', done.length],
    ['Average per session', money(done.length ? total / done.length : 0)],
    ['Top station', byStation[0].s.name]]);
  drawChart('Revenue (' + label + ')', chartSeries(done, days, l => sum(l, r => r.revenue)), v => v.toFixed(0));
  drawTable('Revenue by station', ['Station', 'Paid sessions', 'Energy (kWh)', 'Revenue', 'Average per session'],
    byStation.map(({ s, rev }) => {
      const c = done.filter(r => r.stationId === s.id);
      return [s.name, c.length, sum(c, r => r.kwh).toFixed(1), money(rev), money(c.length ? rev / c.length : 0)];
    }));
}

// S30 - utilization analysis
function utilizationReport(list, stationFilter, label) {
  const chargers = D.chargers.filter(c => stationFilter === 'all' || c.stationId === stationFilter);
  const rows = chargers.map(c => ({ c, n: list.filter(r => r.chargerId === c.id && r.status === 'Completed').length }));
  const avg = sum(rows, x => x.n) / rows.length;
  rows.sort((a, b) => b.n - a.n);
  const over = rows.filter(x => avg && x.n >= avg * 1.25).length;
  const under = rows.filter(x => avg && x.n <= avg * 0.75).length;
  drawSummary([
    ['Busiest charger', rows[0].c.id + ' (' + rows[0].n + ')'],
    ['Least used charger', rows[rows.length - 1].c.id + ' (' + rows[rows.length - 1].n + ')'],
    ['Average sessions per charger', avg.toFixed(1)],
    ['Overused / underused', over + ' / ' + under]]);
  drawChart('Completed sessions per charger (' + label + ')', rows.map(x => ({ label: x.c.id, value: x.n })), v => v);
  drawTable('Charger utilization', ['Charger', 'Station', 'Connector', 'Sessions', 'Compared to average', 'Level'],
    rows.map(x => [x.c.id, stationName(x.c.stationId), x.c.connector, x.n,
      (avg ? Math.round(x.n / avg * 100) : 0) + '%', level(x.n, avg)]));
}

// UC-06 main flow
function generate() {
  clearOutput();
  const type = $('reportType').value, period = $('reportPeriod').value, st = $('reportStation').value;

  if (!PERIODS[period]) { showMessage('error', 'Choose a valid period: daily, weekly or monthly.'); return; }

  try {
    if (location.search.includes('fail=1')) throw new Error('Simulated failure');

    const days = lastDays(PERIODS[period]);
    const keys = new Set(days.map(d => d.key));
    const list = D.reservations.filter(r => keys.has(r.date) && (st === 'all' || r.stationId === st));

    if (!list.length) { showMessage('info', 'No data found for the selected period and station.'); return; }

    const label = period;
    if (type === 'usage') usageReport(list, days, label);
    else if (type === 'revenue') revenueReport(list, days, label);
    else utilizationReport(list, st, label);
  } catch (e) {
    clearOutput();
    showMessage('error', 'Report generation failed. Please try again.');
  }
}

$('reportForm').addEventListener('submit', e => { e.preventDefault(); generate(); });

// export the table on screen as a CSV file
$('exportBtn').addEventListener('click', () => {
  const lines = [...document.querySelectorAll('#tableCard tr')].map(tr =>
    [...tr.children].map(c => '"' + c.textContent.replace(/"/g, '""') + '"').join(','));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
  a.download = 'vroom-report.csv';
  a.click();
  URL.revokeObjectURL(a.href);
});