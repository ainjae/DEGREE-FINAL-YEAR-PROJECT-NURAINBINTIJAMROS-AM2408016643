function renderGuide() {
  const role = currentUser.role;
  document.getElementById('page-guide').innerHTML =
    role === 'superadmin' ? superAdminGuideHTML() :
    role === 'admin'      ? adminGuideHTML()      : studentGuideHTML();
}

/* ── Shared helpers ─────────────────────────────────────────── */
function guideSection(icon, title, content) {
  return `<div class="guide-section">
    <div class="guide-section-title"><span class="guide-section-icon">${icon}</span>${title}</div>
    ${content}
  </div>`;
}
function guideStep(num, title, desc) {
  return `<div class="guide-step">
    <div class="guide-step-num">${num}</div>
    <div class="guide-step-body">
      <div class="guide-step-title">${title}</div>
      <div class="guide-step-desc">${desc}</div>
    </div>
  </div>`;
}
function guideTip(text)  { return `<div class="guide-tip">💡 ${text}</div>`; }
function guideWarn(text) { return `<div class="guide-warn">⚠️ ${text}</div>`; }
function guideBadge(type, label) { return `<span class="status ${type}" style="font-size:0.7rem">● ${label}</span>`; }

/* ══════════════════════════════════════════════════════════════
   SUPER ADMIN GUIDE
══════════════════════════════════════════════════════════════ */
function superAdminGuideHTML() {
  return `
    <div class="page-banner">
      <div class="page-banner-title">📖 Super Admin User Guide</div>
      <div class="page-banner-sub">Full system reference for Super Administrators</div>
    </div>
    <div class="main guide-wrap">
      <div class="guide-overview">
        <div class="guide-overview-title">Welcome, Super Admin 👑</div>
        <div class="guide-overview-sub">You have full access to all system features — admin management, student bookings, POS system, and sales records.</div>
        <div class="guide-toc">
          <a class="guide-toc-item" href="#sa-login">🔐 Logging In</a>
          <a class="guide-toc-item" href="#sa-dashboard">📊 Dashboard</a>
          <a class="guide-toc-item" href="#sa-spaces">🏢 Spaces</a>
          <a class="guide-toc-item" href="#sa-users">👥 Users</a>
          <a class="guide-toc-item" href="#sa-booking">📋 Bookings</a>
          <a class="guide-toc-item" href="#sa-pos">🛒 POS</a>
          <a class="guide-toc-item" href="#sa-sales">📈 Sales</a>
          <a class="guide-toc-item" href="#sa-tips">💡 Tips</a>
        </div>
      </div>

      <div id="sa-login">
        ${guideSection('🔐', 'Logging In', `
          ${guideStep(1, 'Select Admin tab', 'On the login page, click the <strong>🔑 Admin</strong> tab.')}
          ${guideStep(2, 'Enter credentials', 'Use your <strong>@uptm.edu.my</strong> email and password.')}
          ${guideStep(3, 'Enter OTP', 'Open Google Authenticator and enter your 6-digit code.')}
          ${guideStep(4, 'Full access granted', 'You will land on the Dashboard with all tabs visible.')}
          ${guideTip('Super Admin logs in via the Admin tab — there is no separate Super Admin tab on the login page.')}
        `)}
      </div>

      <div id="sa-dashboard">
        ${guideSection('📊', 'Dashboard', `
          <p class="guide-para">View and manage all student booking requests across the system.</p>
          <div class="guide-subsection">Summary Cards</div>
          <div class="guide-cards-row">
            <div class="guide-card-info"><div class="guide-card-label">⏳ Pending</div><div class="guide-card-desc">Bookings waiting for review.</div></div>
            <div class="guide-card-info"><div class="guide-card-label">✅ Approved</div><div class="guide-card-desc">Approved bookings — students can use POS.</div></div>
            <div class="guide-card-info"><div class="guide-card-label">🏢 Total Spaces</div><div class="guide-card-desc">Active spaces in the system.</div></div>
          </div>
          ${guideStep(1, 'Approve a booking', 'Find a ' + guideBadge('pending','Pending') + ' booking and click <strong>✓ Approve</strong>.')}
          ${guideStep(2, 'Reject a booking', 'Click <strong>✗ Reject</strong> to decline a request.')}
          ${guideTip('Approving a booking gives the student access to the POS System tab.')}
          ${guideWarn('If a space is at full capacity, you cannot approve further bookings for that space on that date.')}
        `)}
      </div>

      <div id="sa-spaces">
        ${guideSection('🏢', 'Spaces Management', `
          ${guideStep(1, 'Add a space', 'Click <strong>+ Add Space</strong>. Fill in name, type, max bookings (capacity), and location.')}
          ${guideStep(2, 'Edit a space', 'Click <strong>✏️ Edit</strong> on any space card to update its details.')}
          ${guideStep(3, 'Delete a space', 'Click <strong>🗑 Delete</strong>. Students with approved bookings for this space will lose POS access.')}
          ${guideTip('Set Max Bookings to control how many students can be approved for the same space on the same date.')}
          ${guideWarn('Deleting a space immediately revokes POS access for any student whose approved booking was for that space.')}
        `)}
      </div>

      <div id="sa-users">
        ${guideSection('👥', 'User Management', `
          ${guideStep(1, 'Add a user', 'Click <strong>+ Add User</strong>. Select role (Super Admin, Admin or Student), fill in details and set a password.')}
          ${guideStep(2, 'Reset password', 'Click <strong>Reset Password</strong> on any user row.')}
          ${guideStep(3, 'Deactivate/Activate', 'Click <strong>Deactivate</strong> to block a user or <strong>Activate</strong> to restore access.')}
          ${guideStep(4, 'Set up 2FA for new users', 'After creating an account, the user must visit <strong>/uptm-backend/setup-2fa-user.php</strong> to set up Google Authenticator.')}
          ${guideWarn('You cannot deactivate your own account.')}
        `)}
      </div>

      <div id="sa-booking">
        ${guideSection('📋', 'Bookings', `
          <p class="guide-para">As Super Admin, you can also submit your own booking requests like a student.</p>
          ${guideStep(1, 'View available spaces', 'The top of the Bookings page shows all spaces with live availability and slot counts.')}
          ${guideStep(2, 'Submit a booking', 'Click <strong>+ New Booking</strong>, select a space, date, time slot, and business purpose.')}
          ${guideStep(3, 'Track status', 'Your booking will appear with ' + guideBadge('pending','Pending') + ' status until reviewed.')}
          ${guideTip('Spaces showing 🔴 Full cannot be selected. Choose a different date or space.')}
        `)}
      </div>

      <div id="sa-pos">
        ${guideSection('🛒', 'POS System', `
          <p class="guide-para">The POS System tab is always visible for Super Admin.</p>
          ${guideStep(1, 'Add products', 'Go to <strong>Manage Products</strong> → <strong>+ Add Product</strong>. Set name, price and category.')}
          ${guideStep(2, 'Upload DuitNow QR', 'In Manage Products, upload your DuitNow QR image for cashless payments.')}
          ${guideStep(3, 'Process a cash sale', 'Select <strong>💵 Cash</strong>, add items, enter cash received, click <strong>Checkout</strong>.')}
          ${guideStep(4, 'Process a DuitNow sale', 'Select <strong>📱 DuitNow QR</strong>, click <strong>Show QR Code</strong>, customer scans, click <strong>Payment Received — Checkout</strong>.')}
          ${guideTip('SST (6%) is calculated automatically. Products are saved to the database and persist after refresh.')}
        `)}
      </div>

      <div id="sa-sales">
        ${guideSection('📈', 'Sales Record', `
          <p class="guide-para">View your complete transaction history with summary statistics.</p>
          ${guideStep(1, 'View records', 'Click <strong>📈 Sales Record</strong> to see all your transactions.')}
          ${guideStep(2, 'Print a receipt', 'Click <strong>🖨️ Print</strong> on any transaction to print a single receipt.')}
          ${guideStep(3, 'Print all sales', 'Click <strong>🖨️ Print All</strong> at the top to print a full sales report.')}
          ${guideTip('The summary cards show total transactions, total revenue, and total items sold.')}
        `)}
      </div>

      <div id="sa-tips">
        ${guideSection('💡', 'Tips & Best Practices', `
          <div class="guide-tip-list">
            <div class="guide-tip">💡 Review pending bookings regularly — students can only access POS after approval.</div>
            <div class="guide-tip">💡 Set appropriate capacity for each space to prevent overbooking.</div>
            <div class="guide-tip">💡 New users should set up Google Authenticator immediately after first login.</div>
            <div class="guide-tip">💡 Delete test/debug files from the server before going live.</div>
            <div class="guide-warn">⚠️ Never share your login credentials or Google Authenticator device.</div>
            <div class="guide-warn">⚠️ Log out when done to protect the system from unauthorised access.</div>
          </div>
        `)}
      </div>
    </div>`;
}

/* ══════════════════════════════════════════════════════════════
   ADMIN GUIDE
══════════════════════════════════════════════════════════════ */
function adminGuideHTML() {
  return `
    <div class="page-banner">
      <div class="page-banner-title">📖 Admin User Guide</div>
      <div class="page-banner-sub">Complete reference manual for system administrators</div>
    </div>
    <div class="main guide-wrap">
      <div class="guide-overview">
        <div class="guide-overview-title">Welcome, Admin</div>
        <div class="guide-overview-sub">This guide covers managing business spaces, reviewing student bookings, and managing user accounts in UPTM SBSMS.</div>
        <div class="guide-toc">
          <a class="guide-toc-item" href="#g-dashboard">📊 Dashboard</a>
          <a class="guide-toc-item" href="#g-spaces">🏢 Spaces</a>
          <a class="guide-toc-item" href="#g-bookings">✅ Bookings</a>
          <a class="guide-toc-item" href="#g-users">👥 Users</a>
          <a class="guide-toc-item" href="#g-tips">💡 Tips</a>
        </div>
      </div>

      <div id="g-dashboard">
        ${guideSection('📊', 'Booking Dashboard', `
          <p class="guide-para">The Dashboard is your main workspace showing all student booking requests.</p>
          <div class="guide-subsection">Summary Cards</div>
          <div class="guide-cards-row">
            <div class="guide-card-info"><div class="guide-card-label">⏳ Pending</div><div class="guide-card-desc">Bookings waiting for your decision.</div></div>
            <div class="guide-card-info"><div class="guide-card-label">✅ Approved</div><div class="guide-card-desc">Students with POS access.</div></div>
            <div class="guide-card-info"><div class="guide-card-label">🏢 Total Spaces</div><div class="guide-card-desc">Active spaces in the system.</div></div>
          </div>
          <div class="guide-subsection">Booking Table</div>
          <table class="guide-table">
            <thead><tr><th>Column</th><th>Description</th></tr></thead>
            <tbody>
              <tr><td><strong>Student</strong></td><td>Name and matric number.</td></tr>
              <tr><td><strong>Space</strong></td><td>Requested venue, type and location.</td></tr>
              <tr><td><strong>Date & Time</strong></td><td>Requested operating date and time slot.</td></tr>
              <tr><td><strong>Purpose</strong></td><td>Student's business description.</td></tr>
              <tr><td><strong>Status</strong></td><td>${guideBadge('pending','Pending')} ${guideBadge('approved','Approved')} ${guideBadge('rejected','Rejected')}</td></tr>
            </tbody>
          </table>
        `)}
      </div>

      <div id="g-spaces">
        ${guideSection('🏢', 'Managing Spaces', `
          ${guideStep(1, 'Add a space', 'Click <strong>+ Add Space</strong>. Fill in the name, type, <strong>Max Bookings</strong> (how many students can book this space per date), and location.')}
          ${guideStep(2, 'Edit a space', 'Click <strong>✏️ Edit</strong> on any space card to update details including capacity.')}
          ${guideStep(3, 'Delete a space', 'Click <strong>🗑 Delete</strong>. Students with approved bookings for this space will lose POS access immediately.')}
          ${guideTip('Max Bookings controls how many students can be approved for the same space on the same date — this prevents overbooking.')}
          ${guideWarn('Deleting a space revokes POS access for affected students. Their booking will be hidden from their view.')}
        `)}
      </div>

      <div id="g-bookings">
        ${guideSection('✅', 'Managing Bookings', `
          <div class="guide-subsection">Approve a Booking</div>
          ${guideStep(1, 'Find a pending booking', 'Look for ' + guideBadge('pending','Pending') + ' status in the dashboard table.')}
          ${guideStep(2, 'Review the details', 'Check the student, space, date and purpose.')}
          ${guideStep(3, 'Click Approve', 'The status changes to ' + guideBadge('approved','Approved') + ' and the student gains POS access.')}
          <div class="guide-subsection" style="margin-top:1.25rem">Reject a Booking</div>
          ${guideStep(1, 'Click Reject', 'Status changes to ' + guideBadge('rejected','Rejected') + '. Student can submit a new request.')}
          ${guideWarn('If a space is fully booked on that date, you cannot approve more bookings for it. The system will block the approval.')}
        `)}
      </div>

      <div id="g-users">
        ${guideSection('👥', 'User Management', `
          ${guideStep(1, 'Add a user', 'Click <strong>+ Add User</strong>, select role (Admin or Student), fill in name, email, optional matric number, and password.')}
          ${guideStep(2, 'Password requirements', 'Min 8 characters · 1 uppercase letter · 1 number · 1 special character.')}
          ${guideStep(3, 'Reset password', 'Click <strong>Reset Password</strong> on any user row to set a new password.')}
          ${guideStep(4, 'Deactivate a user', 'Click <strong>Deactivate</strong> to block login. Click <strong>Activate</strong> to restore.')}
          ${guideStep(5, 'New user 2FA setup', 'After first login, new users visit <strong>/uptm-backend/setup-2fa-user.php</strong> to activate Google Authenticator.')}
          ${guideWarn('You cannot deactivate your own account.')}
        `)}
      </div>

      <div id="g-tips">
        ${guideSection('💡', 'Tips & Best Practices', `
          <div class="guide-tip-list">
            <div class="guide-tip">💡 Review pending bookings regularly — students cannot use POS until approved.</div>
            <div class="guide-tip">💡 Set Max Bookings carefully — it controls how many students can share a space per date.</div>
            <div class="guide-tip">💡 Keep space names and locations clear so students can find them easily.</div>
            <div class="guide-warn">⚠️ Never share your credentials or Google Authenticator with anyone.</div>
            <div class="guide-warn">⚠️ Log out when done to protect the system.</div>
          </div>
        `)}
      </div>
    </div>`;
}

/* ══════════════════════════════════════════════════════════════
   STUDENT GUIDE
══════════════════════════════════════════════════════════════ */
function studentGuideHTML() {
  return `
    <div class="page-banner">
      <div class="page-banner-title">📖 Student User Guide</div>
      <div class="page-banner-sub">Everything you need to know about booking spaces, POS and sales</div>
    </div>
    <div class="main guide-wrap">
      <div class="guide-overview">
        <div class="guide-overview-title">Welcome, Student</div>
        <div class="guide-overview-sub">Use this guide to book a business space, manage your products, process sales, and view your transaction history.</div>
        <div class="guide-toc">
          <a class="guide-toc-item" href="#s-register">📝 Register</a>
          <a class="guide-toc-item" href="#s-booking">📋 Booking</a>
          <a class="guide-toc-item" href="#s-status">🔄 Status</a>
          <a class="guide-toc-item" href="#s-pos">🛒 POS</a>
          <a class="guide-toc-item" href="#s-duitnow">📱 DuitNow</a>
          <a class="guide-toc-item" href="#s-products">📦 Products</a>
          <a class="guide-toc-item" href="#s-sales">📈 Sales</a>
          <a class="guide-toc-item" href="#s-tips">💡 Tips</a>
        </div>
      </div>

      <div id="s-register">
        ${guideSection('📝', 'Creating an Account', `
          ${guideStep(1, 'Click Create an account', 'On the login page, click <strong>"New student? Create an account"</strong> link below the Continue button.')}
          ${guideStep(2, 'Fill in your details', 'Enter your full name, <strong>@student.uptm.edu.my</strong> email, optional matric number, and a strong password.')}
          ${guideStep(3, 'Password rules', 'Min 8 characters · 1 uppercase · 1 number · 1 special character (e.g. Mypass@123).')}
          ${guideStep(4, 'Account created', 'You will be redirected to the login page with your email pre-filled.')}
          ${guideStep(5, 'First login OTP', 'On your first login, enter any 6 digits for the OTP. A prompt will appear to set up Google Authenticator.')}
          ${guideTip('Set up Google Authenticator as soon as possible — your account is less secure without it.')}
        `)}
      </div>

      <div id="s-booking">
        ${guideSection('📋', 'Booking a Space', `
          <p class="guide-para">The top of the My Bookings page shows all available spaces with live availability.</p>
          ${guideStep(1, 'Check availability', 'Green = slots available · Yellow = 1 slot left · Red = Full. You cannot book a full space.')}
          ${guideStep(2, 'Click + New Booking', 'Press the gold button at the top right.')}
          ${guideStep(3, 'Select a space', 'The dropdown shows available spaces. Full spaces are greyed out and cannot be selected.')}
          ${guideStep(4, 'Choose date and time slot', 'Pick your operating date and time (Full Day, Morning, Afternoon, or Evening).')}
          ${guideStep(5, 'Describe your business', 'Enter what you plan to sell (e.g. Nasi Lemak Stall).')}
          ${guideStep(6, 'Submit', 'Click <strong>Submit Request</strong>. A confirmation popup will appear.')}
          ${guideWarn('You cannot book the same space on the same date twice. The system will reject duplicate submissions.')}
        `)}
      </div>

      <div id="s-status">
        ${guideSection('🔄', 'Tracking Booking Status', `
          <table class="guide-table">
            <thead><tr><th>Status</th><th>Meaning</th><th>What to do</th></tr></thead>
            <tbody>
              <tr><td>${guideBadge('pending','Pending')}</td><td>Waiting for admin review.</td><td>Check back later.</td></tr>
              <tr><td>${guideBadge('approved','Approved')}</td><td>Approved — POS unlocked.</td><td>Go to 🛒 POS System to start selling.</td></tr>
              <tr><td>${guideBadge('rejected','Rejected')}</td><td>Request declined.</td><td>Submit a new booking with a different space or date.</td></tr>
            </tbody>
          </table>
          ${guideTip('The POS System tab only appears after at least one booking is approved.')}
        `)}
      </div>

      <div id="s-pos">
        ${guideSection('🛒', 'Using the POS System', `
          <div class="guide-subsection">Payment Methods</div>
          <p class="guide-para">The POS supports two payment methods — select one before checking out.</p>
          <div class="guide-cards-row">
            <div class="guide-card-info"><div class="guide-card-label">💵 Cash</div><div class="guide-card-desc">Enter cash received — system calculates change automatically.</div></div>
            <div class="guide-card-info"><div class="guide-card-label">📱 DuitNow QR</div><div class="guide-card-desc">Show QR to customer → customer scans → confirm payment received.</div></div>
          </div>
          <div class="guide-subsection" style="margin-top:1rem">Processing a Sale</div>
          ${guideStep(1, 'Add items', 'Click any product card to add to cart. Click again to increase quantity.')}
          ${guideStep(2, 'Adjust quantities', 'Use − and + buttons in the cart to change quantities.')}
          ${guideStep(3, 'Apply discount', 'Enter a discount amount in the Discount field (optional).')}
          ${guideStep(4, 'Select payment method', 'Click <strong>💵 Cash</strong> or <strong>📱 DuitNow QR</strong>.')}
          ${guideStep(5, 'Checkout', 'Click <strong>Checkout</strong> to generate a receipt with a reference number.')}
          ${guideStep(6, 'New transaction', 'Click <strong>New Transaction</strong> to clear the cart for the next customer.')}
          ${guideTip('SST (6%) is calculated automatically. You do not need to add it manually.')}
        `)}
      </div>

      <div id="s-duitnow">
        ${guideSection('📱', 'DuitNow QR Payment Setup', `
          ${guideStep(1, 'Go to Manage Products', 'Click <strong>Manage Products</strong> in the POS top bar.')}
          ${guideStep(2, 'Upload your QR', 'Click <strong>⬆️ Upload DuitNow QR</strong> and select your QR image (JPG/PNG, max 5MB).')}
          ${guideStep(3, 'QR appears', 'A preview of your QR code will appear at the top of Manage Products.')}
          ${guideStep(4, 'Use during sale', 'In the Sell tab, select <strong>📱 DuitNow QR</strong> as payment method, then click <strong>Show QR Code to Customer</strong>.')}
          ${guideStep(5, 'Confirm payment', 'After customer scans, click <strong>✅ Payment Received — Checkout</strong>.')}
          ${guideTip('You can replace or remove your QR code at any time from the Manage Products page.')}
          ${guideWarn('Make sure your DuitNow QR is valid and linked to your correct bank account before using it.')}
        `)}
      </div>

      <div id="s-products">
        ${guideSection('📦', 'Managing Products', `
          ${guideStep(1, 'Add a product', 'In Manage Products, click <strong>+ Add Product</strong>. Enter name, price (before SST), and category.')}
          ${guideStep(2, 'Categories', 'Food · Drinks · Snacks · Others — colour coded in the POS sell screen.')}
          ${guideStep(3, 'Edit a product', 'Click <strong>Edit</strong> on any product card to update it.')}
          ${guideStep(4, 'Delete a product', 'Click <strong>Delete</strong> and confirm. Removes from cart if already added.')}
          ${guideTip('Products are saved to the database — they will still be there after you close and reopen the browser.')}
        `)}
      </div>

      <div id="s-sales">
        ${guideSection('📈', 'Sales Record', `
          <p class="guide-para">View your complete transaction history in the <strong>📈 Sales Record</strong> tab.</p>
          ${guideStep(1, 'View summary', 'The top shows total transactions, total revenue, and total items sold.')}
          ${guideStep(2, 'View transaction details', 'Each card shows items, quantities, subtotal, SST, discount, total, payment method, and change given.')}
          ${guideStep(3, 'Print a receipt', 'Click <strong>🖨️ Print</strong> on any transaction to print a single receipt.')}
          ${guideStep(4, 'Print full report', 'Click <strong>🖨️ Print All</strong> at the top to print a full sales report.')}
          ${guideTip('The receipt shows the payment method (Cash or DuitNow QR) for clear record keeping.')}
        `)}
      </div>

      <div id="s-tips">
        ${guideSection('💡', 'Tips & Reminders', `
          <div class="guide-tip-list">
            <div class="guide-tip">💡 Set up your product list before your operating date so you are ready to sell immediately.</div>
            <div class="guide-tip">💡 Upload your DuitNow QR in Manage Products before using cashless payment.</div>
            <div class="guide-tip">💡 You can submit multiple bookings for different spaces or dates.</div>
            <div class="guide-tip">💡 The receipt shows your reference number — keep it for your records.</div>
            <div class="guide-tip">💡 Check the available spaces panel before booking — red means fully booked.</div>
            <div class="guide-warn">⚠️ Prices entered in the system are before SST. The 6% SST is added automatically at checkout.</div>
            <div class="guide-warn">⚠️ Log out when you finish your session to keep your account secure.</div>
          </div>
        `)}
      </div>
    </div>`;
}
