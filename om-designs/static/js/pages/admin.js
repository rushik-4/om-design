/* ===== ADMIN ===== */
const ADM_TABS = [['overview', 'Overview'], ['customers', 'Customers'], ['logins', 'Logins & activity'], ['invitations', 'Invitations'], ['templates', 'Templates'], ['studio', 'Design studio'], ['payments', 'Payments'], ['messages', 'Messages'], ['pricing', 'Pricing'], ['paysettings', 'Payment settings'], ['assets', 'Assets'], ['settings', 'Site & backup']];
function pageAdmin() {
  const tab = location.pathname.split('/')[2] || 'overview', D = Store.db, u = me();
  if (!u || u.role !== 'admin') { location.href = ADMIN_BASE; return; }
  const body = (ADMIN[tab] || ADMIN.overview)();
  panelShell('admin', tab, `<div id="admbody">${body}</div>`);
  const ab = $('#admbody'); if (ADMIN_BIND[tab]) ADMIN_BIND[tab](ab);
}
const inRange = (t, days) => t > Date.now() - days * 864e5;
function dayBars(items, key, days = 30, sum) {
  const arr = Array(days).fill(0), now = new Date(); now.setHours(23, 59, 59, 999);
  items.forEach(x => { const d = Math.floor((now - x[key]) / 864e5); if (d >= 0 && d < days) arr[days - 1 - d] += sum ? sum(x) : 1; });
  const mx = Math.max(1, ...arr); return `<div class="bars">${arr.map((v, i) => `<i style="height:${Math.max(2, v / mx * 100)}%" data-v="${v}" title="${v}"></i>`).join('')}</div>`;
}
const ADMIN = {
  overview() {
    const D = Store.db, paid = D.payments.filter(p => p.status === 'paid' && !p.test), pend = D.payments.filter(p => p.status === 'pending');
    const rev = paid.reduce((s, p) => s + p.amount, 0), views = D.invitations.reduce((s, i) => s + (i.views || 0), 0);
    const byT = {}; D.invitations.forEach(i => byT[i.templateId] = (byT[i.templateId] || 0) + 1);
    const top = Object.entries(byT).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const byTheme = {}; D.invitations.forEach(i => { const th = (TPL[i.templateId] || {}).theme; byTheme[th] = (byTheme[th] || 0) + 1; });
    return `<h1 class="k-h2">Overview</h1><div class="kpis" style="margin-top:18px">
      <div class="kpi"><b>${D.users.filter(u => u.role !== 'admin').length}</b><span>Customers</span></div><div class="kpi"><b>${D.invitations.length}</b><span>Invitations</span></div><div class="kpi"><b>${D.invitations.filter(i => i.status === 'published').length}</b><span>Live</span></div><div class="kpi"><b>${INR(rev)}</b><span>Revenue (verified)</span></div><div class="kpi"><b>${pend.length}</b><span>Payments to verify</span></div><div class="kpi"><b>${views}</b><span>Invitation views</span></div></div>
      <div class="panel"><h3>New invitations — last 30 days</h3>${dayBars(D.invitations, 'created')}</div>
      <div class="panel" style="margin-top:18px"><h3>Revenue — last 30 days</h3>${dayBars(paid, 't', 30, p => p.amount)}</div>
      <div class="panel" style="margin-top:18px"><h3>Popular templates</h3>${top.length ? `<dl class="kv">${top.map(([id, n]) => `<dt>${n} invitation${n > 1 ? 's' : ''}</dt><dd>${esc((TPL[id] || {}).name || id)}</dd>`).join('')}</dl>` : '<p class="hint">Nothing yet.</p>'}</div>
      <div class="panel" style="margin-top:18px"><h3>Popular regional themes</h3>${Object.keys(byTheme).length ? `<dl class="kv">${Object.entries(byTheme).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<dt>${n}</dt><dd>${esc((THEMES.find(t => t.k === k) || {}).label || k)}</dd>`).join('')}</dl>` : '<p class="hint">Nothing yet.</p>'}</div>
      <div class="note">Analytics here come from this browser's data store (see README to connect a real backend). Views are counted per page-load on this device only.</div>`;
  },
  customers() {
    const D = Store.db;
    return `<h1 class="k-h2">Customers</h1><div class="tblw" style="margin-top:16px"><table class="tbl"><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Invitations</th><th>Logins</th><th>Last login</th><th>Plan</th><th>Paid</th><th>Status</th><th></th></tr>${D.users.map(u => `<tr><td>${esc(u.name)} ${u.role === 'admin' ? '<span class="badge gold">admin</span>' : ''}</td><td>${esc(u.email)}</td><td>${esc(u.phone || '')}</td><td>${fdate(u.created)}</td><td>${D.invitations.filter(i => i.userId === u.id).length}</td><td>${u.logins || 0}</td><td>${u.lastLogin ? new Date(u.lastLogin).toLocaleString('en-IN') : '—'}</td><td>${(() => { if (u.role === 'admin') return '—'; const r = rankOf(u.id), pd = D.payments.some(p => p.userId === u.id && p.status === 'pending'); return (r ? `<span class="badge ${TIERS[r]}">${esc(tierLabel(TIERS[r]))}</span>` : '<span class="hint">none</span>') + (pd ? ' <span class="badge warn">pending</span>' : ''); })()}</td><td>${INR(D.payments.filter(p => p.userId === u.id && p.status === 'paid' && !p.test).reduce((s, p) => s + p.amount, 0))}</td><td><span class="badge ${u.active === false ? 'bad' : 'ok'}">${u.active === false ? 'disabled' : 'active'}</span></td><td style="white-space:nowrap">${u.id === D.session ? '' : `<button class="ib" data-act="ureset" data-id="${u.id}">Reset link</button> <button class="ib" data-act="ucs" data-id="${u.id}">${u.active === false ? 'Enable' : 'Disable'}</button> <button class="ib" data-act="udel" data-id="${u.id}">Delete</button>`}</td></tr>`).join('')}</table></div>`;
  },
  messages() {
    const M = Store.db.messages || [];
    return `<h1 class="k-h2">Messages from the Contact page</h1><p class="hint">Every message is also emailed to ${esc('the admin address')} when SMTP is configured.</p>${M.length ? `<div class="tblw" style="margin-top:16px"><table class="tbl"><tr><th>Date</th><th>Name</th><th>Email</th><th>Phone</th><th>Message</th></tr>${M.map(m => `<tr><td>${new Date(m.t).toLocaleString('en-IN')}</td><td>${esc(m.name)}</td><td><a href="mailto:${esc(m.email)}">${esc(m.email)}</a></td><td>${esc(m.phone || '')}</td><td style="white-space:pre-wrap;min-width:260px">${esc(m.message)}</td></tr>`).join('')}</table></div>` : '<div class="empty">No messages yet.</div>'}`;
  },
  logins() {
    const D = Store.db, L = D.log.filter(l => l.type === 'login' || l.type === 'register' || l.type === 'payment' || l.type === 'publish').reverse().slice(0, 150);
    const ulabel = id => { const u = D.users.find(x => x.id === id); return u ? `${esc(u.name)} <small>${esc(u.email)}</small>` : esc(id); };
    const label = l => l.type === 'payment' ? (() => { const p = D.payments.find(x => x.id === l.ref); return p ? `${ulabel(p.userId)} — ${INR(p.amount)} via ${esc(p.method)} (${p.status})` : esc(l.ref); })() : l.type === 'publish' ? (() => { const i = invById(l.ref); return i ? `${esc(i.slug)} published` : esc(l.ref); })() : ulabel(l.ref);
    const today = D.log.filter(l => l.type === 'login' && Date.now() - l.t < 864e5).length;
    return `<h1 class="k-h2">Logins &amp; activity</h1><div class="kpis" style="margin-top:16px"><div class="kpi"><b>${D.log.filter(l => l.type === 'login').length}</b><span>Total logins</span></div><div class="kpi"><b>${today}</b><span>Logins (24 h)</span></div><div class="kpi"><b>${D.log.filter(l => l.type === 'register').length}</b><span>Sign-ups</span></div><div class="kpi"><b>${D.payments.filter(p => p.status === 'paid' && !p.test).length}</b><span>Payments made</span></div><div class="kpi"><b>${INR(D.payments.filter(p => p.status === 'paid' && !p.test).reduce((s, p) => s + p.amount, 0))}</b><span>Total received</span></div></div>
    <div class="tblw"><table class="tbl"><tr><th>When</th><th>Event</th><th>Details</th></tr>${L.map(l => `<tr><td>${new Date(l.t).toLocaleString('en-IN')}</td><td><span class="badge ${l.type === 'payment' ? 'gold' : l.type === 'publish' ? 'ok' : ''}">${l.type}</span></td><td>${label(l)}</td></tr>`).join('') || '<tr><td colspan="3">No activity yet.</td></tr>'}</table></div><p class="note">Everything is stored in this browser's database. To see logins from all visitors across devices, connect a real backend (see README).</p>`;
  },
  studio() {
    const D = Store.db, mine = D.customTemplates;
    return `<h1 class="k-h2">Design studio</h1><p class="hint" style="max-width:60ch">Create brand-new invitation designs. Pick the palette, fonts, frame, cover, animation and more with a live preview. Saved designs appear in the customer gallery immediately (in the theme and package you choose).</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin:18px 0"><button class="k-btn gold" data-act="newblank">+ Create blank design</button><button class="k-btn" data-act="newdesign">+ Copy a ready design</button><select class="k-sel" id="studiobase" style="max-width:260px"><option value="">…or start from an existing design</option>${TEMPLATES.map(t => `<option value="${t.id}">${esc(t.name)} (${esc((THEMES.find(x => x.k === t.theme) || {}).label || '')})</option>`).join('')}</select></div>
    <h3 class="k-h3" style="margin:10px 0 10px">Your custom designs (${mine.length})</h3>
    ${mine.length ? `<div class="tgrid">${mine.map(t => `<article class="tcard"><span class="badge ${t.tier}">${t.tier}</span>${thumbHTML(t.id)}<div class="meta"><span class="th">${esc((THEMES.find(x => x.k === t.theme) || {}).label || '')}</span><h3>${esc(t.name)}</h3><div class="acts"><button class="k-btn sm" data-act="editdesign" data-id="${t.id}">Edit</button><button class="k-btn ghost sm" data-act="tcopy" data-id="${t.id}">Link</button><button class="k-btn ghost sm bad" data-act="tdel" data-id="${t.id}">Delete</button></div></div></article>`).join('')}</div>` : '<div class="empty">No custom designs yet. Click “Create new design”.</div>'}`;
  },
  invitations() {
    const D = Store.db;
    return `<h1 class="k-h2">Invitations</h1><div class="tblw" style="margin-top:16px">${D.invitations.length ? `<table class="tbl"><tr><th>Couple</th><th>Owner</th><th>Template</th><th>Package</th><th>Status</th><th>Views</th><th></th></tr>${D.invitations.map(i => { const o = D.users.find(u => u.id === i.userId) || {}, n = names(i, 'en'); return `<tr><td>${esc(n.b)} &amp; ${esc(n.g)}<br><small>${esc(i.slug || '—')}</small></td><td>${esc(o.name)}</td><td>${esc((TPL[i.templateId] || {}).name)}</td><td>${esc(i.tier || '—')}</td><td>${statusBadge(i)}</td><td>${i.views || 0}</td><td style="white-space:nowrap">${i.slug ? `<a class="ib" href="/i/${i.slug}" target="_blank">Open</a> ` : ''}<a class="ib" href="/p/${i.id}" target="_blank">Preview</a> <button class="ib" data-act="idl" data-id="${i.id}">Download HTML</button> ${i.status === 'published' ? `<button class="ib" data-act="idl" data-id="${i.id}">Download HTML</button> <button class="ib" data-act="idis" data-id="${i.id}">Disable</button>` : i.status === 'disabled' ? `<button class="ib" data-act="iena" data-id="${i.id}">Reactivate</button>` : ''} <button class="ib" data-act="idel" data-id="${i.id}">Delete</button></td></tr>`; }).join('')}</table>` : '<div class="empty">No invitations yet.</div>'}</div>`;
  },
  templates() {
    const D = Store.db;
    return `<h1 class="k-h2">Templates</h1><p class="hint">${TEMPLATES.length} designs. Hide a template from customers, rename it or change its package tier.</p><div class="tblw" style="margin-top:14px"><table class="tbl"><tr><th>Theme</th><th>Name</th><th>Tier</th><th>Visible</th><th></th></tr>${TEMPLATES.map(t => `<tr data-tid="${t.id}"><td>${esc((THEMES.find(x => x.k === t.theme) || {}).label || t.theme)}</td><td><input class="k-in" data-tn value="${esc(t.name)}" style="min-width:150px"></td><td><select class="k-sel" data-tt>${['basic', 'premium', 'signature'].map(x => `<option ${t.tier === x ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td><label class="chk"><input type="checkbox" data-tv ${t.hidden ? '' : 'checked'}> shown</label></td><td style="white-space:nowrap"><button class="ib" data-act="tprev" data-id="${t.id}">Preview</button> <button class="ib" data-act="tcopy" data-id="${t.id}">Copy link</button> <button class="ib" data-act="tdl" data-id="${t.id}">Download HTML</button>${t.custom ? ` <button class="ib" data-act="tdel" data-id="${t.id}">Delete</button>` : ` <button class="ib" data-act="tdup" data-id="${t.id}">Duplicate as custom</button>`}</td></tr>`).join('')}</table></div>`;
  },
  payments() {
    const D = Store.db;
    return `<h1 class="k-h2">Payments</h1><p class="hint">UPI, bank, link and WhatsApp payments arrive as <b>pending</b> — check your bank / UPI app for the UTR, then mark them paid. Rejecting or refunding disables the invitation if no other valid payment exists.</p><div style="margin-top:14px">${paymentsTable(D.payments, true)}</div>`;
  },
  pricing() {
    const S = Store.db.settings;
    return `<h1 class="k-h2">Pricing packages</h1><div class="panel" style="margin-top:16px">${S.packages.map((p, i) => `<div style="border-bottom:1px solid var(--k-line);padding:16px 0" data-pk="${i}"><div class="g2"><div class="fld"><label>Package name</label><input class="k-in" data-f="name" value="${esc(p.name)}"></div><div class="fld"><label>Price (₹)</label><input class="k-in" type="number" min="0" data-f="price" value="${p.price}"></div></div><div class="fld"><label>Features (one per line)</label><textarea class="k-ta" rows="5" data-f="features">${esc(p.features.join('\n'))}</textarea></div><label class="chk"><input type="checkbox" data-f="pop" ${p.pop ? 'checked' : ''}> Mark as "Most chosen"</label> <span class="hint">Tier: ${p.tier}</span></div>`).join('')}<button class="k-btn gold" data-act="savepk" style="margin-top:16px">Save pricing</button></div>
    <h3 class="k-h3" style="margin:28px 0 10px">Coupons</h3><div class="panel">${S.coupons.map((c, i) => `<div style="display:flex;gap:10px;margin-bottom:8px;align-items:center" data-cp="${i}"><input class="k-in" data-f="code" value="${esc(c.code)}"><input class="k-in" type="number" min="1" max="100" data-f="pct" value="${c.pct}" style="width:90px"><span>% off</span><label class="chk"><input type="checkbox" data-f="on" ${c.on ? 'checked' : ''}> active</label><button class="ib" data-act="cpdel" data-i="${i}">✕</button></div>`).join('')}<div style="display:flex;gap:10px"><button class="k-btn ghost sm" data-act="cpadd">Add coupon</button><button class="k-btn sm" data-act="savecp">Save coupons</button></div></div>`;
  },
  paysettings() {
    const S = Store.db.settings, P = S.pay, c = (k, l) => `<label class="chk"><input type="checkbox" data-s="pay.${k}.on" ${P[k].on ? 'checked' : ''}> ${l}</label>`, i = (path, l, v, ph = '') => `<div class="fld"><label>${l}</label><input class="k-in" data-s="${path}" value="${esc(v)}" placeholder="${esc(ph)}"></div>`;
    const upi = P.upi.accounts.map((ac, k) => `<div class="acrow"><label class="chk"><input type="radio" name="upiact" data-upiact="${k}" ${(P.upi.active || 0) === k ? 'checked' : ''}> Use for QR</label><input class="k-in" data-s="pay.upi.accounts.${k}.label" value="${esc(ac.label)}" placeholder="Label (e.g. GPay 98xxxxxx)"><input class="k-in" data-s="pay.upi.accounts.${k}.id" value="${esc(ac.id)}" placeholder="UPI ID  e.g. name@okhdfcbank"><button class="ib" data-act="delupi" data-i="${k}">Remove</button></div>`).join('');
    const bank = P.bank.accounts.map((b, k) => `<div class="panel" style="margin:10px 0"><label class="chk"><input type="radio" name="bankact" data-bankact="${k}" ${(P.bank.active || 0) === k ? 'checked' : ''}> Show this account to customers</label><div class="grid2">${i(`pay.bank.accounts.${k}.holder`, 'Account holder', b.holder)}${i(`pay.bank.accounts.${k}.acc`, 'Account number', b.acc)}${i(`pay.bank.accounts.${k}.ifsc`, 'IFSC', b.ifsc)}${i(`pay.bank.accounts.${k}.bank`, 'Bank & branch', b.bank)}</div><button class="ib" data-act="delbank" data-i="${k}">Remove account</button></div>`).join('');
    return `<h1 class="k-h2">Payment settings</h1><div class="note">Enable any combination. Customers see only enabled methods. <b>Turn off Test payment before going live.</b> Press <b>Save payment settings</b> at the bottom when done.</div>
    <div class="panel">${c('demo', 'Test payment (demo mode — records a paid test payment, no money)')}</div>
    <div class="panel" style="margin-top:16px"><h3>UPI / Google Pay QR</h3>${c('upi', 'Enable UPI / GPay QR')}${i('pay.upi.name', 'Payee name shown in the UPI app', P.upi.name)}
      <p class="hint" style="margin:12px 0 6px">Add one or more UPI IDs (Google Pay → Profile → Bank account → UPI ID, e.g. <b>8767939756@okhdfcbank</b>). Choose which one makes the QR. A wrong ID sends money to someone else — after saving, scan the test QR with a second phone and check the name shown.</p>
      ${upi}<button class="k-btn ghost sm" data-act="addupi">+ Add UPI ID</button>
      <div id="upiprev" style="margin-top:14px"></div></div>
    <div class="panel" style="margin-top:16px"><h3>Razorpay (cards, netbanking, UPI, wallets)</h3>${c('razorpay', 'Enable Razorpay')}<p class="hint">Keys are set on the server in the <code>.env</code> file (<code>RAZORPAY_KEY_ID</code>, <code>RAZORPAY_KEY_SECRET</code>), never typed here. Status: <b>${Store.db.flags.razorpay ? 'keys found' : 'no keys on server'}</b></p></div>
    <div class="panel" style="margin-top:16px"><h3>Bank transfer</h3>${c('bank', 'Enable bank transfer')}${bank}<button class="k-btn ghost sm" data-act="addbank">+ Add bank account</button></div>
    <div class="panel" style="margin-top:16px"><h3>Payment link</h3>${c('link', 'Enable payment link (Razorpay / Cashfree / Instamojo / PayU link)')}${i('pay.link.label', 'Button label', P.link.label)}${i('pay.link.url', 'Link URL', P.link.url, 'https://rzp.io/…')}</div>
    <div class="panel" style="margin-top:16px"><h3>WhatsApp / offline</h3>${c('wa', 'Enable "pay later via WhatsApp"')}${i('whatsapp', 'Your WhatsApp number (country code, no +)', S.whatsapp, '919876543210')}</div>
    <div class="panel" style="margin-top:16px"><label class="chk"><input type="checkbox" data-s="allowPendingPublish" ${S.allowPendingPublish ? 'checked' : ''}> Publish immediately when payment is pending verification</label><p class="hint">If off, invitations go live only after you mark the payment paid.</p></div>
    <button class="k-btn gold" data-act="savepay" style="margin-top:18px">Save payment settings</button>`;
  },
  assets() {
    const D = Store.db, list = D.uploads || [], bytes = list.reduce((s, x) => s + x.size, 0);
    return `<h1 class="k-h2">Uploaded assets</h1><p class="hint">${list.length} images · ${(bytes / 1048576).toFixed(1)} MB stored in <code>/uploads</code> on the server.</p><div class="gal-up" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr));margin-top:14px">${list.map(a => `<a href="${a.url}" target="_blank" style="background-image:url('${a.url}');aspect-ratio:1;background-size:cover;background-position:center;border:1px solid var(--k-line);display:block" title="${esc((D.users.find(u => u.id === a.userId) || {}).email || '')}"></a>`).join('') || '<div class="empty" style="grid-column:1/-1">No uploads yet.</div>'}</div><p class="hint" style="margin-top:14px">Built-in artwork: ${Object.keys(IMGDATA).length} illustrations in <code>static/img</code>.</p>`;
  },
  settings() {
    const S = Store.db.settings, i = (k, l, ph = '') => `<div class="fld"><label>${l}</label><input class="k-in" data-s="${k}" value="${esc(S[k] || '')}" placeholder="${esc(ph)}"></div>`;
    return `<h1 class="k-h2">Site & backup</h1><div class="panel">${i('brand', 'Brand name')}${i('tagline', 'Tagline')}${i('email', 'Support email')}${i('domain', 'Domain shown in links', 'kalyani.com')}${i('endpoint', 'Webhook URL (optional): receives RSVPs & publish events as JSON', 'https://script.google.com/…')}<button class="k-btn gold" data-act="savesite">Save</button></div>
    <h3 class="k-h3" style="margin:26px 0 10px">Database</h3><div class="panel"><p class="hint">All data is stored in the server database (<code>instance/omdesigns.db</code>). Copy that file to back it up.</p><button class="k-btn" data-act="bkex">Download JSON snapshot</button></div>
    <h3 class="k-h3" style="margin:26px 0 10px">Activity log</h3><div class="panel"><dl class="kv">${[...Store.db.log].reverse().slice(0, 25).map(l => `<dt>${new Date(l.t).toLocaleString('en-IN')}</dt><dd>${esc(l.type)} · ${esc(l.ref)}</dd>`).join('') || '<dt></dt><dd>No activity</dd>'}</dl></div>`;
  }
};
const ADMIN_BIND = {
  studio(root) { $('#studiobase', root).onchange = e => { if (e.target.value) openStudio(TPL[e.target.value]); }; },
  paysettings(root) {
    const draw = () => { const U = Store.db.settings.pay.upi, vpa = upiVpa(U), box = $('#upiprev', root); if (!box) return; if (!vpa) { box.innerHTML = '<div class="msgbox info">Enter a valid UPI ID for the selected account to generate the QR.</div>'; return; } const url = upiUrl(vpa, U.name, 0, 'OM Designs'); box.innerHTML = `<div class="gpay" id="gpcard"><div class="gh">OM Designs</div><div class="gs">Scan &amp; pay with any UPI app</div><div class="gq">${qrSvg(url, 5)}</div><div class="gv">${esc(vpa)}</div></div><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="k-btn sm" id="qrpng">Download QR (PNG)</button></div>`; $('#qrpng', box).onclick = () => downloadQr(url, vpa, U.name); };
    root.addEventListener('change', e => { const t = e.target, P = Store.db.settings.pay; if (t.dataset.upiact !== undefined) P.upi.active = +t.dataset.upiact; if (t.dataset.bankact !== undefined) P.bank.active = +t.dataset.bankact; if (t.dataset.s) { setDeep(Store.db.settings, t.dataset.s, fieldVal(t)); draw(); } }); draw();
  },
  templates(root) {
    root.addEventListener('change', e => { const tr = e.target.closest('[data-tid]'); if (!tr) return; const id = tr.dataset.tid, t = TPL[id], D = Store.db; const o = D.tplOverrides[id] = D.tplOverrides[id] || {};
      if (e.target.matches('[data-tn]')) { o.name = e.target.value.trim() || t.name; } if (e.target.matches('[data-tt]')) o.tier = e.target.value; if (e.target.matches('[data-tv]')) o.hidden = !e.target.checked;
      if (t.custom) { const c = D.customTemplates.find(x => x.id === id); if (c) { c.name = o.name || c.name; c.tier = o.tier || c.tier; } }
      Store.save(); applyTplDb(); toast('Saved'); });
  },
};
const applyFields = () => $$('[data-s]').forEach(el => setDeep(Store.db.settings, el.dataset.s, fieldVal(el)));
const fieldVal = el => el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value : el.value.trim();
function setDeep(o, path, v) { const ks = path.split('.'), l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; }
function downloadQr(url, vpa, name) {
  const svg = qrSvg(url, 10), img = new Image(), W = 720, H = 920;
  img.onload = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fffdf8'; x.fillRect(0, 0, W, H); x.strokeStyle = '#b8862f'; x.lineWidth = 6; x.strokeRect(18, 18, W - 36, H - 36);
    const lg = new Image(); lg.onload = () => { x.drawImage(lg, W / 2 - 70, 40, 140, 155); x.fillStyle = '#5b1424'; x.textAlign = 'center'; x.font = '600 34px Georgia,serif'; x.fillText('Scan & pay with any UPI app', W / 2, 245); x.fillStyle = '#fff'; x.fillRect(110, 280, 500, 500); x.drawImage(img, 130, 300, 460, 460); x.fillStyle = '#2a1218'; x.font = '500 30px Arial'; x.fillText(name, W / 2, 835); x.font = '24px Arial'; x.fillStyle = '#6b5456'; x.fillText(vpa, W / 2, 875); const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'OM-Designs-UPI-QR.png'; a.click(); };
    lg.src = LOGO_URI; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));
}
Object.assign(ACT, {
  newdesign() { openStudio(null); },
  newblank() { openStudio(null, null, true); },
  editdesign(a) { openStudio(TPL[a.dataset.id], a.dataset.id); },
  idl(a) { exportStandalone(invById(a.dataset.id)); },
  tcopy(a) { navigator.clipboard?.writeText(base() + 't/' + a.dataset.id); toast('Template link copied'); },
  tdl(a) { const t = TPL[a.dataset.id]; exportStandalone(null, { templateId: t.id, data: sampleData(t) }); },
  async ureset(a) { try { const r = await api('/api/admin/reset-link', { userId: a.dataset.id }); const u = Store.db.users.find(x => x.id === a.dataset.id) || {}; const wa = 'https://wa.me/' + String(u.phone || '').replace(/\D/g, '') + '?text=' + encodeURIComponent('OM Designs password reset link (valid 1 hour): ' + r.link); modal(`<h3 class="k-h3">Password reset link</h3><p class="hint">Send this to the customer. It works once and expires in 1 hour.</p><input class="k-in" readonly value="${esc(r.link)}" onclick="this.select()"><div style="display:flex;gap:10px;margin-top:14px"><button class="k-btn sm" onclick="navigator.clipboard.writeText('${esc(r.link)}');toast('Copied')">Copy</button>${u.phone ? `<a class="k-btn ghost sm" target="_blank" rel="noopener" href="${wa}">Send on WhatsApp</a>` : ''}</div>`); } catch (e) { toast(e.message); } },
  ucs(a) { const u = Store.db.users.find(x => x.id === a.dataset.id); u.active = u.active === false; if (u.active === false) Store.db.invitations.filter(i => i.userId === u.id && i.status === 'published').forEach(i => i.status = 'disabled'); Store.save(); route(); },
  async udel(a) { if (!await confirmBox('Delete this customer and all their invitations?', 'Delete')) return; const id = a.dataset.id, D = Store.db; const ids = D.invitations.filter(i => i.userId === id).map(i => i.id); D.invitations = D.invitations.filter(i => i.userId !== id); D.rsvps = D.rsvps.filter(r => !ids.includes(r.invId)); D.users = D.users.filter(u => u.id !== id); Store.save(); route(); },
  idis(a) { invById(a.dataset.id).status = 'disabled'; Store.save(); route(); },
  iena(a) { invById(a.dataset.id).status = 'published'; Store.save(); route(); },
  async idel(a) { if (!await confirmBox('Delete this invitation permanently?', 'Delete')) return; const D = Store.db; D.invitations = D.invitations.filter(i => i.id !== a.dataset.id); D.rsvps = D.rsvps.filter(r => r.invId !== a.dataset.id); Store.save(); route(); },
  tprev(a) { const t = TPL[a.dataset.id]; openPreview({ templateId: t.id, data: sampleData(t) }, { title: t.name }); },
  tdup(a) { const t = TPL[a.dataset.id], id = 'c-' + uid('t'); const c = Object.assign({}, JSON.parse(JSON.stringify(t)), { id, name: t.name + ' (custom)', custom: true }); delete c.hidden; Store.db.customTemplates.push(c); Store.save(); applyTplDb(); toast('Custom template created — rename it in the list'); route(); },
  async tdel(a) { if (!await confirmBox('Delete this custom template?', 'Delete')) return; const D = Store.db; D.customTemplates = D.customTemplates.filter(c => c.id !== a.dataset.id); Store.save(); applyTplDb(); route(); },
  savepk() { const S = Store.db.settings; $$('[data-pk]').forEach(el => { const p = S.packages[+el.dataset.pk]; $$('[data-f]', el).forEach(f => { const k = f.dataset.f, v = fieldVal(f); p[k] = k === 'features' ? f.value.split('\n').map(x => x.trim()).filter(Boolean) : v; }); }); Store.save(); toast('Pricing saved'); },
  savecp() { const S = Store.db.settings; S.coupons = $$('[data-cp]').map(el => { const o = {}; $$('[data-f]', el).forEach(f => o[f.dataset.f] = fieldVal(f)); return o; }).filter(c => c.code); Store.save(); toast('Coupons saved'); },
  cpadd() { Store.db.settings.coupons.push({ code: 'NEWCODE', pct: 10, on: true }); Store.save(); route(); },
  cpdel(a) { Store.db.settings.coupons.splice(+a.dataset.i, 1); Store.save(); route(); },
  addupi() { applyFields(); Store.db.settings.pay.upi.accounts.push({ label: '', id: '' }); Store.save(); route(); },
  delupi(a) { applyFields(); const U = Store.db.settings.pay.upi; U.accounts.splice(+a.dataset.i, 1); U.active = 0; Store.save(); route(); },
  addbank() { applyFields(); Store.db.settings.pay.bank.accounts.push({ holder: '', acc: '', ifsc: '', bank: '' }); Store.save(); route(); },
  delbank(a) { applyFields(); const B = Store.db.settings.pay.bank; if (B.accounts.length > 1) B.accounts.splice(+a.dataset.i, 1); B.active = 0; Store.save(); route(); },
  savepay() { $$('[data-s]').forEach(el => setDeep(Store.db.settings, el.dataset.s, fieldVal(el))); Store.save(); toast('Payment settings saved'); },
  savesite() { $$('[data-s]').forEach(el => setDeep(Store.db.settings, el.dataset.s, fieldVal(el))); Store.save(); toast('Saved'); },
  bkex() { download('omdesigns-snapshot-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(Store.db), 'application/json'); },
});


boot(pageAdmin);

/* ---------- design studio: build a new template with a live preview ---------- */
const HEROES = [['', 'None'], ['coupleA', 'Couple — standing'], ['coupleB', 'Couple — petals'], ['coupleArch', 'Couple — gold arch'], ['coupleC', 'Couple — close'], ['coupleD', 'Couple — diya'], ['mandapA', 'Mandap'], ['mandapB', 'Floral mandap'], ['banner', 'Garden banner'], ['arch', 'Arch frame'], ['circle', 'Circle frame'], ['hex', 'Hex frame'], ['leaf', 'Leaf frame'], ['mughal', 'Mughal frame'], ['oval', 'Oval frame'], ['round', 'Rounded frame'], ['scallop', 'Scallop frame']];
const PAGE_LIST = [['cover', 'Cover (first page)'], ['couple', 'Couple'], ['story', 'Our story'], ['events', 'Events'], ['venue', 'Venue & map'], ['countdown', 'Countdown'], ['gallery', 'Photo gallery'], ['thanks', 'Thank you']];
function blankDesign() {
  const pk = (arr, v) => arr.includes(v) ? v : arr[0];
  return { theme: 'modern', t: 'basic', lg: 'en', desc: 'A clean blank design', p: ['#ffffff', '#f7f4ee', '#2a2a2a', '#b08d3c', '#2a2a2a', '#ffffff'], ec: ['#d9c9a3', '#c9b88f', '#f7f4ee'], f: Object.keys(FONTSETS)[0], c: COVERS[0], fr: 'none', co: pk(ART.CORNER_KEYS, 'none'), m: pk(ART.MOTIF_KEYS, 'none'), bg: 'none', ev: EVLAYOUTS[0], st: 'line', cp: 'duo', sh: SHAPES[0], an: pk(ANIMS, 'none'), fx: pk(FXS, 'none'), en: ENVS[0], se: SEALS[0], h: '', bl: 'none', sky: pk(ART.SKY_KEYS, 'none'), dv: 'none', es: Object.keys(EVENT_SETS)[0], pages: ['cover', 'couple', 'events', 'venue', 'thanks'], imgs: {} };
}
function openStudio(base, editId, blank) {
  const c = JSON.parse(JSON.stringify(blank ? blankDesign() : (base || TPL['mr-peshwai']))); delete c.hidden; c.custom = true;
  if (!editId) { c.id = 'c-' + uid('t'); c.name = blank ? 'Blank design' : 'My new design'; c.desc = blank ? c.desc : ''; }
  c.pages = c.pages && c.pages.length ? c.pages : PAGE_LIST.map(x => x[0]); c.imgs = c.imgs || {};
  if (!c.ec || c.ec.length < 3) c.ec = [c.p[4], mix(c.p[4], '#000000', .35), c.p[1]];
  const sel = (label, key, opts) => `<div class="fld"><label>${label}</label><select class="k-sel" data-k="${key}">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(c[key]) === String(v) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select></div>`;
  const col = (arr, i, label) => `<label style="font-size:.7rem">${label}<input type="color" data-c="${arr}" data-i="${i}" value="${c[arr][i]}"></label>`;
  const m = modal(`<div class="pv-bar"><b>Design studio</b><span class="sp"></span><button class="k-btn ghost sm" data-r>Replay envelope</button><button class="k-btn gold sm" data-save>Save design</button><button class="k-btn sm" data-x>Close</button></div>
  <div class="ed" style="height:calc(100vh - 62px)"><aside class="ed-side" style="width:420px"><div class="ed-body" style="padding:18px">
  <div class="fld"><label>Design name</label><input class="k-in" data-k="name" value="${esc(c.name)}"></div>
  <div class="fld"><label>Short description</label><input class="k-in" data-k="desc" value="${esc(c.desc || '')}"></div>
  ${sel('Regional theme (gallery group)', 'theme', THEMES.map(t => [t.k, t.label]))}${sel('Package', 't', ['basic', 'premium', 'signature'])}${sel('Opens in language', 'lg', LANGS.map(l => [l.k, l.label]))}${sel('Default events', 'es', Object.keys(EVENT_SETS))}
  <h4>Pages (sections)</h4><p class="hint" style="margin:0 0 8px">Tick the pages this design has and reorder them. Untick everything except Cover for a one-page design.</p><div id="stpages"></div>
  <h4>Pictures</h4><p class="hint" style="margin:0 0 8px">Tap a picture to replace it with another from our library or your own upload (becomes the design's default).</p><div id="stimgs"></div>
  <h4>Colours</h4><div class="sw">${col('p', 0, 'Page')}${col('p', 1, 'Alt section')}${col('p', 2, 'Text')}${col('p', 3, 'Accent')}${col('p', 4, 'Headline')}${col('p', 5, 'Cards')}</div>
  <h4>Envelope colours</h4><div class="sw">${col('ec', 0, 'Flap')}${col('ec', 1, 'Body')}${col('ec', 2, 'Liner')}</div>
  <h4>Typography</h4>${sel('Font pairing', 'f', Object.keys(FONTSETS).map(k => [k, FONTSETS[k].label]))}
  <h4>Artwork</h4>${sel('Cover layout', 'c', COVERS)}${sel('Frame & border', 'fr', [...ART.EDGE_KEYS, 'floralimg', 'none'])}${sel('Corner ornament', 'co', ART.CORNER_KEYS)}${sel('Central motif', 'm', ART.MOTIF_KEYS)}${sel('Hero artwork', 'h', HEROES)}${sel('Photo shape', 'sh', SHAPES)}${sel('Skyline', 'sky', ART.SKY_KEYS)}${sel('Blessing symbol', 'bl', Object.entries(BLESSINGS).map(([k, v]) => [k, v.label]))}
  <h4>Background & layout</h4>${sel('Background pattern', 'bg', ['jali', 'dots', 'diamond', 'lotus', 'paisley', 'star', 'bandhani', 'kolam', 'wave', 'leaf', 'deco', 'none'])}${sel('Divider', 'dv', ['diamond', 'diya', 'dots', 'heart', 'lotus', 'paisley', 'star', 'none'])}${sel('Events layout', 'ev', EVLAYOUTS)}${sel('Story layout', 'st', ['line', 'alt', 'cards'])}${sel('Couple layout', 'cp', ['duo', 'overlap', 'stack'])}
  <h4>Motion</h4>${sel('Opening', 'en', ENVS)}${sel('Seal', 'se', SEALS)}${sel('Scroll animation', 'an', ANIMS)}${sel('Floating effect', 'fx', FXS)}
  </div></aside><section class="ed-prev"><div class="pv-stage mob"><iframe class="pv-frame" title="Preview"></iframe></div></section></div>`, 'full');
  const fr = $('iframe', m); let root;
  const drawPages = () => { const on = c.pages, off = PAGE_LIST.map(x => x[0]).filter(k => !on.includes(k)); $('#stpages', m).innerHTML = [...on, ...off].map(k => { const lab = PAGE_LIST.find(x => x[0] === k)[1], i = on.indexOf(k); return `<div class="acrow"><label class="chk" style="flex:1"><input type="checkbox" data-pg="${k}" ${i >= 0 ? 'checked' : ''} ${k === 'cover' ? 'disabled' : ''}> ${lab}</label>${i >= 0 && k !== 'cover' ? `<button class="ib" data-pgm="${k}" data-d="-1">↑</button><button class="ib" data-pgm="${k}" data-d="1">↓</button>` : ''}</div>`; }).join(''); };
  const IK = ['ganesh', 'kalash', 'tilak', 'coupleA', 'coupleB', 'coupleArch', 'mandapA', 'mandapB', 'banner', 'bouquet', 'marigold', 'haldiBowl', 'mehHands', 'sangDhol', 'baraatHorse', 'pathway', 'lantern', 'lotus'];
  const drawImgs = () => { $('#stimgs', m).innerHTML = `<div class="imggrid">${IK.map(k => `<button class="imgtile ${c.imgs[k] ? 'on' : ''}" data-ik="${k}" title="${k}"><img src="${img(k)}" alt="">${c.imgs[k] ? '<i>custom</i>' : ''}</button>`).join('')}</div>`; };
  m.addEventListener('click', e => {
    const pm = e.target.closest('[data-pgm]'); if (pm) { const k = pm.dataset.pgm, i = c.pages.indexOf(k), j = i + +pm.dataset.d; if (j >= 1 && j < c.pages.length) { [c.pages[i], c.pages[j]] = [c.pages[j], c.pages[i]]; drawPages(); redraw(); } return; }
    const ik = e.target.closest('[data-ik]'); if (ik) pickImage(ik.dataset.ik, v => { if (v && v !== ik.dataset.ik) c.imgs[ik.dataset.ik] = v; else delete c.imgs[ik.dataset.ik]; drawImgs(); redraw(); });
  });
  m.addEventListener('change', e => { const pg = e.target.dataset.pg; if (!pg) return; if (e.target.checked) { const order = PAGE_LIST.map(x => x[0]); c.pages.push(pg); const last = c.pages.pop(); let at = c.pages.findIndex(k => order.indexOf(k) > order.indexOf(last)); if (at < 0) at = c.pages.length; c.pages.splice(at, 0, last); } else c.pages = c.pages.filter(k => k !== pg); drawPages(); redraw(); });
  setTimeout(() => { drawPages(); drawImgs(); });
  const lum = x => { const n = parseInt(x.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const draw = env => { c.pal = c.p; c.tier = c.t; c.dark = lum(c.p[0]) < .35; TPL[c.id] = c; const doc = frameDoc(fr); root = doc.getElementById('root'); Inv.render(root, { templateId: c.id, data: sampleData(c, { lang: c.lg }) }, { envelope: !!env }); };
  draw(true);
  const redraw = debounce(() => draw(false), 250);
  m.addEventListener('input', e => { const t = e.target; if (t.dataset.k) { c[t.dataset.k] = t.value; redraw(); } else if (t.dataset.c) { c[t.dataset.c][+t.dataset.i] = t.value; redraw(); } });
  m.addEventListener('change', e => { const t = e.target; if (t.dataset.k) { c[t.dataset.k] = t.value; redraw(); } });
  $('[data-r]', m).onclick = () => draw(true); $('[data-x]', m).onclick = () => { if (!editId) delete TPL[c.id]; m.close(); };
  $('[data-save]', m).onclick = () => {
    if (!c.name.trim()) return toast('Please give the design a name');
    const D = Store.db, copy = JSON.parse(JSON.stringify(c)); copy.pal = copy.p; copy.tier = copy.t; copy.custom = true;
    const k = D.customTemplates.findIndex(x => x.id === copy.id); if (k >= 0) D.customTemplates[k] = copy; else D.customTemplates.push(copy);
    Store.save().then(() => { toast('Design saved — it is now live in the gallery'); setTimeout(() => location.reload(), 500); });
  };
}
