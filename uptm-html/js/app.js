document.addEventListener('DOMContentLoaded', async () => {
  // Hide all pages on load
  ['dashboard', 'spaces', 'mybooking', 'pos', 'guide', 'users', 'sales'].forEach(id => {
    const el = document.getElementById('page-' + id);
    if (el) el.style.display = 'none';
  });

  // ── Try to restore session on page load / refresh ─────────────
  try {
    // Add timestamp to prevent browser caching the response
    const res  = await fetch(`http://localhost/uptm-backend/api/me.php?t=${Date.now()}`, {
      credentials: 'include',
      cache:       'no-store',
      headers:     { 'Cache-Control': 'no-cache' }
    });
    const data = await res.json();

    if (data.success && data.user) {
      await restoreSession(data.user);
    } else {
      // Session invalid — make sure login page is shown and app is hidden
      document.getElementById('page-app').style.display   = 'none';
      document.getElementById('page-login').style.display = 'flex';
    }
  } catch (err) {
    // Cannot connect — show login page
    document.getElementById('page-app').style.display   = 'none';
    document.getElementById('page-login').style.display = 'flex';
  }

  // Load login page announcement regardless
  loadLoginAnnouncement();
});

/* ── Restore session after page refresh ────────────────────── */
async function restoreSession(user) {
  currentUser = { role: user.role, name: user.name };

  // For student/superadmin — load bookings first for POS tab
  if (user.role === 'student' || user.role === 'superadmin') {
    try {
      const res  = await fetch('http://localhost/uptm-backend/api/bookings.php', {
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success) myBookingsData = data.bookings || [];
    } catch (e) {}
  }

  // Show the app
  document.getElementById('page-login').style.display = 'none';
  document.getElementById('page-app').style.display   = 'flex';
  document.getElementById('page-app').style.flexDirection = 'column';

  document.getElementById('nav-username').textContent = currentUser.name;
  document.getElementById('nav-role').textContent     = currentUser.role;

  const avEl = document.getElementById('nav-avatar');
  if (avEl) {
    avEl.outerHTML = makeAvatar(currentUser.name, 34)
      .replace('class="avatar"', 'class="avatar" id="nav-avatar"');
  }

  // Set starting tab based on role
  currentTab = (user.role === 'admin' || user.role === 'superadmin') ? 'dashboard' : 'mybooking';

  renderNavTabs();
  showPage(currentTab);

  if (currentTab === 'dashboard') renderDashboard();
  if (currentTab === 'mybooking') renderBooking();

  // Start session monitor
  startSessionMonitor();
}
