const DAPI = 'http://localhost/uptm-backend/api';

async function renderDashboard() {
  document.getElementById('page-dashboard').innerHTML = `
    <div class="page-banner">
      <div class="page-banner-title">📊 Booking Dashboard</div>
      <div class="page-banner-sub">Manage and review all student business space requests</div>
    </div>
    <div class="main" id="dashboard-content">
      <div style="text-align:center;padding:3rem;color:var(--muted)">Loading...</div>
    </div>`;

  setTimeout(loadDashboard, 50);
}

async function loadDashboard() {
  const container = document.getElementById('dashboard-content');
  if (!container) return;

  try {
    const res  = await fetch(`${DAPI}/bookings.php`, { credentials: 'include' });
    const data = await res.json();

    if (!data.success) {
      container.innerHTML = `<div class="card empty-state"><div class="empty-icon">⚠️</div>${data.message}</div>`;
      return;
    }

    const allBookings = data.bookings || [];
    const pending     = allBookings.filter(b => b.status === 'pending').length;
    const approved    = allBookings.filter(b => b.status === 'approved').length;

    // Also fetch total spaces count
    let spaceCount = 0;
    try {
      const sr   = await fetch(`${DAPI}/spaces.php`, { credentials: 'include' });
      const sd   = await sr.json();
      spaceCount = sd.success ? sd.spaces.length : 0;
    } catch (e) {}

    // Update nav badge
    bookings = allBookings; // keep in sync for badge
    renderNavTabs();

    const rows = allBookings.map(b => {
      const actions = b.status === 'pending'
        ? `<div style="display:flex;gap:0.35rem">
             <button class="btn btn-sm btn-approve" onclick="updateBooking(${b.id},'approved')">✓ Approve</button>
             <button class="btn btn-sm btn-reject"  onclick="updateBooking(${b.id},'rejected')">✗ Reject</button>
           </div>`
        : `<span style="color:var(--muted);font-size:0.75rem">—</span>`;

      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:0.6rem">
              ${makeAvatar(b.student_name || 'Unknown')}
              <div>
                <div style="font-weight:700;font-size:0.875rem">${b.student_name || 'Unknown'}</div>
                <div style="color:var(--muted);font-size:0.72rem">${b.matric_number || '—'}</div>
              </div>
            </div>
          </td>
          <td>
            <div style="font-weight:600">${b.space_name || '(removed)'}</div>
            <div style="color:var(--muted);font-size:0.72rem">${b.space_type || ''} ${b.space_location ? '· ' + b.space_location : ''}</div>
          </td>
          <td>
            <div style="font-size:0.85rem">${b.date}</div>
            <div style="color:var(--muted);font-size:0.72rem">${b.time_slot}</div>
          </td>
          <td><span class="tag">${b.purpose}</span></td>
          <td>${statusBadge(b.status)}</td>
          <td>${actions}</td>
        </tr>`;
    }).join('');

    container.innerHTML = `
      <div class="grid-stats">
        <div class="stat-card"><div class="stat-icon gold">⏳</div><div><div class="stat-label">Pending</div><div class="stat-value" style="color:#92400e">${pending}</div></div></div>
        <div class="stat-card"><div class="stat-icon green">✅</div><div><div class="stat-label">Approved</div><div class="stat-value" style="color:#166534">${approved}</div></div></div>
        <div class="stat-card"><div class="stat-icon blue">🏢</div><div><div class="stat-label">Total Spaces</div><div class="stat-value">${spaceCount}</div></div></div>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">📋 All Booking Requests</div>
          ${pending > 0 ? `<span class="status pending">${pending} awaiting review</span>` : ''}
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Student</th><th>Space</th><th>Date & Time</th><th>Purpose</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>${rows.length ? rows : '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:2rem">No bookings yet</td></tr>'}</tbody>
          </table>
        </div>
      </div>`;

  } catch (err) {
    if (container) container.innerHTML =
      `<div class="card empty-state"><div class="empty-icon">⚠️</div>Cannot connect to server. Make sure XAMPP is running.</div>`;
  }
}

async function updateBooking(id, status) {
  try {
    const res  = await fetch(`${DAPI}/bookings.php?id=${id}`, {
      method:      'PUT',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ status }),
    });
    const data = await res.json();
    if (data.success) {
      showToast(`Booking ${status} successfully.`, status === 'approved' ? 'success' : 'info');
      await loadDashboard();
    } else {
      showToast(data.message, 'warn');
    }
  } catch (err) {
    showToast('Cannot connect to server.', 'warn');
  }
}
