const SALAPI = 'http://localhost/uptm-backend/api';

/* ── Render Sales Record Page ───────────────────────────────── */
async function renderSales() {
  document.getElementById('page-sales').innerHTML = `
    <div class="page-banner">
      <div class="page-banner-inner">
        <div>
          <div class="page-banner-title">📈 Sales Record</div>
          <div class="page-banner-sub">View and print your transaction history</div>
        </div>
        <button class="btn btn-accent" onclick="printAllSales()">🖨️ Print All</button>
      </div>
    </div>
    <div class="main">
      <div id="sales-content">
        <div style="text-align:center;padding:3rem;color:var(--muted)">Loading sales...</div>
      </div>
    </div>`;

  setTimeout(loadSales, 50);
}

async function loadSales() {
  const container = document.getElementById('sales-content');
  if (!container) return;

  try {
    const res  = await fetch(`${SALAPI}/sales.php`, { credentials: 'include' });
    const data = await res.json();

    if (!data.success) {
      container.innerHTML = `<div class="card empty-state"><div class="empty-icon">⚠️</div>${data.message}</div>`;
      return;
    }

    const txns = data.transactions || [];

    if (!txns.length) {
      container.innerHTML = `
        <div class="card empty-state">
          <div class="empty-icon">📊</div>
          <div style="font-weight:700;margin-bottom:0.5rem;color:var(--primary)">No sales yet</div>
          <div style="color:var(--muted);font-size:0.875rem">Your completed POS transactions will appear here</div>
        </div>`;
      return;
    }

    // Summary stats
    const totalRevenue = txns.reduce((a, t) => a + parseFloat(t.total), 0);
    const totalTxns    = txns.length;
    const totalItems   = txns.reduce((a, t) => a + t.items.reduce((b, i) => b + parseInt(i.quantity), 0), 0);

    container.innerHTML = `
      <!-- Summary Cards -->
      <div class="grid-stats" style="margin-bottom:1.5rem">
        <div class="stat-card">
          <div class="stat-icon blue">🧾</div>
          <div><div class="stat-label">Total Transactions</div><div class="stat-value">${totalTxns}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon green">💰</div>
          <div><div class="stat-label">Total Revenue</div><div class="stat-value" style="color:#166534">RM ${totalRevenue.toFixed(2)}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon gold">📦</div>
          <div><div class="stat-label">Items Sold</div><div class="stat-value">${totalItems}</div></div>
        </div>
      </div>

      <!-- Transaction List -->
      <div style="display:flex;flex-direction:column;gap:1rem" id="sales-list">
        ${txns.map(t => salesCard(t)).join('')}
      </div>`;

  } catch (err) {
    if (container) container.innerHTML =
      `<div class="card empty-state"><div class="empty-icon">⚠️</div>Cannot connect to server.</div>`;
  }
}

/* ── Individual Sale Card ───────────────────────────────────── */
function salesCard(t) {
  const date     = new Date(t.created_at).toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' });
  const discount = parseFloat(t.discount) > 0
    ? `<div style="display:flex;justify-content:space-between;font-size:0.8rem;color:#16a34a"><span>Discount</span><span>- RM ${parseFloat(t.discount).toFixed(2)}</span></div>` : '';

  const itemRows = t.items.map(i => `
    <tr>
      <td style="padding:0.35rem 0.5rem;font-size:0.8rem;color:var(--text)">${i.product_name}</td>
      <td style="padding:0.35rem 0.5rem;font-size:0.8rem;text-align:center;color:var(--muted)">${i.quantity}</td>
      <td style="padding:0.35rem 0.5rem;font-size:0.8rem;text-align:right;color:var(--muted)">RM ${parseFloat(i.unit_price).toFixed(2)}</td>
      <td style="padding:0.35rem 0.5rem;font-size:0.8rem;text-align:right;font-weight:600">RM ${parseFloat(i.line_total).toFixed(2)}</td>
    </tr>`).join('');

  return `
    <div class="card" id="txn-${t.id}">
      <!-- Card Header -->
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;margin-bottom:1rem;padding-bottom:0.875rem;border-bottom:1px solid var(--border)">
        <div>
          <div style="display:flex;align-items:center;gap:0.6rem;margin-bottom:0.3rem">
            <div style="font-family:'Playfair Display',serif;font-weight:700;font-size:1rem;color:var(--primary)">${t.reference}</div>
            <span style="background:#dcfce7;color:#166534;border:1px solid #bbf7d0;border-radius:99px;padding:0.15rem 0.6rem;font-size:0.68rem;font-weight:700">✓ Completed</span>
          </div>
          <div style="font-size:0.78rem;color:var(--muted)">🏢 ${t.space_name} · 📅 ${t.booking_date} · 🕐 ${date}</div>
        </div>
        <div style="display:flex;gap:0.4rem;flex-shrink:0">
          <button class="btn btn-sm btn-edit" onclick="printSingle('${t.id}', '${t.reference}')">🖨️ Print</button>
        </div>
      </div>

      <!-- Items Table -->
      <div style="margin-bottom:0.875rem">
        <table style="width:100%;border-collapse:collapse">
          <thead>
            <tr style="background:var(--surface2)">
              <th style="padding:0.4rem 0.5rem;font-size:0.68rem;color:var(--muted);text-align:left;font-weight:700;text-transform:uppercase;letter-spacing:0.06em">Item</th>
              <th style="padding:0.4rem 0.5rem;font-size:0.68rem;color:var(--muted);text-align:center;font-weight:700;text-transform:uppercase;letter-spacing:0.06em">Qty</th>
              <th style="padding:0.4rem 0.5rem;font-size:0.68rem;color:var(--muted);text-align:right;font-weight:700;text-transform:uppercase;letter-spacing:0.06em">Unit</th>
              <th style="padding:0.4rem 0.5rem;font-size:0.68rem;color:var(--muted);text-align:right;font-weight:700;text-transform:uppercase;letter-spacing:0.06em">Total</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>
      </div>

      <!-- Totals -->
      <div style="background:var(--surface2);border-radius:8px;padding:0.75rem 1rem">
        <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--muted);margin-bottom:0.3rem"><span>Subtotal</span><span>RM ${parseFloat(t.subtotal).toFixed(2)}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--muted);margin-bottom:0.3rem"><span>SST (6%)</span><span>RM ${parseFloat(t.tax_amount).toFixed(2)}</span></div>
        ${discount}
        <div style="display:flex;justify-content:space-between;font-size:1rem;font-weight:800;color:var(--primary);border-top:1px solid var(--border);padding-top:0.5rem;margin-top:0.3rem"><span>Total</span><span>RM ${parseFloat(t.total).toFixed(2)}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--muted);margin-top:0.3rem"><span>Cash Received</span><span>RM ${parseFloat(t.cash_received).toFixed(2)}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--muted)"><span>Change</span><span>RM ${parseFloat(t.change_amount).toFixed(2)}</span></div>
      </div>
    </div>`;
}

/* ── Print Single Transaction ───────────────────────────────── */
function printSingle(txnId, ref) {
  const el = document.getElementById('txn-' + txnId);
  if (!el) return;

  const userName = currentUser ? currentUser.name : '';
  const printWin = window.open('', '_blank', 'width=420,height=600');
  printWin.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Receipt — ${ref}</title>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet"/>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:'Plus Jakarta Sans',sans-serif; font-size:12px; color:#1a2744; padding:20px; max-width:380px; margin:0 auto; }
        .header { text-align:center; border-bottom:2px dashed #e2e8f2; padding-bottom:12px; margin-bottom:12px; }
        .header h1 { font-family:'Playfair Display',serif; font-size:16px; color:#1a3a6b; }
        .header p  { color:#64748b; font-size:10px; margin-top:2px; }
        .student   { background:#f0f4f8; border-radius:6px; padding:8px 10px; margin-bottom:12px; font-size:11px; }
        table { width:100%; border-collapse:collapse; margin-bottom:10px; }
        th { background:#f0f4f8; padding:5px 6px; font-size:10px; text-align:left; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#64748b; }
        td { padding:5px 6px; border-bottom:1px solid #f0f4f8; }
        td:last-child, th:last-child { text-align:right; }
        td:nth-child(2), th:nth-child(2) { text-align:center; }
        .totals { background:#f8faff; border-radius:6px; padding:8px 10px; }
        .totals-row { display:flex; justify-content:space-between; margin-bottom:3px; font-size:11px; color:#64748b; }
        .totals-total { display:flex; justify-content:space-between; font-size:14px; font-weight:800; color:#1a3a6b; border-top:1px solid #e2e8f2; padding-top:6px; margin-top:4px; }
        .footer { text-align:center; margin-top:16px; font-size:10px; color:#94a3b8; border-top:1px dashed #e2e8f2; padding-top:10px; }
        @media print { body { padding:0; } button { display:none; } }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>UPTM SBSMS</h1>
        <p>Official Sales Receipt</p>
      </div>
      ${el.outerHTML.replace(/<button[^>]*>.*?<\/button>/gs, '')}
      <div class="footer">
        Printed by ${userName} · ${new Date().toLocaleString('en-MY')}
      </div>
      <script>window.onload = function(){ window.print(); }<\/script>
    </body>
    </html>`);
  printWin.document.close();
}

/* ── Print All Transactions ─────────────────────────────────── */
function printAllSales() {
  const list = document.getElementById('sales-list');
  if (!list) { alert('No sales records to print.'); return; }

  const userName = currentUser ? currentUser.name : '';
  const today    = new Date().toLocaleDateString('en-MY', { dateStyle: 'long' });

  const printWin = window.open('', '_blank', 'width=700,height=800');
  printWin.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Sales Report — ${userName}</title>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet"/>
      <style>
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:'Plus Jakarta Sans',sans-serif; font-size:12px; color:#1a2744; padding:24px; }
        .report-header { display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #1a3a6b; padding-bottom:12px; margin-bottom:20px; }
        .report-title  { font-family:'Playfair Display',serif; font-size:20px; color:#1a3a6b; }
        .report-meta   { font-size:11px; color:#64748b; margin-top:3px; }
        .summary { display:flex; gap:16px; margin-bottom:20px; }
        .summary-box { flex:1; background:#f0f4f8; border-radius:8px; padding:10px 14px; }
        .summary-label { font-size:10px; color:#64748b; text-transform:uppercase; letter-spacing:0.06em; font-weight:700; }
        .summary-value { font-size:18px; font-weight:800; color:#1a3a6b; margin-top:2px; }
        .txn-block { border:1px solid #e2e8f2; border-radius:8px; padding:12px; margin-bottom:12px; page-break-inside:avoid; }
        .txn-ref   { font-family:'Playfair Display',serif; font-size:13px; color:#1a3a6b; font-weight:700; }
        .txn-meta  { font-size:10px; color:#64748b; margin-top:2px; margin-bottom:8px; }
        table { width:100%; border-collapse:collapse; margin-bottom:8px; }
        th { background:#f8faff; padding:4px 6px; font-size:10px; color:#64748b; text-align:left; font-weight:700; text-transform:uppercase; }
        td { padding:4px 6px; border-bottom:1px solid #f0f4f8; font-size:11px; }
        td:last-child, th:last-child { text-align:right; }
        td:nth-child(2), th:nth-child(2) { text-align:center; }
        .txn-total { display:flex; justify-content:space-between; font-weight:800; font-size:13px; color:#1a3a6b; border-top:1px solid #e2e8f2; padding-top:6px; }
        .footer { text-align:center; margin-top:20px; font-size:10px; color:#94a3b8; border-top:1px solid #e2e8f2; padding-top:12px; }
        @media print { body { padding:0; } }
      </style>
    </head>
    <body>
      <div class="report-header">
        <div>
          <div class="report-title">Sales Report</div>
          <div class="report-meta">Student: <strong>${userName}</strong> · Printed: ${today}</div>
        </div>
        <div style="text-align:right;font-size:11px;color:#64748b">
          <div style="font-family:'Playfair Display',serif;font-size:14px;color:#1a3a6b;font-weight:700">UPTM SBSMS</div>
          <div>Universiti Poly-Tech Malaysia</div>
        </div>
      </div>
      ${list.innerHTML.replace(/<button[^>]*>.*?<\/button>/gs, '')}
      <div class="footer">UPTM Secure Business Space Management System · This is a computer-generated document</div>
      <script>window.onload = function(){ window.print(); }<\/script>
    </body>
    </html>`);
  printWin.document.close();
}
