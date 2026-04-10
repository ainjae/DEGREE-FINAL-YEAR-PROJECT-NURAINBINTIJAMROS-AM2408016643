// Global store for real backend booking data
let myBookingsData = [];

function makeAvatar(name, size = 36) {
  const color   = AV_COLORS[name.charCodeAt(0) % AV_COLORS.length];
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('');
  return `<div class="avatar" style="width:${size}px;height:${size}px;background:${color}18;color:${color};font-size:${Math.round(size * 0.32)}px;border:2px solid ${color}30">${initials}</div>`;
}

function statusBadge(status) {
  const map = {
    pending:  '<span class="status pending">● Pending</span>',
    approved: '<span class="status approved">● Approved</span>',
    rejected: '<span class="status rejected">● Rejected</span>',
    active:   '<span class="status active">● Active</span>',
  };
  return map[status] || '';
}

function catColor(cat) { return CAT_COLORS[cat] || '#64748b'; }

function openModal(html, maxWidth = 500) {
  const box = document.getElementById('modal-box');
  box.style.maxWidth = maxWidth + 'px';
  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal-overlay').style.display = 'flex';
}

function closeModal(e) {
  if (!e || e.target === document.getElementById('modal-overlay')) {
    document.getElementById('modal-overlay').style.display = 'none';
    document.getElementById('modal-content').innerHTML = '';
  }
}

function showPage(pageId) {
  ['dashboard', 'spaces', 'mybooking', 'pos', 'guide', 'users', 'sales'].forEach(id => {
    document.getElementById('page-' + id).style.display = 'none';
  });
  document.getElementById('page-' + pageId).style.display = 'block';
}

function hasApprovedBooking() {
  return myBookingsData.some(b => b.status === 'approved' && b.space_id);
}

function renderNavTabs() {
  const role    = currentUser.role;
  const pending = bookings.filter(b => b.status === 'pending').length;

  const adminTabs = [
    { id: 'dashboard', label: 'Dashboard',  icon: '📊', badge: pending },
    { id: 'spaces',    label: 'Spaces',     icon: '🏢' },
    { id: 'users',     label: 'Users',      icon: '👥' },
    { id: 'guide',     label: 'User Guide', icon: '📖' },
  ];

  const superAdminTabs = [
    { id: 'dashboard', label: 'Dashboard',    icon: '📊', badge: pending },
    { id: 'spaces',    label: 'Spaces',       icon: '🏢' },
    { id: 'users',     label: 'Users',        icon: '👥' },
    { id: 'mybooking', label: 'Bookings',     icon: '📋' },
    { id: 'pos',       label: 'POS System',   icon: '🛒' },
    { id: 'sales',     label: 'Sales Record', icon: '📈' },
    { id: 'guide',     label: 'User Guide',   icon: '📖' },
  ];

  const studentTabs = [
    { id: 'mybooking', label: 'My Booking',   icon: '📋' },
    ...(hasApprovedBooking() ? [{ id: 'pos', label: 'POS System', icon: '🛒' }] : []),
    { id: 'sales',     label: 'Sales Record', icon: '📈' },
    { id: 'guide',     label: 'User Guide',   icon: '📖' },
  ];

  const tabs = role === 'superadmin' ? superAdminTabs
             : role === 'admin'      ? adminTabs
             : studentTabs;

  document.getElementById('nav-tabs').innerHTML = tabs.map(t => `
    <button class="nav-tab ${currentTab === t.id ? 'active' : ''}" onclick="switchTab('${t.id}')">
      ${t.icon} ${t.label}
      ${t.badge ? `<span class="badge">${t.badge}</span>` : ''}
    </button>
  `).join('');
}

function switchTab(tabId) {
  currentTab = tabId;
  renderNavTabs();
  showPage(tabId);
  if (tabId === 'dashboard') renderDashboard();
  if (tabId === 'spaces')    renderSpaces();
  if (tabId === 'mybooking') renderBooking();
  if (tabId === 'pos')       renderPOS();
  if (tabId === 'guide')     renderGuide();
  if (tabId === 'users')     renderUsers();
  if (tabId === 'sales')     renderSales();
}
