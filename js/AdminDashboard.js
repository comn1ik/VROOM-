const D = window.VroomData;
const iso = d => d.toISOString().slice(0, 10);
const money = n => n.toFixed(2) + ' SAR';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

//summary statistics
function renderStats() {
  const todays = D.reservations.filter(r => r.date === iso(D.today) && r.status === 'Completed');
  const revenue = todays.reduce((t, r) => t + r.revenue, 0);
  const cards = [
    ['Total stations', D.stations.length, ''],
    ['Total chargers', D.chargers.length, ''],
    ['Registered users', D.users.length, ''],
    ["Today's sessions", todays.length, ''],
    ["Today's revenue", money(revenue), ''],
    ['Chargers in use', D.chargers.filter(c => c.status === 'Occupied').length, 'charging'],
    ['Out of service', D.chargers.filter(c => c.status === 'Out of Service').length, '']];
  document.getElementById('stats').innerHTML = cards.map(c =>
    `<div class="card stat ${c[2]}"><div class="label">${c[0]}</div><div class="value">${c[1]}</div></div>`).join('');
}

//  reservations vs cancellations, last 7 days
function renderTrend() {
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(D.today); d.setDate(d.getDate() - i); days.push(d); }
  const data = days.map(d => {
    const list = D.reservations.filter(r => r.date === iso(d));
    return { label: d.toLocaleDateString('en', { weekday: 'short' }), res: list.length, can: list.filter(r => r.status === 'Cancelled').length };
  });
  const max = Math.max(...data.map(x => x.res), 1);
  document.getElementById('trend').innerHTML = data.map(x =>
    `<div class="day"><div class="pair">
      <div class="b res" style="height:${x.res / max * 100}%" title="${x.res} reservations"></div>
      <div class="b can" style="height:${x.can / max * 100}%" title="${x.can} cancellations"></div></div>
      <span class="tag">${x.label}</span></div>`).join('');
  const tr = data.reduce((t, x) => t + x.res, 0), tc = data.reduce((t, x) => t + x.can, 0);
  document.getElementById('trendNote').textContent = `${tc} of ${tr} reservations were cancelled this week (${tr ? Math.round(tc / tr * 100) : 0}%).`;
}

// suspend / restore accounts
function renderUsers() {
  document.getElementById('users').innerHTML = D.users.length
    ? D.users.map(u => {
        const suspended = u.status === 'Suspended';
        return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
          <td><span class="badge ${suspended ? 'suspended' : 'active'}">${esc(u.status)}</span></td>
          <td><button class="btn ${suspended ? 'restore' : 'suspend'}" data-id="${u.id}">${suspended ? 'Restore' : 'Suspend'}</button></td></tr>`;
      }).join('')
    : '<tr><td colspan="4" class="empty">No user accounts yet.</td></tr>';
}

document.getElementById('users').addEventListener('click', e => {
  const btn = e.target.closest('button[data-id]');
  if (!btn) return;
  const u = D.users.find(x => x.id === Number(btn.dataset.id));
  u.status = u.status === 'Active' ? 'Suspended' : 'Active';
  D.saveUsers();
  renderUsers();
});

renderStats();
renderTrend();
renderUsers();