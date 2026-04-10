const API = 'http://localhost/uptm-backend/api';

// Local HTML escape function
function hU(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

/* ── Render Users page ─────────────────────────────────────── */
async function renderUsers() {
  document.getElementById('page-users').innerHTML = `
    <div class="page-banner">
      <div class="page-banner-inner">
        <div>
          <div class="page-banner-title">👥 User Management</div>
          <div class="page-banner-sub">Add and manage admin and student accounts</div>
        </div>
        <button class="btn btn-accent" onclick="openAddUserModal()">+ Add User</button>
      </div>
    </div>
    <div class="main">
      <div id="users-content">
        <div style="text-align:center;padding:3rem;color:var(--muted)">Loading users...</div>
      </div>
    </div>`;

  // Wait for DOM to update before fetching
  setTimeout(loadUsers, 50);
}

async function loadUsers() {
  const container = document.getElementById('users-content');
  if (!container) { console.error('users-content not found'); return; }

  try {
    const res = await fetch(`${API}/get-users.php`, { credentials: 'include' });

    // Check if response is ok
    if (!res.ok) {
      container.innerHTML = `<div class="card empty-state"><div class="empty-icon">⚠️</div>Server error: ${res.status}</div>`;
      return;
    }

    const text = await res.text();

    // Try to parse JSON
    let data;
    try {
      data = JSON.parse(text);
    } catch (e) {
      console.error('JSON parse error:', text);
      container.innerHTML = `<div class="card empty-state"><div class="empty-icon">⚠️</div>Invalid response from server.</div>`;
      return;
    }

    if (!data.success) {
      container.innerHTML = `<div class="card empty-state"><div class="empty-icon">⚠️</div>${data.message}</div>`;
      return;
    }

    const users       = data.users;
    const superAdmins = users.filter(u => u.role === 'superadmin');
    const admins      = users.filter(u => u.role === 'admin');
    const students    = users.filter(u => u.role === 'student');

    container.innerHTML = `
      ${superAdmins.length ? usersTable('👑 Super Admin Accounts', superAdmins) + '<div style="margin-top:1.25rem"></div>' : ''}
      ${usersTable('🔑 Admin Accounts', admins)}
      <div style="margin-top:1.25rem"></div>
      ${usersTable('🎓 Student Accounts', students)}
    `;
  } catch (err) {
    console.error('loadUsers error:', err);
    const container2 = document.getElementById('users-content');
    if (container2) container2.innerHTML =
      `<div class="card empty-state"><div class="empty-icon">⚠️</div>Cannot connect to server. Make sure XAMPP is running.<br/><small style="color:var(--muted)">${err.message}</small></div>`;
  }
}

function usersTable(title, users) {
  if (!users.length) return `
    <div class="card">
      <div class="card-header"><div class="card-title">${title}</div></div>
      <div style="text-align:center;padding:1.5rem;color:var(--muted);font-size:0.875rem">No accounts yet</div>
    </div>`;

  const rows = users.map(u => {
    const roleBadge = u.role === 'superadmin'
      ? `<span style="background:#fef3c7;color:#92400e;border:1px solid #fde68a;border-radius:99px;padding:0.15rem 0.6rem;font-size:0.68rem;font-weight:700">👑 Super Admin</span>`
      : u.role === 'admin'
      ? `<span style="background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:99px;padding:0.15rem 0.6rem;font-size:0.68rem;font-weight:700">🔑 Admin</span>`
      : `<span style="background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;border-radius:99px;padding:0.15rem 0.6rem;font-size:0.68rem;font-weight:700">🎓 Student</span>`;

    return `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:0.6rem">
          ${makeAvatar(u.name)}
          <div>
            <div style="font-weight:700;font-size:0.875rem">${hU(u.name)}</div>
            <div style="color:var(--muted);font-size:0.72rem">${hU(u.email)}</div>
          </div>
        </div>
      </td>
      <td>${roleBadge}</td>
      <td>${u.matric_number ? `<span class="tag">${hU(u.matric_number)}</span>` : '<span style="color:var(--muted);font-size:0.75rem">—</span>'}</td>
      <td>
        ${u.totp_enabled
          ? '<span class="status approved">● 2FA On</span>'
          : '<span class="status pending">● 2FA Off</span>'}
      </td>
      <td>${u.is_active
          ? '<span class="status approved">● Active</span>'
          : '<span class="status rejected">● Inactive</span>'}</td>
      <td>
        <div style="display:flex;gap:0.35rem">
          <button class="btn btn-sm btn-edit" onclick="openResetPasswordModal(${u.id}, '${hU(u.name)}')">Reset Password</button>
          ${u.is_active
            ? `<button class="btn btn-sm btn-danger" onclick="toggleUserStatus(${u.id}, 0, '${hU(u.name)}')">Deactivate</button>`
            : `<button class="btn btn-sm btn-approve" onclick="toggleUserStatus(${u.id}, 1, '${hU(u.name)}')">Activate</button>`}
        </div>
      </td>
    </tr>`}).join('');

  return `
    <div class="card">
      <div class="card-header">
        <div class="card-title">${title}</div>
        <span class="space-badge">${users.length} account${users.length !== 1 ? 's' : ''}</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Name / Email</th><th>Role</th><th>Matric No.</th><th>2FA</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>`;
}

/* ── Add User Modal ────────────────────────────────────────── */
function openAddUserModal() {
  openModal(`
    <div class="modal-title">➕ Add New User</div>

    <div class="input-group">
      <label class="input-label">Role</label>
      <select class="select" id="u-role" onchange="updateEmailPlaceholder()">
        <option value="superadmin">👑 Super Admin</option>
        <option value="admin">🔑 Admin</option>
        <option value="student">🎓 Student</option>
      </select>
    </div>
    <div class="input-group">
      <label class="input-label">Full Name</label>
      <input class="input" id="u-name" placeholder="e.g. Ahmad bin Ali" />
    </div>
    <div class="input-group">
      <label class="input-label">Email Address</label>
      <input class="input" type="email" id="u-email" placeholder="name@uptm.edu.my" />
    </div>
    <div class="input-group">
      <label class="input-label">Matric Number <span style="color:var(--muted);font-weight:400">(students only — optional)</span></label>
      <input class="input" id="u-matric" placeholder="e.g. 2021234567" />
    </div>
    <div class="input-group">
      <label class="input-label">Password</label>
      <input class="input" type="password" id="u-pass" placeholder="Min 8 chars, 1 uppercase, 1 number, 1 special" />
    </div>
    <div class="input-group">
      <label class="input-label">Confirm Password</label>
      <input class="input" type="password" id="u-pass2" placeholder="Re-enter password" />
    </div>

    <div id="u-err" class="alert alert-error" style="display:none"></div>

    <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:0.75rem;font-size:0.78rem;color:#0369a1;margin-bottom:1rem">
      📱 After the account is created, the user must visit:<br/>
      <strong>http://localhost/uptm-backend/setup-2fa-user.php</strong><br/>
      to activate Google Authenticator on their account.
    </div>

    <div class="flex-gap">
      <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="submitAddUser()">Create Account</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>
  `);
}

function updateEmailPlaceholder() {
  const role = (document.getElementById('u-role') || {}).value;
  const el   = document.getElementById('u-email');
  if (el) el.placeholder = role === 'student' ? 'name@student.uptm.edu.my' : 'name@uptm.edu.my';
}

async function submitAddUser() {
  const name   = (document.getElementById('u-name')   || {}).value?.trim();
  const email  = (document.getElementById('u-email')  || {}).value?.trim();
  const pass   = (document.getElementById('u-pass')   || {}).value;
  const pass2  = (document.getElementById('u-pass2')  || {}).value;
  const role   = (document.getElementById('u-role')   || {}).value;
  const matric = (document.getElementById('u-matric') || {}).value?.trim();
  const errEl  = document.getElementById('u-err');

  if (!name || !email || !pass) {
    errEl.textContent = 'Name, email and password are required.';
    errEl.style.display = 'block'; return;
  }
  if (pass !== pass2) {
    errEl.textContent = 'Passwords do not match.';
    errEl.style.display = 'block'; return;
  }

  const domain = role === 'admin' ? '@uptm.edu.my' : '@student.uptm.edu.my';
  if (!email.toLowerCase().endsWith(domain)) {
    errEl.textContent = `${role === 'admin' ? 'Admin' : 'Student'} email must end with ${domain}`;
    errEl.style.display = 'block'; return;
  }

  try {
    const res  = await fetch(`${API}/add-user.php`, {
      method:      'POST',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ name, email, password: pass, role, matric }),
    });
    const data = await res.json();

    if (data.success) {
      closeModal();
      showToast(`Account created for ${name}!`, 'success');
      await loadUsers();
    } else {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server.';
    errEl.style.display = 'block';
  }
}

/* ── Reset Password Modal ──────────────────────────────────── */
function openResetPasswordModal(userId, name) {
  openModal(`
    <div class="modal-title">🔑 Reset Password</div>
    <div style="font-size:0.875rem;color:var(--muted);margin-bottom:1.25rem">
      Set a new password for <strong style="color:var(--text)">${name}</strong>
    </div>
    <div class="input-group">
      <label class="input-label">New Password</label>
      <input class="input" type="password" id="rp-pass" placeholder="Min 8 chars, 1 uppercase, 1 number, 1 special" />
    </div>
    <div class="input-group">
      <label class="input-label">Confirm New Password</label>
      <input class="input" type="password" id="rp-pass2" placeholder="Re-enter new password" />
    </div>
    <div id="rp-err" class="alert alert-error" style="display:none"></div>
    <div class="flex-gap">
      <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="submitResetPassword(${userId}, '${name}')">Reset Password</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>
  `);
}

async function submitResetPassword(userId, name) {
  const pass  = (document.getElementById('rp-pass')  || {}).value;
  const pass2 = (document.getElementById('rp-pass2') || {}).value;
  const errEl = document.getElementById('rp-err');

  if (!pass) { errEl.textContent = 'Password is required.'; errEl.style.display = 'block'; return; }
  if (pass !== pass2) { errEl.textContent = 'Passwords do not match.'; errEl.style.display = 'block'; return; }

  try {
    const res  = await fetch(`${API}/reset-password.php`, {
      method:      'POST',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ user_id: userId, password: pass }),
    });
    const data = await res.json();
    if (data.success) {
      closeModal();
      showToast(`Password reset for ${name}`, 'success');
    } else {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server.';
    errEl.style.display = 'block';
  }
}

/* ── Toggle user active/inactive ───────────────────────────── */
async function toggleUserStatus(userId, status, name) {
  const action = status === 1 ? 'activate' : 'deactivate';
  if (!confirm(`Are you sure you want to ${action} ${name}?`)) return;

  try {
    const res  = await fetch(`${API}/toggle-user.php`, {
      method:      'POST',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ user_id: userId, is_active: status }),
    });
    const data = await res.json();
    if (data.success) {
      showToast(`${name} has been ${action}d.`, status === 1 ? 'success' : 'info');
      await loadUsers();
    } else {
      showToast(data.message, 'warn');
    }
  } catch (err) {
    showToast('Cannot connect to server.', 'warn');
  }
}
