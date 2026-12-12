
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let pendingEmail = null;

// the account fields can be named differently by the Register page, so we check the common names
const nameOf = u => u.fullName || u.name || u.email;
const phoneOf = u => u.phoneNumber || u.phone || '-';
const statusOf = u => u.status === 'Suspended' ? 'Suspended' : 'Active';
const drivers = () => readList('users').filter(u => u.role !== 'admin');

function showMessage(text) {
  $('message').innerHTML = text ? `<div class="msg success">${esc(text)}</div>` : '';
}

function render() {
  const all = drivers();
  $('summary').innerHTML = [
    ['Total users', all.length],
    ['Active', all.filter(u => statusOf(u) === 'Active').length],
    ['Suspended', all.filter(u => statusOf(u) === 'Suspended').length]
  ].map(([l, v]) => `<div class="card stat"><div class="label">${l}</div><div class="value">${v}</div></div>`).join('');

  const q = $('search').value.trim().toLowerCase(), status = $('statusFilter').value;
  const list = all.filter(u =>
    (nameOf(u) + ' ' + u.email).toLowerCase().includes(q) && (status === 'all' || statusOf(u) === status));

  $('tableTitle').textContent = 'Users (' + list.length + ')';
  $('usersBody').innerHTML = list.length
    ? list.map(u => {
        const suspended = statusOf(u) === 'Suspended';
        return `<tr>
          <td>${esc(nameOf(u))}</td><td>${esc(u.email)}</td><td>${esc(phoneOf(u))}</td>
          <td>${getUserReservations(u.email).length}</td>
          <td><span class="badge ${suspended ? 'suspended' : 'active'}">${statusOf(u)}</span></td>
          <td><button type="button" class="btn ${suspended ? 'restore' : 'suspend'}" data-email="${esc(u.email)}">${suspended ? 'Restore' : 'Suspend'}</button></td></tr>`;
      }).join('')
    : '<tr><td colspan="6" class="empty">' + (all.length
        ? 'No users match your search.'
        : 'No user accounts yet. Accounts appear here after drivers register.') + '</td></tr>';
}

// open the confirmation window
$('usersBody').addEventListener('click', e => {
  const btn = e.target.closest('[data-email]');
  if (!btn) return;
  pendingEmail = btn.dataset.email;
  const u = drivers().find(x => x.email === pendingEmail);
  const suspending = statusOf(u) === 'Active';
  $('confirmTitle').textContent = suspending ? 'Suspend account' : 'Restore account';
  $('confirmText').textContent = suspending
    ? 'Suspend ' + nameOf(u) + '? They will not be able to log in until the account is restored.'
    : 'Restore ' + nameOf(u) + '? They will be able to log in again.';
  $('confirmBtn').textContent = suspending ? 'Suspend account' : 'Restore account';
  $('confirmBtn').className = 'btn ' + (suspending ? 'danger' : 'primary');
  $('confirmDialog').showModal();
});

$('confirmBtn').addEventListener('click', () => {
  const users = readList('users');
  const u = users.find(x => x.email === pendingEmail);
  u.status = statusOf(u) === 'Active' ? 'Suspended' : 'Active';
  writeList('users', users);
  $('confirmDialog').close();
  showMessage(nameOf(u) + ' is now ' + u.status.toLowerCase() + '.');
  render();
});
$('cancelBtn').addEventListener('click', () => $('confirmDialog').close());
$('search').addEventListener('input', render);
$('statusFilter').addEventListener('change', render);

render();