let loginRole      = 'admin';
let otpTimerHandle = null;

/* ══════════════════════════════════════════════════════════════
   SECURITY — Login Rate Limiting & Account Lockout
   Max 5 failed attempts → 30-second lockout
══════════════════════════════════════════════════════════════ */
const MAX_ATTEMPTS  = 5;
const LOCKOUT_MS    = 30 * 1000;
let failedAttempts  = 0;
let lockoutUntil    = null;
let lockoutTimer    = null;

function isLockedOut() {
  return lockoutUntil && Date.now() < lockoutUntil;
}

function recordFailedAttempt() {
  failedAttempts++;
  if (failedAttempts >= MAX_ATTEMPTS) {
    lockoutUntil = Date.now() + LOCKOUT_MS;
    startLockoutCountdown();
  }
}

function resetAttempts() {
  failedAttempts = 0;
  lockoutUntil   = null;
  if (lockoutTimer) { clearInterval(lockoutTimer); lockoutTimer = null; }
  const errEl = document.getElementById('login-err');
  if (errEl) errEl.style.display = 'none';
}

function startLockoutCountdown() {
  if (lockoutTimer) clearInterval(lockoutTimer);
  lockoutTimer = setInterval(() => {
    const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000);
    const errEl = document.getElementById('login-err');
    if (!errEl) return;
    if (remaining <= 0) {
      resetAttempts();
      errEl.textContent    = '';
      errEl.style.display  = 'none';
      const btn = document.getElementById('login-btn');
      if (btn) { btn.disabled = false; btn.textContent = 'Continue →'; }
    } else {
      errEl.textContent   = `Too many failed attempts. Please wait ${remaining}s before trying again.`;
      errEl.style.display = 'block';
      const btn = document.getElementById('login-btn');
      if (btn) { btn.disabled = true; btn.textContent = `Locked (${remaining}s)`; }
    }
  }, 500);
}

/* ══════════════════════════════════════════════════════════════
   SECURITY — Session Timeout (15 minutes of inactivity)
══════════════════════════════════════════════════════════════ */
const SESSION_TIMEOUT_MS = 15 * 60 * 1000;
let sessionTimer         = null;
let warningTimer         = null;

function resetSessionTimer() {
  clearTimeout(sessionTimer);
  clearTimeout(warningTimer);
  if (!currentUser) return;

  warningTimer = setTimeout(() => {
    showToast('Your session will expire in 1 minute due to inactivity.', 'warn', 8000);
  }, SESSION_TIMEOUT_MS - 60000);

  sessionTimer = setTimeout(() => {
    showToast('You have been logged out due to inactivity.', 'info', 4000);
    setTimeout(performLogout, 500);
  }, SESSION_TIMEOUT_MS);
}

function startSessionMonitor() {
  ['mousemove', 'keydown', 'click', 'touchstart'].forEach(evt =>
    document.addEventListener(evt, resetSessionTimer, { passive: true })
  );
  resetSessionTimer();
}

function stopSessionMonitor() {
  clearTimeout(sessionTimer);
  clearTimeout(warningTimer);
}

/* ══════════════════════════════════════════════════════════════
   SECURITY — Input Sanitisation (XSS hardening)
══════════════════════════════════════════════════════════════ */
function sanitise(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
}

/* ══════════════════════════════════════════════════════════════
   TOAST NOTIFICATION
══════════════════════════════════════════════════════════════ */
function showToast(message, type = 'success', duration = 3500) {
  const existing = document.getElementById('uptm-toast');
  if (existing) existing.remove();

  const colors = {
    success: { bg: '#dcfce7', border: '#bbf7d0', text: '#166534', icon: '✅' },
    warn:    { bg: '#fef3c7', border: '#fde68a', text: '#92400e', icon: '⚠️' },
    info:    { bg: '#dbeafe', border: '#bfdbfe', text: '#1e40af', icon: 'ℹ️' },
  };
  const c = colors[type] || colors.success;

  const toast = document.createElement('div');
  toast.id = 'uptm-toast';
  toast.style.cssText = `
    position:fixed; bottom:1.5rem; left:50%; transform:translateX(-50%) translateY(80px);
    background:${c.bg}; border:1.5px solid ${c.border}; color:${c.text};
    padding:0.85rem 1.4rem; border-radius:12px; font-family:'Plus Jakarta Sans',sans-serif;
    font-size:0.875rem; font-weight:600; z-index:9999; white-space:nowrap;
    box-shadow:0 8px 32px rgba(0,0,0,0.12);
    transition:transform 0.3s cubic-bezier(0.34,1.56,0.64,1), opacity 0.3s ease;
    opacity:0; display:flex; align-items:center; gap:0.5rem;
  `;
  toast.innerHTML = `<span style="font-size:1rem">${c.icon}</span> ${sanitise(message)}`;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      toast.style.transform = 'translateX(-50%) translateY(0)';
      toast.style.opacity   = '1';
    });
  });

  setTimeout(() => {
    toast.style.transform = 'translateX(-50%) translateY(80px)';
    toast.style.opacity   = '0';
    setTimeout(() => toast.remove(), 350);
  }, duration);
}

/* ══════════════════════════════════════════════════════════════
   ANNOUNCEMENT — Load available spaces on login page
══════════════════════════════════════════════════════════════ */
async function loadLoginAnnouncement() {
  const el = document.getElementById('login-spaces-list');
  if (!el) return;

  try {
    const res  = await fetch('http://localhost/uptm-backend/api/announcements.php');
    const data = await res.json();

    if (!data.success || !data.spaces.length) {
      el.innerHTML = `<div style="text-align:center;padding:0.5rem 0;opacity:0.7;font-size:0.75rem">No spaces listed at the moment.</div>`;
      return;
    }

    const icons = { 'Food & Beverage': '🍽️', 'Retail': '🛍️', 'Services': '🎪', 'Other': '🏪' };

    el.innerHTML = data.spaces.map(s => {
      const isFull    = s.slots_left <= 0;
      const statusTxt = isFull ? 'Full' : `${s.slots_left} slot${s.slots_left !== 1 ? 's' : ''} left`;
      const statusBg  = isFull ? 'rgba(220,38,38,0.2)' : 'rgba(22,163,74,0.2)';
      const statusClr = isFull ? '#fca5a5' : '#86efac';
      const icon      = icons[s.type] || '🏪';
      return `
        <div style="display:flex;align-items:center;gap:0.6rem;padding:0.6rem 0.75rem;background:rgba(255,255,255,0.07);border-radius:10px;margin-bottom:0.45rem;border:1px solid rgba(255,255,255,0.1)">
          <div style="width:30px;height:30px;border-radius:8px;background:rgba(255,255,255,0.12);display:flex;align-items:center;justify-content:center;font-size:0.9rem;flex-shrink:0">${icon}</div>
          <div style="flex:1;min-width:0">
            <div style="font-weight:700;font-size:0.78rem;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${s.name}</div>
            <div style="font-size:0.65rem;color:rgba(255,255,255,0.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📍 ${s.location}</div>
          </div>
          <span style="background:${statusBg};color:${statusClr};border-radius:99px;padding:0.15rem 0.6rem;font-size:0.65rem;font-weight:700;white-space:nowrap;flex-shrink:0">${statusTxt}</span>
        </div>`;
    }).join('');

  } catch (err) {
    el.innerHTML = `<div style="text-align:center;padding:0.5rem 0;opacity:0.6;font-size:0.75rem">Unable to load spaces.</div>`;
  }
}

// Load announcement when page loads
document.addEventListener('DOMContentLoaded', loadLoginAnnouncement);

/* ══════════════════════════════════════════════════════════════
   ROLE SWITCHER
══════════════════════════════════════════════════════════════ */
function switchRole(role) {
  loginRole = role;
  document.getElementById('role-admin').classList.toggle('active',   role === 'admin');
  document.getElementById('role-student').classList.toggle('active', role === 'student');
  document.getElementById('login-email').value       = '';
  document.getElementById('login-email').placeholder = role === 'student'
    ? 'name@student.uptm.edu.my'
    : 'name@uptm.edu.my';
  document.getElementById('login-pass').value        = '';
  document.getElementById('login-err').style.display = 'none';
}

/* ══════════════════════════════════════════════════════════════
   STEP 1 — Credentials (calls backend login.php)
══════════════════════════════════════════════════════════════ */
async function handleLogin() {
  const email  = sanitise(document.getElementById('login-email').value.trim());
  const pass   = document.getElementById('login-pass').value;
  const errEl  = document.getElementById('login-err');

  if (isLockedOut()) return;

  const requiredDomain = loginRole === 'student' ? '@student.uptm.edu.my' : '@uptm.edu.my';
  if (!email.toLowerCase().endsWith(requiredDomain)) {
    errEl.textContent = loginRole === 'student'
      ? 'Student accounts must use an @student.uptm.edu.my email address.'
      : 'Admin accounts must use an @uptm.edu.my email address.';
    errEl.style.display = 'block';
    recordFailedAttempt();
    return;
  }

  try {
    const res  = await fetch('http://localhost/uptm-backend/api/login.php', {
      method:      'POST',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ email, password: pass, role: loginRole })
    });
    const data = await res.json();
    if (data.success) {
      resetAttempts();
      showOtpStep(data.requires_otp);
    } else {
      recordFailedAttempt();
      const remaining = MAX_ATTEMPTS - failedAttempts;
      errEl.textContent = isLockedOut()
        ? 'Too many failed attempts. Please wait 30s before trying again.'
        : `${data.message} ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`;
      errEl.style.display = 'block';
      if (isLockedOut()) {
        const btn = document.getElementById('login-btn');
        if (btn) { btn.disabled = true; btn.textContent = 'Locked (30s)'; }
      }
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server. Make sure XAMPP is running.';
    errEl.style.display = 'block';
  }
}

/* ══════════════════════════════════════════════════════════════
   STEP 2 — Google Authenticator OTP
══════════════════════════════════════════════════════════════ */
function showOtpStep(totpEnabled) {
  document.getElementById('login-step-1').style.display = 'none';
  document.getElementById('login-step-2').style.display = 'block';
  document.getElementById('login-step-3').style.display = 'none';
  clearOtpBoxes();
  document.getElementById('otp-err').style.display = 'none';

  // Update info box based on whether 2FA is set up
  const infoBox = document.getElementById('otp-info-box');
  if (infoBox) {
    if (totpEnabled) {
      infoBox.style.background = '#f0f9ff';
      infoBox.style.border     = '1px solid #bae6fd';
      infoBox.style.color      = '#0369a1';
      infoBox.innerHTML = `
        <div style="font-weight:700;margin-bottom:0.3rem">📱 Open Google Authenticator</div>
        Find the <strong>UPTM SBSMS</strong> entry in your app and enter the 6-digit code shown.
      `;
    } else {
      infoBox.style.background = '#fef3c7';
      infoBox.style.border     = '1px solid #fde68a';
      infoBox.style.color      = '#92400e';
      infoBox.innerHTML = `
        <div style="font-weight:700;margin-bottom:0.3rem">🔐 First Time Login</div>
        You have not set up Google Authenticator yet. Enter <strong>any 6 digits</strong> (e.g. 1 2 3 4 5 6) to continue, then set up 2FA inside the app.
      `;
    }
  }

  // Show/hide the timer and setup link based on 2FA status
  const timer     = document.getElementById('otp-timer');
  const setupLink = document.querySelector('[onclick="showSetupHelp()"]')?.parentElement;
  if (timer)     timer.style.display     = totpEnabled ? 'block' : 'none';
  if (setupLink) setupLink.style.display = totpEnabled ? 'block' : 'none';

  startOtpCountdown();
  setTimeout(() => { const b = document.getElementById('otp0'); if (b) b.focus(); }, 50);
}

function backToStep1() {
  stopOtpCountdown();
  document.getElementById('login-step-1').style.display = 'block';
  document.getElementById('login-step-2').style.display = 'none';
  document.getElementById('login-step-3').style.display = 'none';
  clearOtpBoxes();
  document.getElementById('otp-err').style.display = 'none';
}
function showSetupHelp() {
  document.getElementById('login-step-2').style.display = 'none';
  document.getElementById('login-step-3').style.display = 'block';
}

function backToOtp() {
  document.getElementById('login-step-3').style.display = 'none';
  document.getElementById('login-step-2').style.display = 'block';
}

/* ── OTP box controls ──────────────────────────────────────── */
function otpNext(index, el) {
  el.value = el.value.replace(/\D/g, '').slice(-1);
  el.classList.toggle('filled', !!el.value);
  if (el.value && index < 5) {
    setTimeout(() => { const n = document.getElementById('otp' + (index + 1)); if (n) n.focus(); }, 0);
  }
  const all = [0,1,2,3,4,5].map(i => (document.getElementById('otp' + i) || {}).value || '');
  if (all.every(v => v)) handleVerify();
}

function otpBack(index, e) {
  if (e.key === 'Backspace') {
    const el = document.getElementById('otp' + index);
    if (el && !el.value && index > 0) {
      const prev = document.getElementById('otp' + (index - 1));
      if (prev) { prev.value = ''; prev.classList.remove('filled'); prev.focus(); }
    }
  }
}

function clearOtpBoxes() {
  [0,1,2,3,4,5].forEach(i => {
    const el = document.getElementById('otp' + i);
    if (el) { el.value = ''; el.classList.remove('filled'); }
  });
}

/* ── TOTP countdown ────────────────────────────────────────── */
function startOtpCountdown() {
  stopOtpCountdown();
  function tick() {
    const s  = 30 - (Math.floor(Date.now() / 1000) % 30);
    const el = document.getElementById('otp-countdown');
    if (el) el.textContent = s;
  }
  tick();
  otpTimerHandle = setInterval(tick, 1000);
}

function stopOtpCountdown() {
  if (otpTimerHandle) { clearInterval(otpTimerHandle); otpTimerHandle = null; }
}

/* ── Verify OTP (calls backend verify-otp.php) ─────────────── */
async function handleVerify() {
  const code  = [0,1,2,3,4,5].map(i => (document.getElementById('otp' + i) || {}).value || '').join('');
  const errEl = document.getElementById('otp-err');

  if (code.length < 6) {
    errEl.textContent   = 'Please enter all 6 digits.';
    errEl.style.display = 'block';
    return;
  }

  try {
    const res  = await fetch('http://localhost/uptm-backend/api/verify-otp.php', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body:    JSON.stringify({ token: code })
    });
    const data = await res.json();
    if (data.success) {
      stopOtpCountdown();
      loginSuccess(data.user, data.totp_enabled);
    } else {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
      clearOtpBoxes();
      setTimeout(() => { const b = document.getElementById('otp0'); if (b) b.focus(); }, 50);
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server. Make sure XAMPP is running.';
    errEl.style.display = 'block';
  }
}

/* ══════════════════════════════════════════════════════════════
   LOGIN SUCCESS
══════════════════════════════════════════════════════════════ */
function loginSuccess(user, totpEnabled) {
  const name = (user && user.name) ? user.name : '';
  const role = (user && user.role) ? user.role : loginRole;

  currentUser = { role, name };

  document.getElementById('page-login').style.display = 'none';
  document.getElementById('page-app').style.display   = 'flex';
  document.getElementById('page-app').style.flexDirection = 'column';

  document.getElementById('nav-username').textContent = currentUser.name;
  document.getElementById('nav-role').textContent     = currentUser.role;

  const avEl = document.getElementById('nav-avatar');
  avEl.outerHTML = makeAvatar(currentUser.name, 34).replace('class="avatar"', 'class="avatar" id="nav-avatar"');

  currentTab = (role === 'admin' || role === 'superadmin') ? 'dashboard' : 'mybooking';

  // For students and superadmin viewing student features — load bookings first
  if (role === 'student' || role === 'superadmin') {
    fetch('http://localhost/uptm-backend/api/bookings.php', { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.success) myBookingsData = data.bookings || [];
      })
      .catch(() => {})
      .finally(() => {
        renderNavTabs();
        showPage(currentTab);
        renderBooking();
      });
  } else {
    renderNavTabs();
    showPage(currentTab);
    renderDashboard();
  }
  startSessionMonitor();

  // Show 2FA setup reminder if not yet enabled
  if (!totpEnabled) {
    setTimeout(() => {
      openModal(`
        <div style="text-align:center;padding:0.5rem 0">
          <div style="width:64px;height:64px;border-radius:50%;background:#fef3c7;border:2px solid #fde68a;display:flex;align-items:center;justify-content:center;font-size:2rem;margin:0 auto 1.25rem">⚠️</div>
          <div class="modal-title" style="justify-content:center;margin-bottom:0.5rem">Set Up Google Authenticator</div>
          <p style="font-size:0.875rem;color:var(--muted);line-height:1.7;margin-bottom:1.5rem">
            Your account does not have Two-Factor Authentication enabled yet.<br/><br/>
            For your account security, please set up Google Authenticator now.
          </p>
          <a href="http://localhost/uptm-backend/setup-2fa-user.php"
             target="_blank"
             class="btn btn-primary"
             style="width:100%;justify-content:center;padding:0.75rem;display:flex;text-decoration:none;margin-bottom:0.5rem">
            Set Up 2FA Now
          </a>
          <button class="btn btn-outline" style="width:100%;justify-content:center" onclick="closeModal()">
            Remind Me Later
          </button>
        </div>
      `);
    }, 500);
  }
}

/* ══════════════════════════════════════════════════════════════
   REGISTER
══════════════════════════════════════════════════════════════ */
function showRegister() {
  document.getElementById('login-step-1').style.display = 'none';
  document.getElementById('login-step-4').style.display = 'block';
  document.getElementById('reg-err').style.display      = 'none';
  document.getElementById('reg-success').style.display  = 'none';
  // Clear fields
  ['reg-name','reg-email','reg-matric','reg-pass','reg-pass2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

function showLogin() {
  document.getElementById('login-step-4').style.display = 'none';
  document.getElementById('login-step-1').style.display = 'block';
  document.getElementById('login-err').style.display    = 'none';
}

async function handleRegister() {
  const name   = (document.getElementById('reg-name')   || {}).value?.trim() || '';
  const email  = (document.getElementById('reg-email')  || {}).value?.trim().toLowerCase() || '';
  const matric = (document.getElementById('reg-matric') || {}).value?.trim() || '';
  const pass   = (document.getElementById('reg-pass')   || {}).value || '';
  const pass2  = (document.getElementById('reg-pass2')  || {}).value || '';
  const errEl  = document.getElementById('reg-err');
  const sucEl  = document.getElementById('reg-success');
  const btn    = document.getElementById('reg-btn');

  errEl.style.display = 'none';
  sucEl.style.display = 'none';

  // Frontend validation
  if (!name)  { errEl.textContent = 'Full name is required.';  errEl.style.display = 'block'; return; }
  if (!email) { errEl.textContent = 'Email is required.';      errEl.style.display = 'block'; return; }
  if (!pass)  { errEl.textContent = 'Password is required.';   errEl.style.display = 'block'; return; }

  if (!email.endsWith('@student.uptm.edu.my')) {
    errEl.textContent   = 'Please use your @student.uptm.edu.my email address.';
    errEl.style.display = 'block'; return;
  }

  if (pass !== pass2) {
    errEl.textContent   = 'Passwords do not match.';
    errEl.style.display = 'block'; return;
  }

  if (pass.length < 8 || !/[A-Z]/.test(pass) || !/[0-9]/.test(pass) || !/[^A-Za-z0-9]/.test(pass)) {
    errEl.textContent   = 'Password must be at least 8 characters with an uppercase letter, a number, and a special character.';
    errEl.style.display = 'block'; return;
  }

  btn.disabled    = true;
  btn.textContent = 'Creating account...';

  try {
    const res  = await fetch('http://localhost/uptm-backend/api/register.php', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name, email, password: pass, matric }),
    });
    const data = await res.json();

    if (data.success) {
      sucEl.textContent   = '✅ Account created successfully! You can now sign in.';
      sucEl.style.display = 'block';
      btn.textContent     = 'Account Created!';
      // Auto-redirect to login after 2 seconds
      setTimeout(() => {
        showLogin();
        document.getElementById('login-email').value = email;
        // Switch to student role
        switchRole('student');
      }, 2000);
    } else {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
      btn.disabled        = false;
      btn.textContent     = 'Create Account';
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server. Make sure XAMPP is running.';
    errEl.style.display = 'block';
    btn.disabled        = false;
    btn.textContent     = 'Create Account';
  }
}

/* ══════════════════════════════════════════════════════════════
   LOGOUT
══════════════════════════════════════════════════════════════ */
function logout() {
  const userName = currentUser ? currentUser.name : '';
  performLogout();
  showToast(`You have been signed out successfully. Goodbye, ${sanitise(userName)}!`, 'success', 4000);
}

function performLogout() {
  stopOtpCountdown();
  stopSessionMonitor();

  currentUser        = null;
  cart               = [];
  posSubTab          = 'sell';
  posCategory        = 'All';
  activePosBookingId = null;

  document.getElementById('login-step-1').style.display = 'block';
  document.getElementById('login-step-2').style.display = 'none';
  document.getElementById('login-step-3').style.display = 'none';
  document.getElementById('login-step-4').style.display = 'none';
  document.getElementById('login-err').style.display    = 'none';
  clearOtpBoxes();

  document.getElementById('page-app').style.display   = 'none';
  document.getElementById('page-login').style.display = 'flex';

  loginRole = 'admin';
  switchRole('admin');
}
