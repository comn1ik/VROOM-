
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATUSES = ['Available', 'Reserved', 'Occupied', 'Out of Service'];
const badge = { 'Available': 'available', 'Reserved': 'reserved', 'Occupied': 'occupied', 'Out of Service': 'out' };
let editingId = null;   
let deletingId = null;

const stationName = id => { const s = getStation(id); return s ? s.stationName : id; };

function nextChargerId() {
  const nums = getChargers().map(c => parseInt(String(c.chargerId).replace(/\D/g, ''), 10) || 0);
  return 'CH' + String(Math.max(0, ...nums) + 1).padStart(3, '0');
}

function showMessage(text) {
  $('message').innerHTML = text ? `<div class="msg success">${esc(text)}</div>` : '';
}

// cancel the active reservations of a charger (used when it goes out of service or is deleted)
function cancelReservations(chargerId, reason) {
  const list = getAllReservations();
  let n = 0;
  list.forEach(r => {
    if (r.chargerId === chargerId && ACTIVE_RESERVATION_STATUSES.includes(r.reservationStatus)) {
      r.reservationStatus = 'Cancelled';
      r.chargerStatus = 'Available';
      r.cancelReason = reason;
      r.cancelledAt = new Date().toISOString();
      n++;
    }
  });
  if (n) saveAllReservations(list);
  return n;
}

//  table 
function renderFilters() {
  const keep = $('stationFilter').value;
  $('stationFilter').innerHTML = '<option value="all">All stations</option>' +
    getStations().map(s => `<option value="${esc(s.stationId)}">${esc(s.stationName)}</option>`).join('');
  $('stationFilter').value = [...$('stationFilter').options].some(o => o.value === keep) ? keep : 'all';
}

function render() {
  const all = getChargers();
  $('summary').innerHTML = STATUSES.map(s =>
    `<div class="card stat"><div class="label">${s}</div><div class="value">${all.filter(c => c.status === s).length}</div></div>`).join('');

  const st = $('stationFilter').value, status = $('statusFilter').value;
  const list = all.filter(c => (st === 'all' || c.stationId === st) && (status === 'all' || c.status === status));
  $('tableTitle').textContent = 'Chargers (' + list.length + ')';
  $('chargersBody').innerHTML = list.length
    ? list.map(c => `<tr>
        <td>${esc(c.chargerId)}</td><td>${esc(stationName(c.stationId))}</td><td>${esc(c.connectorType)}</td>
        <td>${esc(c.chargingPower)} kW</td><td>${Number(c.pricePerKwh).toFixed(2)} SAR</td>
        <td><span class="badge ${badge[c.status]}">${esc(c.status)}</span><br>
          <select data-status="${esc(c.chargerId)}" aria-label="Change status of ${esc(c.chargerId)}" style="min-width:150px;margin-top:6px">
            ${STATUSES.map(s => `<option${s === c.status ? ' selected' : ''}>${s}</option>`).join('')}
          </select></td>
        <td><div class="row-actions">
          <button type="button" class="btn outline small" data-edit="${esc(c.chargerId)}">Edit</button>
          <button type="button" class="btn suspend" data-delete="${esc(c.chargerId)}">Delete</button>
        </div></td></tr>`).join('')
    : '<tr><td colspan="7" class="empty">No chargers found. Click "Add charger" to register one.</td></tr>';
}

//  change status 
$('chargersBody').addEventListener('change', e => {
  const sel = e.target.closest('[data-status]');
  if (!sel) return;
  const chargers = getChargers();
  const c = chargers.find(x => x.chargerId === sel.dataset.status);
  c.status = sel.value;
  saveChargers(chargers);
  let text = 'Status of ' + c.chargerId + ' changed to ' + c.status + '.';
  if (c.status === 'Out of Service') {
    const n = cancelReservations(c.chargerId, 'Charger out of service');
    if (n) text += ' ' + n + ' active reservation(s) cancelled.';
  }
  showMessage(text);
  render();
});

//  add / edit 
function clearErrors() { ['eStation', 'ePower', 'ePrice'].forEach(id => $(id).textContent = ''); }

function openForm(id) {
  editingId = id;
  const c = id ? getCharger(id) : null;
  $('fStation').innerHTML = getStations().map(s =>
    `<option value="${esc(s.stationId)}">${esc(s.stationName)}</option>`).join('');
  $('formTitle').textContent = c ? 'Edit charger ' + c.chargerId : 'Add charger';
  $('fStation').value = c ? c.stationId : (getStations()[0] ? getStations()[0].stationId : '');
  $('fConnector').value = c ? c.connectorType : 'AC';
  $('fPower').value = c ? c.chargingPower : '';
  $('fPrice').value = c ? Number(c.pricePerKwh).toFixed(2) : '';
  clearErrors();
  $('chargerDialog').showModal();
}

//  data validation
function validate() {
  clearErrors();
  let ok = true;
  const fail = (id, msg) => { $(id).textContent = msg; ok = false; };
  const station = $('fStation').value, power = $('fPower').value.trim(), price = $('fPrice').value.trim();

  if (!station) fail('eStation', 'Add a station first, then register the charger.');
  if (power === '' || isNaN(power) || power <= 0 || power > 350) fail('ePower', 'Enter a power between 1 and 350 kW.');
  if (price === '' || isNaN(price) || price <= 0 || price > 10) fail('ePrice', 'Enter a price between 0.01 and 10 SAR.');

  return ok ? { station, connector: $('fConnector').value, power: Number(power), price: Number(Number(price).toFixed(2)) } : null;
}

$('chargerForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = validate();
  if (!v) return;
  const chargers = getChargers();
  if (editingId) {
    const c = chargers.find(x => x.chargerId === editingId);
    c.stationId = v.station; c.connectorType = v.connector; c.chargingPower = v.power; c.pricePerKwh = v.price;
    showMessage('Charger updated.');
  } else {
    chargers.push({ chargerId: nextChargerId(), stationId: v.station, connectorType: v.connector,
      chargingPower: v.power, pricePerKwh: v.price, status: 'Available' });
    showMessage('Charger added.');
  }
  saveChargers(chargers);
  $('chargerDialog').close();
  render();
});

//  delete 
function openDelete(id) {
  deletingId = id;
  const n = getAllReservations().filter(r => r.chargerId === id && ACTIVE_RESERVATION_STATUSES.includes(r.reservationStatus)).length;
  $('deleteText').textContent = 'Delete charger ' + id + '?' +
    (n ? ' Its ' + n + ' active reservation(s) will be cancelled.' : '') + ' This cannot be undone.';
  $('deleteDialog').showModal();
}

$('confirmDelete').addEventListener('click', () => {
  cancelReservations(deletingId, 'Charger removed by admin');
  saveChargers(getChargers().filter(c => c.chargerId !== deletingId));
  $('deleteDialog').close();
  showMessage('Charger deleted.');
  render();
});

//  events 
$('addBtn').addEventListener('click', () => openForm(null));
$('stationFilter').addEventListener('change', render);
$('statusFilter').addEventListener('change', render);
$('chargersBody').addEventListener('click', e => {
  const edit = e.target.closest('[data-edit]'), del = e.target.closest('[data-delete]');
  if (edit) openForm(edit.dataset.edit);
  if (del) openDelete(del.dataset.delete);
});
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));

renderFilters();
render();