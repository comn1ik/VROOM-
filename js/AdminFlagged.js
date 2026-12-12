
const D = window.VroomData;
const $ = id => document.getElementById(id);
const stationName = id => D.stations.find(s => s.id === id).name;

D.stations.forEach(s => $('station').insertAdjacentHTML('beforeend', `<option value="${s.id}">${s.name}</option>`));


function powerOf(c) {
  const raw = getCharger(c.id);
  return raw ? raw.chargingPower + ' kW' : '-';
}

function activeReservations(c) {
  return getAllReservations().filter(r =>
    r.chargerId === c.id && ACTIVE_RESERVATION_STATUSES.includes(r.reservationStatus)).length;
}

function render() {
  const st = $('station').value;
  const inScope = D.chargers.filter(c => st === 'all' || c.stationId === st);
  const flagged = inScope.filter(c => c.status === 'Out of Service');

  $('summary').innerHTML = [
    ['Flagged chargers', flagged.length],
    ['Share of chargers', inScope.length ? Math.round(flagged.length / inScope.length * 100) + '%' : '0%'],
    ['Stations affected', new Set(flagged.map(c => c.stationId)).size]
  ].map(([l, v]) => `<div class="card stat"><div class="label">${l}</div><div class="value">${v}</div></div>`).join('');

 
  $('flagged').innerHTML = flagged.length
    ? flagged.map(c => `<tr>
        <td>${c.id}</td><td>${stationName(c.stationId)}</td><td>${c.connector}</td><td>${powerOf(c)}</td>
        <td><span class="badge out">Out of Service</span></td><td>${activeReservations(c)}</td></tr>`).join('')
    : '<tr><td colspan="6" class="empty">No flagged chargers. All chargers are working.</td></tr>';
}

$('station').addEventListener('change', render);
render();