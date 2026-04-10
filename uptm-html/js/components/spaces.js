const SAPI = 'http://localhost/uptm-backend/api';

/* ── Render Spaces Page ─────────────────────────────────────── */
async function renderSpaces() {
  document.getElementById('page-spaces').innerHTML = `
    <div class="page-banner">
      <div class="page-banner-inner">
        <div>
          <div class="page-banner-title">🏢 Business Spaces</div>
          <div class="page-banner-sub">Manage all available venues</div>
        </div>
        <button class="btn btn-accent" onclick="openAddSpace()">+ Add Space</button>
      </div>
    </div>
    <div class="main">
      <div id="spaces-content">
        <div style="text-align:center;padding:3rem;color:var(--muted)">Loading spaces...</div>
      </div>
    </div>`;

  setTimeout(loadSpaces, 50);
}

async function loadSpaces() {
  const container = document.getElementById('spaces-content');
  if (!container) return;

  try {
    const res  = await fetch(`${SAPI}/spaces.php`, { credentials: 'include' });
    const data = await res.json();

    if (!data.success) {
      container.innerHTML = `<div class="card empty-state"><div class="empty-icon">⚠️</div>${data.message}</div>`;
      return;
    }

    const spaceList = data.spaces || [];

    if (!spaceList.length) {
      container.innerHTML = `
        <div class="card empty-state">
          <div class="empty-icon">🏢</div>
          <div style="font-weight:700;margin-bottom:0.75rem;color:var(--primary)">No spaces yet</div>
          <button class="btn btn-primary" onclick="openAddSpace()">Add First Space</button>
        </div>`;
      return;
    }

    const cards = spaceList.map(s => {
      const icon = SPACE_ICONS[s.type] || '🏪';
      return `
        <div class="card">
          <div class="space-card-inner">
            <div class="space-icon">${icon}</div>
            <div style="flex:1">
              <div style="font-weight:700;margin-bottom:0.2rem;color:var(--primary)">${s.name}</div>
              <div style="color:var(--muted);font-size:0.78rem;margin-bottom:0.75rem">
                ${s.type} · ${s.location || 'No location'}
              </div>
              <div style="display:flex;gap:0.4rem">
                <button class="btn btn-sm btn-edit"   onclick="openEditSpace(${s.id}, '${s.name.replace(/'/g,"\\'")}', '${s.type}', '${s.location.replace(/'/g,"\\'")}', ${s.capacity || 1})">✏️ Edit</button>
                <button class="btn btn-sm btn-danger" onclick="confirmDeleteSpace(${s.id}, '${s.name.replace(/'/g,"\\'")}')">🗑 Delete</button>
              </div>
            </div>
          </div>
        </div>`;
    }).join('');

    container.innerHTML = `<div class="spaces-grid">${cards}</div>`;

  } catch (err) {
    if (container) container.innerHTML =
      `<div class="card empty-state"><div class="empty-icon">⚠️</div>Cannot connect to server.</div>`;
  }
}

/* ── Space Form HTML ────────────────────────────────────────── */
function spaceFormHTML(s = {}) {
  const types    = ['Food & Beverage', 'Retail', 'Services', 'Other'];
  const typeOpts = types.map(t =>
    `<option value="${t}" ${(s.type || 'Food & Beverage') === t ? 'selected' : ''}>${t}</option>`
  ).join('');
  return `
    <div class="input-group">
      <label class="input-label">Space Name</label>
      <input class="input" id="sp-name" value="${s.name || ''}" placeholder="e.g. Cafeteria Stall 3" />
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem">
      <div class="input-group">
        <label class="input-label">Type</label>
        <select class="select" id="sp-type">${typeOpts}</select>
      </div>
      <div class="input-group">
        <label class="input-label">Max Bookings</label>
        <input class="input" type="number" min="1" max="50" id="sp-capacity"
          value="${s.capacity || 1}" placeholder="e.g. 2" />
        <div style="font-size:0.67rem;color:var(--muted);margin-top:0.2rem">How many students can book this space</div>
      </div>
    </div>
    <div class="input-group">
      <label class="input-label">Location</label>
      <input class="input" id="sp-location" value="${s.location || ''}" placeholder="e.g. Block A, Ground Floor" />
    </div>
    <div id="sp-err" class="alert alert-error" style="display:none"></div>`;
}

/* ── Add Space ──────────────────────────────────────────────── */
function openAddSpace() {
  openModal(`
    <div class="modal-title">➕ Add New Space</div>
    ${spaceFormHTML()}
    <div class="flex-gap">
      <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="saveAddSpace()">Add Space</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>`);
}

async function saveAddSpace() {
  const name     = (document.getElementById('sp-name')     || {}).value?.trim();
  const type     = (document.getElementById('sp-type')     || {}).value;
  const location = (document.getElementById('sp-location') || {}).value?.trim();
  const capacity = parseInt((document.getElementById('sp-capacity') || {}).value) || 1;
  const errEl    = document.getElementById('sp-err');

  if (!name) { errEl.textContent = 'Space name is required.'; errEl.style.display = 'block'; return; }

  try {
    const res  = await fetch(`${SAPI}/spaces.php`, {
      method:      'POST',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ name, type, location, capacity }),
    });
    const data = await res.json();
    if (data.success) {
      closeModal();
      showToast('Space added successfully!', 'success');
      await loadSpaces();
    } else {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server.';
    errEl.style.display = 'block';
  }
}

/* ── Edit Space ─────────────────────────────────────────────── */
function openEditSpace(id, name, type, location, capacity) {
  openModal(`
    <div class="modal-title">✏️ Edit Space</div>
    ${spaceFormHTML({ name, type, location, capacity })}
    <div class="flex-gap">
      <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="saveEditSpace(${id})">Save Changes</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>`);
}

async function saveEditSpace(id) {
  const name     = (document.getElementById('sp-name')     || {}).value?.trim();
  const type     = (document.getElementById('sp-type')     || {}).value;
  const location = (document.getElementById('sp-location') || {}).value?.trim();
  const capacity = parseInt((document.getElementById('sp-capacity') || {}).value) || 1;
  const errEl    = document.getElementById('sp-err');

  if (!name) { errEl.textContent = 'Space name is required.'; errEl.style.display = 'block'; return; }

  try {
    const res  = await fetch(`${SAPI}/spaces.php?id=${id}`, {
      method:      'PUT',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ name, type, location, capacity }),
    });
    const data = await res.json();
    if (data.success) {
      closeModal();
      showToast('Space updated successfully!', 'success');
      await loadSpaces();
    } else {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server.';
    errEl.style.display = 'block';
  }
}

/* ── Delete Space ───────────────────────────────────────────── */
function confirmDeleteSpace(id, name) {
  openModal(`
    <div class="modal-title">🗑 Delete Space</div>
    <div style="font-size:0.9rem;color:var(--muted);margin-bottom:1.5rem">
      Are you sure you want to delete <strong style="color:var(--text)">${name}</strong>?
      This cannot be undone. Students with approved bookings for this space will lose POS access.
    </div>
    <div class="flex-gap">
      <button class="btn btn-danger" style="flex:1;justify-content:center" onclick="deleteSpace(${id})">Yes, Delete</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>`, 420);
}

async function deleteSpace(id) {
  try {
    const res  = await fetch(`${SAPI}/spaces.php?id=${id}`, {
      method:      'DELETE',
      credentials: 'include',
    });
    const data = await res.json();
    if (data.success) {
      closeModal();
      showToast('Space deleted.', 'info');
      await loadSpaces();
    } else {
      showToast(data.message, 'warn');
    }
  } catch (err) {
    showToast('Cannot connect to server.', 'warn');
  }
}
