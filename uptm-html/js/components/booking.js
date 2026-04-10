const BAPI = 'http://localhost/uptm-backend/api';

/* ── Render Booking Page ────────────────────────────────────── */
async function renderBooking() {
  document.getElementById('page-mybooking').innerHTML = `
    <div class="page-banner">
      <div class="page-banner-inner">
        <div>
          <div class="page-banner-title">📋 My Bookings</div>
          <div class="page-banner-sub">Track and manage your business space requests</div>
        </div>
        <button class="btn btn-accent" onclick="openNewBookingModal()">+ New Booking</button>
      </div>
    </div>
    <div class="main">
      <div id="spaces-availability" style="margin-bottom:1.5rem">
        <div style="text-align:center;padding:2rem;color:var(--muted)">Loading available spaces...</div>
      </div>
      <div id="booking-content">
        <div style="text-align:center;padding:2rem;color:var(--muted)">Loading bookings...</div>
      </div>
    </div>`;

  setTimeout(() => {
    loadAvailableSpaces();
    loadBookings();
  }, 50);
}

async function loadAvailableSpaces() {
  const container = document.getElementById('spaces-availability');
  if (!container) return;

  try {
    const res  = await fetch(`${BAPI}/available-spaces.php`, { credentials: 'include' });
    const data = await res.json();

    if (!data.success || !data.spaces.length) {
      container.innerHTML = '';
      return;
    }

    const spaceCards = data.spaces.map(s => {
      const slotsLeft  = parseInt(s.slots_left ?? s.capacity ?? 1);
      const capacity   = parseInt(s.capacity ?? 1);
      const approved   = parseInt(s.approved_count ?? 0);
      const isFull     = slotsLeft <= 0;
      const fillPct    = Math.min(100, Math.round((approved / capacity) * 100));

      // Colour based on availability
      const barColor  = isFull ? '#dc2626' : slotsLeft === 1 ? '#d97706' : '#16a34a';
      const badgeBg   = isFull ? '#fee2e2' : slotsLeft === 1 ? '#fef3c7' : '#dcfce7';
      const badgeText = isFull ? '#991b1b' : slotsLeft === 1 ? '#92400e' : '#166534';
      const badgeBorder = isFull ? '#fecaca' : slotsLeft === 1 ? '#fde68a' : '#bbf7d0';
      const statusText  = isFull ? '🔴 Full' : slotsLeft === 1 ? '🟡 1 slot left' : `🟢 ${slotsLeft} slots left`;

      const icon = { 'Food & Beverage': '🍽️', 'Retail': '🛍️', 'Services': '🎪', 'Other': '🏪' }[s.type] || '🏪';

      return `
        <div class="card" style="padding:1rem 1.25rem">
          <div style="display:flex;align-items:flex-start;gap:0.75rem">
            <div style="width:38px;height:38px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe;display:flex;align-items:center;justify-content:center;font-size:1.1rem;flex-shrink:0">${icon}</div>
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.2rem">
                <div style="font-weight:700;font-size:0.9rem;color:var(--primary)">${s.name}</div>
                <span style="background:${badgeBg};color:${badgeText};border:1px solid ${badgeBorder};border-radius:99px;padding:0.2rem 0.7rem;font-size:0.7rem;font-weight:700;white-space:nowrap">${statusText}</span>
              </div>
              <div style="color:var(--muted);font-size:0.75rem;margin-bottom:0.6rem">${s.type} · 📍 ${s.location}</div>
              <div style="display:flex;align-items:center;gap:0.6rem">
                <div style="flex:1;height:5px;background:#e2e8f2;border-radius:99px;overflow:hidden">
                  <div style="height:100%;width:${fillPct}%;background:${barColor};border-radius:99px;transition:width 0.4s ease"></div>
                </div>
                <div style="font-size:0.68rem;color:var(--muted);white-space:nowrap">${approved}/${capacity} booked</div>
              </div>
            </div>
          </div>
        </div>`;
    }).join('');

    container.innerHTML = `
      <div style="margin-bottom:0.75rem">
        <div style="font-family:'Playfair Display',serif;font-weight:700;font-size:1.05rem;color:var(--primary);margin-bottom:0.2rem">🏢 Available Spaces</div>
        <div style="font-size:0.78rem;color:var(--muted)">Current availability — updated in real time</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:0.75rem">
        ${spaceCards}
      </div>`;

  } catch (err) {
    const container2 = document.getElementById('spaces-availability');
    if (container2) container2.innerHTML = '';
  }
}

async function loadBookings() {
  const container = document.getElementById('booking-content');
  if (!container) return;

  try {
    const res  = await fetch(`${BAPI}/bookings.php`, { credentials: 'include' });
    const data = await res.json();

    if (!data.success) {
      container.innerHTML = `<div class="card empty-state"><div class="empty-icon">⚠️</div>${data.message}</div>`;
      return;
    }

    // Store bookings in global for POS tab visibility check
    myBookingsData = data.bookings || [];

    // Re-render nav to update POS tab visibility
    renderNavTabs();

    const list = [...myBookingsData].reverse();

    if (!list.length) {
      container.innerHTML = `
        <div class="card empty-state">
          <div class="empty-icon">📭</div>
          <div style="font-weight:700;margin-bottom:0.5rem;color:var(--primary)">No bookings yet</div>
          <div style="color:var(--muted);font-size:0.875rem">Submit a new booking request to get started</div>
        </div>`;
      return;
    }

    container.innerHTML = `<div style="display:flex;flex-direction:column;gap:1rem">
      ${list.map(b => {
        const spaceExists = !!b.space_name;
        const pill = b.status === 'approved' && spaceExists
          ? `<div class="approved-pill"><strong>✅ Approved</strong><span>POS Unlocked</span></div>`
          : '';
        return `
          <div class="card">
            <div class="booking-card">
              <div style="flex:1">
                <div style="display:flex;gap:0.75rem;align-items:center;margin-bottom:0.5rem">
                  <span style="font-weight:700;color:var(--primary)">${b.space_name || '(Space removed)'}</span>
                  ${statusBadge(b.status)}
                </div>
                <div style="color:var(--muted);font-size:0.8rem;display:flex;gap:1.5rem;flex-wrap:wrap">
                  <span>📅 ${b.date}</span>
                  <span>⏰ ${b.time_slot}</span>
                  <span>🎯 ${b.purpose}</span>
                </div>
              </div>
              ${pill}
            </div>
          </div>`;
      }).join('')}
    </div>`;

  } catch (err) {
    if (container) container.innerHTML =
      `<div class="card empty-state"><div class="empty-icon">⚠️</div>Cannot connect to server.</div>`;
  }
}

/* ── New Booking Modal ──────────────────────────────────────── */
async function openNewBookingModal() {
  // Fetch spaces with availability info
  let spaceOptions = '';
  try {
    const res  = await fetch(`${BAPI}/available-spaces.php`, { credentials: 'include' });
    const data = await res.json();
    if (data.success && data.spaces.length) {
      spaceOptions = data.spaces.map(s => {
        const isFull    = s.slots_left <= 0;
        const label     = isFull
          ? `${s.name} — FULL`
          : `${s.name} (${s.slots_left} slot${s.slots_left !== 1 ? 's' : ''} left)`;
        return `<option value="${s.id}" ${isFull ? 'disabled' : ''}>${label}</option>`;
      }).join('');
      // If all spaces are full
      if (data.spaces.every(s => s.slots_left <= 0)) {
        alert('All spaces are currently fully booked. Please try again later.'); return;
      }
    } else {
      alert('No spaces available. Contact admin.'); return;
    }
  } catch (err) {
    alert('Cannot connect to server.'); return;
  }

  openModal(`
    <div class="modal-title">📝 New Booking Request</div>
    <div class="input-group">
      <label class="input-label">Select Space</label>
      <select class="select" id="bk-space">${spaceOptions}</select>
    </div>
    <div class="input-group">
      <label class="input-label">Date</label>
      <input type="date" class="input" id="bk-date" min="${new Date().toISOString().split('T')[0]}" />
    </div>
    <div class="input-group">
      <label class="input-label">Time Slot</label>
      <select class="select" id="bk-time">
        <option value="8:00 AM - 5:00 PM">8:00 AM – 5:00 PM (Full Day)</option>
        <option value="8:00 AM - 12:00 PM">8:00 AM – 12:00 PM (Morning)</option>
        <option value="12:00 PM - 5:00 PM">12:00 PM – 5:00 PM (Afternoon)</option>
        <option value="5:00 PM - 9:00 PM">5:00 PM – 9:00 PM (Evening)</option>
      </select>
    </div>
    <div class="input-group">
      <label class="input-label">Business Purpose</label>
      <input class="input" id="bk-purpose" placeholder="e.g. Nasi Lemak Stall" />
    </div>
    <div id="bk-err" class="alert alert-error" style="display:none"></div>
    <div class="flex-gap">
      <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="submitBooking()">Submit Request</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>`);
}

async function submitBooking() {
  const spaceId  = parseInt((document.getElementById('bk-space') || {}).value);
  const date     = (document.getElementById('bk-date')    || {}).value || '';
  const timeSlot = (document.getElementById('bk-time')    || {}).value || '8:00 AM - 5:00 PM';
  const purpose  = ((document.getElementById('bk-purpose') || {}).value || '').trim();
  const errEl    = document.getElementById('bk-err');

  if (!date || !purpose) {
    errEl.textContent   = 'Please fill in all fields.';
    errEl.style.display = 'block';
    return;
  }

  try {
    const res  = await fetch(`${BAPI}/bookings.php`, {
      method:      'POST',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ space_id: spaceId, date, time_slot: timeSlot, purpose }),
    });
    const data = await res.json();

    if (!data.success) {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
      return;
    }

    closeModal();
    await loadBookings();

    // Confirmation popup
    openModal(`
      <div style="text-align:center;padding:0.5rem 0">
        <div style="width:64px;height:64px;border-radius:50%;background:#dcfce7;border:2px solid #bbf7d0;display:flex;align-items:center;justify-content:center;font-size:2rem;margin:0 auto 1.25rem">✅</div>
        <div class="modal-title" style="justify-content:center;margin-bottom:0.5rem">Booking Submitted!</div>
        <p style="font-size:0.875rem;color:var(--muted);line-height:1.7;margin-bottom:1.5rem">
          Your booking request has been sent to the admin for review.<br/><br/>
          Please <strong style="color:var(--text)">check back later</strong> on the
          <strong style="color:var(--text)">My Booking</strong> page to see the update.
        </p>
        <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;padding:0.875rem 1rem;font-size:0.8rem;color:#0369a1;text-align:left;margin-bottom:1.5rem">
          <strong>What happens next?</strong><br/>
          Once approved, the <strong>POS System</strong> tab will appear automatically.
        </div>
        <button class="btn btn-primary" style="width:100%;justify-content:center;padding:0.7rem" onclick="closeModal()">Got it</button>
      </div>`);

  } catch (err) {
    errEl.textContent   = 'Cannot connect to server.';
    errEl.style.display = 'block';
  }
}
