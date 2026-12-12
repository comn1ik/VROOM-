
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let editingId = null;   // null means "adding a new station"
let deletingId = null;

function nextStationId() {
  const nums = getStations().map(s => parseInt(String(s.stationId).replace(/\D/g, ''), 10) || 0);
  return 'ST' + String(Math.max(0, ...nums) + 1).padStart(3, '0');
}

function showMessage(text) {
  $('message').innerHTML = text ? `<div class="msg success">${esc(text)}</div>` : '';
}

function render() {
  const q = $('search').value.trim().toLowerCase();
  const list = getStations().filter(s => (s.stationName + ' ' + s.address).toLowerCase().includes(q));
  $('tableTitle').textContent = 'Stations (' + list.length + ')';
  $('stationsBody').innerHTML = list.length
    ? list.map(s => `<tr>
        <td>${esc(s.stationId)}</td><td>${esc(s.stationName)}</td><td>${esc(s.address)}</td>
        <td>${esc(s.openingHours)}</td><td>${getStationChargers(s.stationId).length}</td>
        <td><div class="row-actions">
          <button type="button" class="btn outline small" data-edit="${esc(s.stationId)}">Edit</button>
          <button type="button" class="btn suspend" data-delete="${esc(s.stationId)}">Delete</button>
        </div></td></tr>`).join('')
    : '<tr><td colspan="6" class="empty">No stations found. Click "Add station" to create one.</td></tr>';
}

// add / edit 
function clearErrors() {
  ['eName', 'eAddress', 'eLat', 'eLng', 'eHours'].forEach(id => $(id).textContent = '');
}

function openForm(id) {
  editingId = id;
  const s = id ? getStation(id) : null;
  $('formTitle').textContent = s ? 'Edit station' : 'Add station';
  $('fName').value = s ? s.stationName : '';
  $('fAddress').value = s ? s.address : '';
  $('fLat').value = s ? s.latitude : '';
  $('fLng').value = s ? s.longitude : '';
  $('fHours').value = s ? s.openingHours : '24 hours';
  clearErrors();
  $('stationDialog').showModal();
}

// data validation
function validate() {
  clearErrors();
  let ok = true;
  const fail = (id, msg) => { $(id).textContent = msg; ok = false; };
  const name = $('fName').value.trim(), address = $('fAddress').value.trim();
  const lat = $('fLat').value.trim(), lng = $('fLng').value.trim(), hours = $('fHours').value.trim();

  if (!name) fail('eName', 'Enter the station name.');
  else if (getStations().some(s => s.stationName.toLowerCase() === name.toLowerCase() && s.stationId !== editingId))
    fail('eName', 'A station with this name already exists.');
  if (!address) fail('eAddress', 'Enter the station address.');
  if (lat === '' || isNaN(lat) || lat < -90 || lat > 90) fail('eLat', 'Enter a number between -90 and 90.');
  if (lng === '' || isNaN(lng) || lng < -180 || lng > 180) fail('eLng', 'Enter a number between -180 and 180.');
  if (!hours) fail('eHours', 'Enter the opening hours.');

  return ok ? { name, address, lat: Number(lat), lng: Number(lng), hours } : null;
}

$('stationForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = validate();
  if (!v) return;
  const stations = getStations();
  if (editingId) {
    const s = stations.find(x => x.stationId === editingId);
    s.stationName = v.name; s.address = v.address;
    s.latitude = v.lat; s.longitude = v.lng; s.openingHours = v.hours;
    showMessage('Station updated.');
  } else {
    stations.push({ stationId: nextStationId(), stationName: v.name, address: v.address,
      latitude: v.lat, longitude: v.lng, openingHours: v.hours });
    showMessage('Station added.');
  }
  saveStations(stations);
  $('stationDialog').close();
  render();
});

//  delete 
const activeOn = ids => getAllReservations().filter(r =>
  ids.includes(r.chargerId) && ACTIVE_RESERVATION_STATUSES.includes(r.reservationStatus));

function openDelete(id) {
  deletingId = id;
  const chargerIds = getStationChargers(id).map(c => c.chargerId);
  const active = activeOn(chargerIds).length;
  $('deleteText').textContent = 'Delete "' + getStation(id).stationName + '"? Its ' + chargerIds.length +
    ' charger(s) will be deleted too' + (active ? ' and ' + active + ' active reservation(s) will be cancelled.' : '.') +
    ' This cannot be undone.';
  $('deleteDialog').showModal();
}

$('confirmDelete').addEventListener('click', () => {
  const chargerIds = getStationChargers(deletingId).map(c => c.chargerId);
  const reservations = getAllReservations();
  reservations.forEach(r => {
    if (chargerIds.includes(r.chargerId) && ACTIVE_RESERVATION_STATUSES.includes(r.reservationStatus)) {
      r.reservationStatus = 'Cancelled';
      r.chargerStatus = 'Available';
      r.cancelReason = 'Station removed by admin';
      r.cancelledAt = new Date().toISOString();
    }
  });
  saveAllReservations(reservations);
  saveChargers(getChargers().filter(c => c.stationId !== deletingId));
  saveStations(getStations().filter(s => s.stationId !== deletingId));
  $('deleteDialog').close();
  showMessage('Station deleted.');
  render();
});

//  events 
$('addBtn').addEventListener('click', () => openForm(null));
$('search').addEventListener('input', render);
$('stationsBody').addEventListener('click', e => {
  const edit = e.target.closest('[data-edit]'), del = e.target.closest('[data-delete]');
  if (edit) openForm(edit.dataset.edit);
  if (del) openDelete(del.dataset.delete);
});
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

render();