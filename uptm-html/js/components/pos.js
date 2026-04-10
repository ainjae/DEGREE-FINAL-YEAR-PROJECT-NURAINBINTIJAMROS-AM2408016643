const PAPI = 'http://localhost/uptm-backend/api';
let paymentMethod = 'cash'; // 'cash' or 'duitnow'

/* ── Payment Method Selection ───────────────────────────────── */
function selectPayment(method) {
  paymentMethod = method;
  const cashBtn     = document.getElementById('pay-cash-btn');
  const duitnowBtn  = document.getElementById('pay-duitnow-btn');
  const cashFields  = document.getElementById('pay-cash-fields');
  const duitFields  = document.getElementById('pay-duitnow-fields');

  if (method === 'cash') {
    if (cashBtn)    { cashBtn.style.background = 'var(--primary)'; cashBtn.style.color = '#fff'; cashBtn.style.borderColor = 'var(--primary)'; }
    if (duitnowBtn) { duitnowBtn.style.background = 'var(--surface)'; duitnowBtn.style.color = 'var(--text)'; duitnowBtn.style.borderColor = 'var(--border)'; }
    if (cashFields) cashFields.style.display = 'block';
    if (duitFields) duitFields.style.display = 'none';
  } else {
    if (duitnowBtn) { duitnowBtn.style.background = '#0d9488'; duitnowBtn.style.color = '#fff'; duitnowBtn.style.borderColor = '#0d9488'; }
    if (cashBtn)    { cashBtn.style.background = 'var(--surface)'; cashBtn.style.color = 'var(--text)'; cashBtn.style.borderColor = 'var(--border)'; }
    if (cashFields) cashFields.style.display = 'none';
    if (duitFields) duitFields.style.display = 'block';
  }
}

/* ── Show DuitNow QR Modal ───────────────────────────────────── */
async function showDuitNowQR() {
  try {
    const res  = await fetch(`${PAPI}/duitnow.php`, { credentials: 'include' });
    const data = await res.json();

    if (!data.has_qr || !data.qr_url) {
      openModal(`
        <div style="text-align:center;padding:0.5rem 0">
          <div style="font-size:2.5rem;margin-bottom:1rem">📱</div>
          <div class="modal-title" style="justify-content:center;margin-bottom:0.5rem">No DuitNow QR Found</div>
          <p style="font-size:0.875rem;color:var(--muted);margin-bottom:1.25rem">
            You haven't uploaded your DuitNow QR code yet.<br/>Go to <strong>Manage Products</strong> tab to upload it.
          </p>
          <button class="btn btn-primary" style="width:100%;justify-content:center" onclick="closeModal();switchPosTab('manage')">
            Go to Manage Products
          </button>
        </div>
      `);
      return;
    }

    const subtotal = cart.reduce((a, i) => a + parseFloat(i.price) * i.qty, 0);
    const tax      = subtotal * 0.06;
    const discount = parseFloat(document.getElementById('cart-discount')?.value || 0) || 0;
    const total    = Math.max(0, subtotal + tax - discount);

    openModal(`
      <div style="text-align:center">
        <div style="font-family:'Playfair Display',serif;font-size:1.1rem;font-weight:700;color:var(--primary);margin-bottom:0.25rem">DuitNow QR Payment</div>
        <div style="font-size:0.78rem;color:var(--muted);margin-bottom:1.25rem">Ask customer to scan the QR code below</div>

        <div style="background:linear-gradient(135deg,#0d9488,#0f766e);border-radius:16px;padding:1.25rem;margin-bottom:1.25rem">
          <div style="background:#fff;border-radius:12px;padding:1rem;display:inline-block">
            <img src="${data.qr_url}" style="width:220px;height:220px;display:block;object-fit:contain" alt="DuitNow QR" />
          </div>
          <div style="color:#fff;font-size:0.78rem;margin-top:0.75rem;opacity:0.9">Scan with any banking app</div>
        </div>

        <div style="background:#f0fdf4;border:2px solid #bbf7d0;border-radius:12px;padding:1rem;margin-bottom:1.25rem">
          <div style="font-size:0.72rem;color:#16a34a;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:0.25rem">Amount to Pay</div>
          <div style="font-size:2rem;font-weight:800;color:#15803d">RM ${total.toFixed(2)}</div>
        </div>

        <div style="font-size:0.78rem;color:var(--muted);margin-bottom:1.25rem">
          Once the customer has scanned and paid, click the button below to confirm and generate the receipt.
        </div>

        <button class="btn btn-primary" style="width:100%;justify-content:center;padding:0.75rem;background:#0d9488;border-color:#0d9488;margin-bottom:0.5rem"
          onclick="closeModal();checkout()">
          ✅ Payment Received — Checkout
        </button>
        <button class="btn btn-outline" style="width:100%;justify-content:center" onclick="closeModal()">
          Cancel
        </button>
      </div>
    `, 420);

  } catch (err) {
    showToast('Cannot connect to server.', 'warn');
  }
}

/* ── Get active booking from real backend data ─────────────── */
function getActiveBooking() {
  const approved = myBookingsData.filter(b => b.status === 'approved' && b.space_id);
  if (!approved.length) return null;
  if (activePosBookingId) {
    const found = approved.find(b => b.id === activePosBookingId);
    if (found) return found;
  }
  activePosBookingId = approved[0].id;
  return approved[0];
}

/* ── Render POS Page ────────────────────────────────────────── */
async function renderPOS() {
  const approved = myBookingsData.filter(b => b.status === 'approved' && b.space_id);
  const active   = getActiveBooking();
  const spName   = active ? (active.space_name || 'Unknown Space') : 'Unknown Space';
  const userName = currentUser ? currentUser.name : '';

  const bookingSelector = approved.length > 1
    ? `<select class="pos-booking-select" onchange="switchPosBooking(parseInt(this.value))">
        ${approved.map(b => `
          <option value="${b.id}" ${b.id === activePosBookingId ? 'selected' : ''}>
            ${b.space_name || 'Unknown'} · ${b.date}
          </option>`).join('')}
       </select>`
    : '';

  document.getElementById('page-pos').innerHTML = `
    <div class="page-banner">
      <div class="page-banner-inner">
        <div>
          <div class="page-banner-title">Point of Sale</div>
          <div class="page-banner-sub" style="flex-wrap:wrap;gap:0.5rem">
            <span>${spName} · ${userName}</span>
            ${active ? `<span style="color:rgba(255,255,255,0.5)">·</span><span>${active.date}</span>` : ''}
            &nbsp;${statusBadge('active')}
          </div>
          ${bookingSelector}
        </div>
        <div style="display:flex;gap:0.5rem">
          <button class="btn ${posSubTab === 'sell'   ? 'btn-accent' : 'btn-outline-white'}" onclick="switchPosTab('sell')">Sell</button>
          <button class="btn ${posSubTab === 'manage' ? 'btn-accent' : 'btn-outline-white'}" onclick="switchPosTab('manage')">Manage Products</button>
        </div>
      </div>
    </div>
    <div class="main" style="padding-top:1.5rem" id="pos-main">
      <div style="text-align:center;padding:2rem;color:var(--muted)">Loading...</div>
    </div>`;

  await renderPosContent();
}

function switchPosBooking(bookingId) { activePosBookingId = bookingId; renderPOS(); }
function switchPosTab(tab)           { posSubTab = tab; renderPOS(); }

async function renderPosContent() {
  if (posSubTab === 'sell')   await renderPosSell();
  if (posSubTab === 'manage') await renderPosManage();
}

/* ── Load products from backend ─────────────────────────────── */
async function loadProducts() {
  try {
    const res  = await fetch(`${PAPI}/products.php`, { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      products = data.products || [];
    }
  } catch (e) {
    products = [];
  }
}

/* ── SELL ──────────────────────────────────────────────────── */
async function renderPosSell() {
  await loadProducts();

  const cats     = ['All', ...new Set(products.map(p => p.category))];
  const filtered = posCategory === 'All' ? products : products.filter(p => p.category === posCategory);

  const catTabs = cats.map(c =>
    `<div class="pos-tab ${posCategory === c ? 'active' : ''}" onclick="setPosCategory('${c}')">${c}</div>`
  ).join('');

  const productCards = filtered.length === 0
    ? `<div class="empty-state card"><div class="empty-icon">📦</div>No products yet. Add some in Manage Products.</div>`
    : filtered.map(p => {
        const inCart = cart.find(i => i.id === p.id);
        const color  = catColor(p.category);
        return `
          <div class="product-card" onclick="addToCart(${p.id})">
            <div class="product-cat-dot" style="background:${color}"></div>
            <div class="product-info">
              <div class="product-name">${p.name}</div>
              <div class="product-price">RM ${parseFloat(p.price).toFixed(2)}</div>
            </div>
            ${inCart ? `<div class="product-qty-badge">${inCart.qty}</div>` : ''}
          </div>`;
      }).join('');

  document.getElementById('pos-main').innerHTML = `
    <div class="pos-layout">
      <div class="pos-left">
        <div class="pos-tabs">${catTabs}</div>
        <div class="product-grid">${productCards}</div>
      </div>
      ${renderCartHTML()}
    </div>`;
}

function setPosCategory(cat) { posCategory = cat; renderPosSell(); }

/* ── CART ──────────────────────────────────────────────────── */
function renderCartHTML() {
  const itemCount = cart.reduce((a, i) => a + i.qty, 0);
  const subtotal  = cart.reduce((a, i) => a + parseFloat(i.price) * i.qty, 0);
  const tax       = subtotal * 0.06;

  const cartItems = cart.length === 0
    ? `<div style="text-align:center;padding:2rem;color:var(--muted);font-size:0.85rem">
         <div style="width:38px;height:38px;border-radius:50%;background:var(--surface2);border:1.5px solid var(--border);display:flex;align-items:center;justify-content:center;margin:0 auto 0.6rem;font-size:1.2rem">+</div>
         Tap a product to add
       </div>`
    : cart.map(item => {
        const color = catColor(item.category);
        return `
          <div class="cart-item">
            <div class="cart-item-cat-bar" style="background:${color}"></div>
            <div class="cart-item-info">
              <div class="cart-item-name">${item.name}</div>
              <div class="cart-item-price">RM ${parseFloat(item.price).toFixed(2)} each</div>
            </div>
            <div class="qty-ctrl">
              <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
              <span class="qty-num">${item.qty}</span>
              <button class="qty-btn" onclick="changeQty(${item.id}, +1)">+</button>
            </div>
            <div class="cart-line-total">RM ${(parseFloat(item.price) * item.qty).toFixed(2)}</div>
          </div>`;
      }).join('');

  return `
    <div class="pos-cart">
      <div class="cart-header">Order — ${itemCount} item(s)</div>
      <div class="cart-items">${cartItems}</div>
      <div class="cart-footer">
        <div class="cart-row"><span>Subtotal</span><span>RM ${subtotal.toFixed(2)}</span></div>
        <div class="cart-row"><span>SST (6%)</span><span>RM ${tax.toFixed(2)}</span></div>
        <div class="discount-row">
          <span>Discount (RM)</span>
          <input class="input" type="number" min="0" id="cart-discount" placeholder="0.00"
            oninput="updateCartTotals()" style="flex:1;padding:0.3rem 0.5rem;font-size:0.78rem" />
        </div>
        <div class="cart-total">
          <span>TOTAL</span>
          <span id="cart-total-val">RM ${(subtotal + tax).toFixed(2)}</span>
        </div>

        <!-- Payment Method Tabs -->
        <div style="margin:0.75rem 0 0.5rem">
          <div class="input-label" style="margin-bottom:0.4rem">Payment Method</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.4rem">
            <button id="pay-cash-btn" onclick="selectPayment('cash')"
              style="padding:0.5rem;border-radius:8px;font-size:0.78rem;font-weight:700;cursor:pointer;border:1.5px solid var(--primary);background:var(--primary);color:#fff;font-family:'Plus Jakarta Sans',sans-serif">
              💵 Cash
            </button>
            <button id="pay-duitnow-btn" onclick="selectPayment('duitnow')"
              style="padding:0.5rem;border-radius:8px;font-size:0.78rem;font-weight:700;cursor:pointer;border:1.5px solid var(--border);background:var(--surface);color:var(--text);font-family:'Plus Jakarta Sans',sans-serif">
              📱 DuitNow QR
            </button>
          </div>
        </div>

        <!-- Cash Payment Fields -->
        <div id="pay-cash-fields">
          <div class="input-group" style="margin-bottom:0.6rem">
            <label class="input-label">Cash Received (RM)</label>
            <input class="input" type="number" id="cart-received" placeholder="0.00" oninput="updateCartChange()" />
          </div>
          <div class="cart-row" id="cart-change-row" style="display:none;font-weight:800">
            <span>Change</span><span id="cart-change-val"></span>
          </div>
        </div>

        <!-- DuitNow QR Fields -->
        <div id="pay-duitnow-fields" style="display:none">
          <button class="btn btn-outline" style="width:100%;justify-content:center;font-size:0.78rem;margin-bottom:0.5rem"
            onclick="showDuitNowQR()">
            📱 Show QR Code to Customer
          </button>
          <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:0.6rem 0.8rem;font-size:0.72rem;color:#166534;text-align:center">
            After customer scans, click Checkout to confirm
          </div>
        </div>

        <button class="btn btn-primary" style="width:100%;justify-content:center;padding:0.7rem;margin-top:0.75rem"
          onclick="checkout()" ${cart.length === 0 ? 'disabled' : ''}>
          Checkout
        </button>
        <button class="btn btn-outline" style="width:100%;justify-content:center;margin-top:0.4rem;font-size:0.78rem"
          onclick="clearCart()">
          Clear Order
        </button>
      </div>
    </div>`;
}

function addToCart(productId) {
  const p = products.find(p => p.id === productId);
  if (!p) return;
  const existing = cart.find(i => i.id === productId);
  if (existing) existing.qty++;
  else cart.push({ ...p, qty: 1 });
  renderPosSell();
}

function changeQty(productId, delta) {
  const idx = cart.findIndex(i => i.id === productId);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  renderPosSell();
}

function clearCart() { cart = []; renderPosSell(); }

function updateCartTotals() {
  const subtotal  = cart.reduce((a, i) => a + parseFloat(i.price) * i.qty, 0);
  const tax       = subtotal * 0.06;
  const discount  = parseFloat(document.getElementById('cart-discount')?.value || 0) || 0;
  const total     = Math.max(0, subtotal + tax - discount);
  const el        = document.getElementById('cart-total-val');
  if (el) el.textContent = 'RM ' + total.toFixed(2);
  updateCartChange();
}

function updateCartChange() {
  const subtotal  = cart.reduce((a, i) => a + parseFloat(i.price) * i.qty, 0);
  const tax       = subtotal * 0.06;
  const discount  = parseFloat(document.getElementById('cart-discount')?.value || 0) || 0;
  const total     = Math.max(0, subtotal + tax - discount);
  const received  = parseFloat(document.getElementById('cart-received')?.value || 0) || 0;
  const changeRow = document.getElementById('cart-change-row');
  const changeVal = document.getElementById('cart-change-val');
  if (received >= total && total > 0) {
    if (changeRow) changeRow.style.display = 'flex';
    if (changeVal) changeVal.textContent = 'RM ' + (received - total).toFixed(2);
  } else {
    if (changeRow) changeRow.style.display = 'none';
  }
}

/* ── CHECKOUT ───────────────────────────────────────────────── */
async function checkout() {
  if (!cart.length) return;

  const subtotal = cart.reduce((a, i) => a + parseFloat(i.price) * i.qty, 0);
  const tax      = subtotal * 0.06;
  const discount = parseFloat(document.getElementById('cart-discount')?.value || 0) || 0;
  const total    = Math.max(0, subtotal + tax - discount);

  let received = 0;
  let change   = 0;

  if (paymentMethod === 'cash') {
    received = parseFloat(document.getElementById('cart-received')?.value || 0) || 0;
    if (received < total) {
      showToast('Cash received is less than the total amount.', 'warn');
      return;
    }
    change = Math.max(0, received - total);
  } else {
    // DuitNow — no cash input needed
    received = total;
    change   = 0;
  }

  const active = getActiveBooking();
  if (!active) { showToast('No active booking found.', 'warn'); return; }

  try {
    const res  = await fetch(`${PAPI}/transactions.php`, {
      method:      'POST',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({
        booking_id:     active.id,
        subtotal, tax, discount, total, received, change,
        payment_method: paymentMethod,
        items: cart.map(i => ({
          id:    i.id,
          name:  i.name,
          qty:   i.qty,
          price: parseFloat(i.price),
        })),
      }),
    });
    const data = await res.json();
    if (!data.success) { showToast(data.message || 'Checkout failed.', 'warn'); return; }

    const ref      = data.reference;
    const time     = new Date().toLocaleString('en-MY');
    const spName   = active.space_name || 'Unknown Space';
    const userName = currentUser ? currentUser.name : '';
    const payLabel = paymentMethod === 'duitnow' ? '📱 DuitNow QR' : '💵 Cash';

    const receiptRows = cart.map(i =>
      `<tr>
         <td style="padding:0.3rem 0;font-size:0.8rem">${i.name}</td>
         <td style="padding:0.3rem 0;font-size:0.8rem;text-align:center">${i.qty}</td>
         <td style="padding:0.3rem 0;font-size:0.8rem;text-align:right">RM ${(parseFloat(i.price) * i.qty).toFixed(2)}</td>
       </tr>`
    ).join('');

    const cashRow = paymentMethod === 'cash'
      ? `<div style="display:flex;justify-content:space-between;color:var(--muted)"><span>Cash</span><span>RM ${received.toFixed(2)}</span></div>
         <div style="display:flex;justify-content:space-between;font-weight:700"><span>Change</span><span>RM ${change.toFixed(2)}</span></div>`
      : '';

    openModal(`
      <div style="text-align:center">
        <div style="font-family:'Playfair Display',serif;font-size:1.1rem;font-weight:700;color:var(--primary);margin-bottom:0.2rem">UPTM SBSMS</div>
        <div style="font-size:0.72rem;color:#64748b">${spName} · ${userName}</div>
        <div style="font-size:0.67rem;color:#94a3b8;margin-bottom:1rem">${time}</div>
        <div style="border-top:1px dashed #e2e8f2;border-bottom:1px dashed #e2e8f2;padding:0.75rem 0;margin-bottom:0.75rem">
          <table style="width:100%">
            <thead><tr>
              <th style="text-align:left;font-size:0.7rem;color:var(--muted);font-weight:700">Item</th>
              <th style="text-align:center;font-size:0.7rem;color:var(--muted);font-weight:700">Qty</th>
              <th style="text-align:right;font-size:0.7rem;color:var(--muted);font-weight:700">Total</th>
            </tr></thead>
            <tbody>${receiptRows}</tbody>
          </table>
        </div>
        <div style="font-size:0.8rem">
          <div style="display:flex;justify-content:space-between;margin-bottom:0.2rem"><span>Subtotal</span><span>RM ${subtotal.toFixed(2)}</span></div>
          <div style="display:flex;justify-content:space-between;margin-bottom:0.2rem"><span>SST (6%)</span><span>RM ${tax.toFixed(2)}</span></div>
          ${discount > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:0.2rem;color:var(--green)"><span>Discount</span><span>- RM ${discount.toFixed(2)}</span></div>` : ''}
          <div style="display:flex;justify-content:space-between;font-weight:800;font-size:1rem;margin:0.5rem 0;border-top:1px solid var(--border);padding-top:0.5rem"><span>TOTAL</span><span>RM ${total.toFixed(2)}</span></div>
          <div style="display:flex;justify-content:space-between;color:var(--muted);margin-bottom:0.2rem"><span>Payment</span><span>${payLabel}</span></div>
          ${cashRow}
        </div>
        <div style="margin:1rem 0;padding:0.5rem;background:#f0f9ff;border-radius:8px;font-size:0.7rem;color:#0369a1">
          Ref: <strong>${ref}</strong>
        </div>
        <button class="btn btn-primary" style="width:100%;justify-content:center" onclick="newTransaction()">New Transaction</button>
      </div>`, 420);

    cart = [];
    paymentMethod = 'cash';

  } catch (err) {
    showToast('Cannot connect to server.', 'warn');
  }
}

function newTransaction() {
  closeModal();
  cart = [];
  paymentMethod = 'cash';
  renderPosSell();
}

/* ── MANAGE PRODUCTS ────────────────────────────────────────── */
async function renderPosManage() {
  await loadProducts();

  // Load DuitNow QR status
  let duitnowSection = '';
  try {
    const res  = await fetch(`${PAPI}/duitnow.php`, { credentials: 'include' });
    const data = await res.json();
    duitnowSection = duitnowQRSection(data);
  } catch (e) {
    duitnowSection = '';
  }

  const cards = products.length === 0
    ? `<div class="card empty-state">
         <div class="empty-icon">📦</div>
         <div style="font-weight:700;margin-bottom:0.75rem">No products yet</div>
         <button class="btn btn-primary" onclick="openAddProduct()">Add First Product</button>
       </div>`
    : `<div class="manage-grid">
         ${products.map(p => {
           const color = catColor(p.category);
           return `
             <div class="manage-card">
               <div class="manage-cat-bar" style="background:${color}"></div>
               <div class="manage-info">
                 <div class="manage-cat">${p.category}</div>
                 <div class="manage-name">${p.name}</div>
                 <div class="manage-price">RM ${parseFloat(p.price).toFixed(2)}</div>
               </div>
               <div class="manage-actions">
                 <button class="btn btn-sm btn-edit"   onclick="openEditProduct(${p.id})">Edit</button>
                 <button class="btn btn-sm btn-danger" onclick="confirmDeleteProduct(${p.id})">Delete</button>
               </div>
             </div>`;
         }).join('')}
       </div>`;

  document.getElementById('pos-main').innerHTML = `
    <!-- DuitNow QR Section -->
    ${duitnowSection}

    <!-- Products Section -->
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;margin-top:1.5rem">
      <div>
        <div style="font-family:'Playfair Display',serif;font-weight:700;font-size:1.15rem;color:var(--primary)">Product Catalogue</div>
        <div style="color:var(--muted);font-size:0.8rem">${products.length} product${products.length !== 1 ? 's' : ''} total</div>
      </div>
      <button class="btn btn-primary" onclick="openAddProduct()">+ Add Product</button>
    </div>
    ${cards}`;
}

/* ── DuitNow QR Section ─────────────────────────────────────── */
function duitnowQRSection(data) {
  if (data.has_qr && data.qr_url) {
    return `
      <div class="card" style="padding:1.25rem">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem">
          <div>
            <div style="font-family:'Playfair Display',serif;font-weight:700;font-size:1.05rem;color:var(--primary)">📱 DuitNow QR Code</div>
            <div style="font-size:0.78rem;color:#16a34a;font-weight:600;margin-top:0.15rem">✅ QR Uploaded</div>
          </div>
          <div style="display:flex;gap:0.4rem">
            <label class="btn btn-sm btn-edit" style="cursor:pointer">
              🔄 Replace
              <input type="file" accept="image/*" style="display:none" onchange="uploadDuitNow(this)" />
            </label>
            <button class="btn btn-sm btn-danger" onclick="removeDuitNow()">🗑 Remove</button>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:1.25rem">
          <div style="background:linear-gradient(135deg,#0d9488,#0f766e);border-radius:12px;padding:0.75rem;flex-shrink:0">
            <img src="${data.qr_url}" style="width:100px;height:100px;display:block;object-fit:contain;background:#fff;border-radius:6px" alt="DuitNow QR"/>
          </div>
          <div style="font-size:0.8rem;color:var(--muted);line-height:1.6">
            Your DuitNow QR is ready. In the <strong style="color:var(--text)">Sell</strong> tab, select <strong style="color:var(--text)">DuitNow QR</strong> as the payment method and click <strong style="color:var(--text)">Show QR Code</strong> to display it to customers.
          </div>
        </div>
      </div>`;
  }

  return `
    <div class="card" style="padding:1.25rem">
      <div style="font-family:'Playfair Display',serif;font-weight:700;font-size:1.05rem;color:var(--primary);margin-bottom:0.35rem">📱 DuitNow QR Code</div>
      <div style="font-size:0.78rem;color:var(--muted);margin-bottom:1rem">Upload your DuitNow QR image so customers can pay by scanning it.</div>
      <label class="btn btn-primary" style="cursor:pointer;display:inline-flex;align-items:center;gap:0.4rem">
        ⬆️ Upload DuitNow QR
        <input type="file" accept="image/*" style="display:none" onchange="uploadDuitNow(this)" />
      </label>
      <div style="font-size:0.72rem;color:var(--muted);margin-top:0.5rem">Accepted: JPG, PNG, WebP · Max 5MB</div>
    </div>`;
}

async function uploadDuitNow(input) {
  const file = input.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('qr_image', file);

  showToast('Uploading QR code...', 'info', 2000);

  try {
    const res  = await fetch(`${PAPI}/duitnow.php`, {
      method:      'POST',
      credentials: 'include',
      body:        formData,
    });
    const data = await res.json();
    if (data.success) {
      showToast('DuitNow QR uploaded successfully!', 'success');
      await renderPosManage();
    } else {
      showToast(data.message, 'warn');
    }
  } catch (err) {
    showToast('Cannot connect to server.', 'warn');
  }
}

async function removeDuitNow() {
  if (!confirm('Are you sure you want to remove your DuitNow QR code?')) return;
  try {
    const res  = await fetch(`${PAPI}/duitnow.php`, {
      method:      'DELETE',
      credentials: 'include',
    });
    const data = await res.json();
    if (data.success) {
      showToast('DuitNow QR removed.', 'info');
      await renderPosManage();
    }
  } catch (err) {
    showToast('Cannot connect to server.', 'warn');
  }
}

/* ── Product Form ───────────────────────────────────────────── */
function productFormHTML(p = {}) {
  const catOptions = ['Food', 'Drinks', 'Snacks', 'Others'].map(c =>
    `<option value="${c}" ${(p.category || 'Food') === c ? 'selected' : ''}>${c}</option>`
  ).join('');
  return `
    <div class="input-group">
      <label class="input-label">Product Name</label>
      <input class="input" id="prod-name" value="${p.name || ''}" placeholder="e.g. Nasi Lemak" />
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">
      <div class="input-group">
        <label class="input-label">Price (RM)</label>
        <input class="input" type="number" min="0" step="0.10" id="prod-price"
          value="${p.price !== undefined ? parseFloat(p.price).toFixed(2) : ''}" placeholder="0.00" />
      </div>
      <div class="input-group">
        <label class="input-label">Category</label>
        <select class="select" id="prod-cat">${catOptions}</select>
      </div>
    </div>
    <div id="prod-err" class="alert alert-error" style="display:none"></div>`;
}

function openAddProduct() {
  openModal(`
    <div class="modal-title">Add New Product</div>
    ${productFormHTML()}
    <div class="flex-gap">
      <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="saveNewProduct()">Add Product</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>`);
}

async function saveNewProduct() {
  const name     = (document.getElementById('prod-name')  || {}).value?.trim();
  const price    = parseFloat((document.getElementById('prod-price') || {}).value || 0);
  const category = (document.getElementById('prod-cat')   || {}).value || 'Food';
  const errEl    = document.getElementById('prod-err');

  if (!name)        { errEl.textContent = 'Product name is required.'; errEl.style.display = 'block'; return; }
  if (price <= 0)   { errEl.textContent = 'Enter a valid price.';      errEl.style.display = 'block'; return; }

  try {
    const res  = await fetch(`${PAPI}/products.php`, {
      method:      'POST',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ name, price, category }),
    });
    const data = await res.json();
    if (data.success) {
      closeModal();
      showToast('Product added!', 'success');
      await renderPosManage();
    } else {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server.';
    errEl.style.display = 'block';
  }
}

function openEditProduct(id) {
  const p = products.find(p => p.id === id);
  if (!p) return;
  openModal(`
    <div class="modal-title">Edit Product</div>
    ${productFormHTML(p)}
    <div class="flex-gap">
      <button class="btn btn-primary" style="flex:1;justify-content:center" onclick="saveEditProduct(${id})">Save Changes</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>`);
}

async function saveEditProduct(id) {
  const name     = (document.getElementById('prod-name')  || {}).value?.trim();
  const price    = parseFloat((document.getElementById('prod-price') || {}).value || 0);
  const category = (document.getElementById('prod-cat')   || {}).value || 'Food';
  const errEl    = document.getElementById('prod-err');

  if (!name)      { errEl.textContent = 'Product name is required.'; errEl.style.display = 'block'; return; }
  if (price <= 0) { errEl.textContent = 'Enter a valid price.';      errEl.style.display = 'block'; return; }

  try {
    const res  = await fetch(`${PAPI}/products.php?id=${id}`, {
      method:      'PUT',
      credentials: 'include',
      headers:     { 'Content-Type': 'application/json' },
      body:        JSON.stringify({ name, price, category }),
    });
    const data = await res.json();
    if (data.success) {
      closeModal();
      showToast('Product updated!', 'success');
      await renderPosManage();
    } else {
      errEl.textContent   = data.message;
      errEl.style.display = 'block';
    }
  } catch (err) {
    errEl.textContent   = 'Cannot connect to server.';
    errEl.style.display = 'block';
  }
}

function confirmDeleteProduct(id) {
  const p = products.find(p => p.id === id);
  if (!p) return;
  openModal(`
    <div class="modal-title">Delete Product</div>
    <div style="font-size:0.9rem;color:var(--muted);margin-bottom:1.5rem">
      Are you sure you want to delete <strong style="color:var(--text)">${p.name}</strong>?
    </div>
    <div class="flex-gap">
      <button class="btn btn-danger" style="flex:1;justify-content:center" onclick="deleteProduct(${id})">Yes, Delete</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>`, 380);
}

async function deleteProduct(id) {
  try {
    const res  = await fetch(`${PAPI}/products.php?id=${id}`, {
      method:      'DELETE',
      credentials: 'include',
    });
    const data = await res.json();
    if (data.success) {
      closeModal();
      cart = cart.filter(i => i.id !== id);
      showToast('Product deleted.', 'info');
      await renderPosManage();
    } else {
      showToast(data.message, 'warn');
    }
  } catch (err) {
    showToast('Cannot connect to server.', 'warn');
  }
}
