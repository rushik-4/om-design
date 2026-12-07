/* ===== OM Designs — shared front-end core: API store, layout, modals, previews ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const INR = n => '₹' + Number(n || 0).toLocaleString('en-IN');
const fdate = t => t ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const LOGO_URI = '/static/img/logo.webp';
const ADMIN_BASE = window.OM_ADMIN ? '/' + window.OM_ADMIN : null;
const DEFAULT_SETTINGS = () => ({
  brand: 'OM Designs', tagline: 'Create · Design · Impact', whatsapp: '', email: 'hello@omdesigns.example', domain: 'omdesigns.in', endpoint: '', allowPendingPublish: true,
  packages: [
    { id: 'basic', name: 'Basic', tier: 'basic', price: 599, pop: false, features: ['Selected invitation templates', 'Couple details & wedding events', 'Shareable invitation link', 'Envelope opening & scroll story', 'English, Marathi, Hindi & Gujarati'] },
    { id: 'premium', name: 'Premium', tier: 'premium', price: 999, pop: true, features: ['All premium templates', 'Custom photographs & gallery', 'Animated sections', 'Multiple events', 'Background music option'] },
    { id: 'signature', name: 'Signature', tier: 'signature', price: 1599, pop: false, features: ['Every Signature design', 'Advanced animations & illustrations', 'Custom design editing', 'Personalised URL', 'Priority support'] }
  ],
  coupons: [{ code: 'WELCOME10', pct: 10, on: true }],
  pay: {
    demo: { on: true, label: 'Test payment (demo mode)' },
    upi: { on: true, name: 'OM Designs', active: 0, accounts: [{ label: 'GPay 8767939756', id: '' }, { label: 'GPay 8767397562', id: '' }] },
    razorpay: { on: false, key: '' },
    bank: { on: false, active: 0, accounts: [{ holder: 'OM Designs', acc: '', ifsc: '', bank: '' }] },
    link: { on: false, label: 'Pay by card (payment link)', url: '' },
    wa: { on: true }
  }
});

/* ---- API-backed store: the SQLite database on the server is the single source of truth ---- */
const api = async (url, body) => {
  const r = await fetch(url, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch (e) { }
  if (!r.ok) throw new Error(j.error || ('Request failed (' + r.status + ')'));
  return j;
};
function normPay(P) {
  const U = P.upi; U.accounts = (U.accounts || []).map(a => a.id !== undefined ? a : { label: a.num ? 'GPay ' + a.num : '', id: a.handle ? a.num + '@' + a.handle : '' });
  if (U.id) { U.accounts.unshift({ label: 'UPI', id: U.id }); U.id = ''; U.active = 0; }
  const B = P.bank; if (!B.accounts) { B.accounts = [{ holder: B.holder || '', acc: B.acc || '', ifsc: B.ifsc || '', bank: B.bank || '' }]; delete B.holder; delete B.acc; delete B.ifsc; delete B.bank; }
  B.active = B.active || 0;
}
const Store = {
  db: null, _snap: null, _chain: Promise.resolve(),
  async load() {
    const s = await api('/api/state'); const d = DEFAULT_SETTINGS();
    const st = Object.assign(d, s.settings || {}); st.pay = Object.assign(d.pay, (s.settings || {}).pay || {}); normPay(st.pay);
    this.db = { users: s.users, session: s.user ? s.user.id : null, invitations: s.invitations, rsvps: [], payments: s.payments, log: s.log, uploads: s.uploads, messages: s.messages || [], customTemplates: s.customTemplates, tplOverrides: s.tplOverrides, settings: st, flags: s.flags, seq: Date.now() };
    this._snap = this.fp(); return this.db;
  },
  fp() { const d = this.db, m = a => Object.fromEntries(a.map(x => [x.id, JSON.stringify(x)])); return { inv: m(d.invitations), pay: m(d.payments), usr: m(d.users), tpl: m(d.customTemplates), set: JSON.stringify(d.settings), ov: JSON.stringify(d.tplOverrides) }; },
  save() {
    const d = this.db, now = this.fp(), old = this._snap, adm = (this.me() || {}).role === 'admin';
    const diff = (k, arr) => arr.filter(x => old[k][x.id] !== now[k][x.id]);
    const gone = k => Object.keys(old[k]).filter(id => !(id in now[k]));
    const body = { upserts: { invitations: diff('inv', d.invitations), payments: diff('pay', d.payments), users: adm ? diff('usr', d.users) : [], customTemplates: adm ? diff('tpl', d.customTemplates) : [] }, deletes: { invitations: gone('inv'), customTemplates: adm ? gone('tpl') : [], users: adm ? gone('usr') : [] }, settings: adm && old.set !== now.set ? d.settings : null, tplOverrides: adm && old.ov !== now.ov ? d.tplOverrides : null };
    if (!body.upserts.invitations.length && !body.upserts.payments.length && !body.upserts.users.length && !body.upserts.customTemplates.length && !body.deletes.invitations.length && !body.deletes.customTemplates.length && !body.deletes.users.length && body.settings === null && body.tplOverrides === null) return this._chain;
    this._snap = now;
    const txt = JSON.stringify(body);
    this._chain = this._chain.then(() => fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', keepalive: txt.length < 60000, body: txt })).then(async r => {
      const j = await r.json().catch(() => ({})); if (!r.ok) { toast(j.error || 'Could not save'); return; }
      (j.errors || []).forEach(e => toast(e));
      (j.invitations || []).forEach(f => { const i = d.invitations.find(x => x.id === f.id); if (i) { Object.assign(i, f); this._snap.inv[i.id] = JSON.stringify(i); } });
      if (this.onSaved) this.onSaved(j);
    }).catch(() => toast('Connection problem — changes will retry on your next action.'));
    return this._chain;
  },
  flush() { return this._chain; },
  me() { return this.db.users.find(u => u.id === this.db.session); },
  log() { }
};
const go = url => { Store.flush().then(() => { location.href = url; }); };
const route = () => { Store.flush().then(() => location.reload()); };
window.addEventListener('pagehide', () => { if (Store.db) Store.save(); });
async function boot(fn) {
  try { await Store.load(); applyTplDb(); await fn(); }
  catch (e) { console.error(e); document.body.innerHTML = '<div style="padding:60px 20px;text-align:center;font-family:sans-serif"><h2>Something went wrong</h2><p>' + esc(e.message) + '</p><a href="/">Home</a></div>'; }
}
function applyTplDb() {
  const d = Store.db; TEMPLATES.length = TEMPLATES.filter(t => !t.custom).length;
  [...TEMPLATES].forEach(t => delete t.hidden);
  d.customTemplates.forEach(c => { if (!TPL[c.id] || TPL[c.id].custom) { if (!TEMPLATES.find(x => x.id === c.id)) TEMPLATES.push(c); } });
  TEMPLATES.forEach(t => { TPL[t.id] = t; const o = d.tplOverrides[t.id]; if (o) { if (o.name) t.name = o.name; if (o.tier) t.tier = o.tier; t.hidden = !!o.hidden; } });
}
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); };
function modal(html, cls = '') { const m = document.createElement('div'); m.className = 'modal ' + cls; m.innerHTML = `<div class="box">${cls.includes('full') ? '' : '<button class="x" aria-label="Close">×</button>'}${html}</div>`; document.body.appendChild(m); const close = () => { m.remove(); if (m.onclose) m.onclose(); }; m.addEventListener('mousedown', e => { if (e.target === m && !cls.includes('full')) close(); }); const x = $('.x', m); if (x) x.onclick = close; m.close = close; return m; }
const confirmBox = (msg, ok = 'Confirm') => new Promise(res => { const m = modal(`<h3 class="k-h3">${esc(msg)}</h3><div style="display:flex;gap:10px;margin-top:20px;justify-content:flex-end"><button class="k-btn ghost" data-n>Cancel</button><button class="k-btn bad" data-y>${esc(ok)}</button></div>`); $('[data-n]', m).onclick = () => { m.close(); res(false); }; $('[data-y]', m).onclick = () => { m.close(); res(true); }; });
const me = () => Store.db.users.find(u => u.id === Store.db.session);
const myInvs = () => Store.db.invitations.filter(i => i.userId === Store.db.session);
const invById = id => Store.db.invitations.find(i => i.id === id);
const pkgOf = id => Store.db.settings.packages.find(p => p.id === id);
const visibleTpls = () => TEMPLATES.filter(t => !t.hidden);
const base = () => location.origin + '/';
const linkFor = inv => base() + 'i/' + inv.slug;
/* ----- thumbnails ----- */
function thumbHTML(tplId, over) { return `<div class="tw" data-tid="${tplId}"></div>`; }
const thumbIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { thumbIO.unobserve(e.target); mountThumb(e.target); } }), { rootMargin: '300px' });
function mountThumb(w) {
  const t = TPL[w.dataset.tid]; if (!t) return;
  const inner = document.createElement('div'); w.appendChild(inner);
  Inv.render(inner, { templateId: t.id, data: sampleData(t, w.dataset.lang ? { lang: w.dataset.lang } : {}) }, { thumb: true });
  const fit = () => { const s = w.clientWidth / 390; inner.style.setProperty('--s', s); }; fit(); new ResizeObserver(fit).observe(w);
}
const hydrateThumbs = (root = document) => $$('.tw[data-tid]:not([data-m])', root).forEach(w => { w.dataset.m = 1; thumbIO.observe(w); });
function pricingGrid(pk, cta = true) {
  return `<div class="price-grid">${pk.map(p => `<div class="pcard ${p.pop ? 'pop' : ''}"><h3>${esc(p.name)}</h3><div class="amt">${INR(p.price)}<small> / invitation</small></div><ul>${p.features.map(f => `<li>${esc(f)}</li>`).join('')}</ul>${cta ? `<a class="k-btn ${p.pop ? 'gold' : ''}" href="/checkout/plan?pkg=${p.id}">Choose ${esc(p.name)} — ${INR(p.price)}</a>` : ''}</div>`).join('')}</div>`;
}
const autoSlug = inv => { const n = names(inv, 'en'); return slugify(rs(inv.data.bride.name, 'en') + '-' + rs(inv.data.groom.name, 'en')) || 'our-wedding'; };
function reqRank(inv) {
  const d = inv.data; let r = TIER_RANK[TPL[inv.templateId].tier] || 1; const why = [[r, 'Template "' + TPL[inv.templateId].name + '" is ' + TPL[inv.templateId].tier]];
  if (d.music.on) { r = Math.max(r, 2); why.push([2, 'Background music']); }
  if (inv.slug && inv.slug !== autoSlug(inv) && inv.status !== 'published') { r = 3; why.push([3, 'Personalised URL']); }
  return { rank: r, why };
}
const TIERS = ['', 'basic', 'premium', 'signature'];
function rankOf(uid) { const ow = Store.db.users.find(u => u.id === uid); if (ow && ow.role === 'admin') return 3; return Math.max(0, ...Store.db.payments.filter(p => p.userId === uid && p.status === 'paid').map(p => TIER_RANK[p.tier] || 0)); }
function paidRank(inv) { return rankOf(inv.userId); }
/* the customer's package: highest ACCEPTED payment decides what they may edit; a pending payment keeps everything locked */
function myPlan() {
  const u = me(); if (!u) return { rank: 0, paid: null, pending: null, admin: false };
  if (u.role === 'admin') return { rank: 3, paid: null, pending: null, admin: true };
  const ps = Store.db.payments.filter(p => p.userId === u.id); let best = null;
  ps.filter(p => p.status === 'paid').forEach(p => { if (!best || TIER_RANK[p.tier] > TIER_RANK[best.tier]) best = p; });
  const pending = ps.filter(p => p.status === 'pending').sort((a, b) => b.t - a.t)[0] || null;
  return { rank: best ? TIER_RANK[best.tier] : 0, paid: best, pending, admin: false };
}
const pkgOfTier = tier => Store.db.settings.packages.find(p => p.tier === tier);
/* what the "Use design" button should do for a given design */
function useState(t) {
  const pl = myPlan(), need = TIER_RANK[t.tier];
  if (pl.rank >= need) return { ok: 1, label: 'Use design' };
  if (!me()) return { ok: 0, label: 'Choose a plan', href: '/pricing' };
  if (pl.pending && pl.rank === 0) return { ok: 0, label: 'Awaiting approval', href: '/my-plan', wait: 1 };
  const pk = pkgOfTier(t.tier); return pl.rank ? { ok: 0, label: 'Upgrade to ' + (pk ? pk.name : t.tier), href: '/checkout/plan?pkg=' + (pk ? pk.id : '') } : { ok: 0, label: 'Choose a plan', href: '/pricing' };
}
function layout(content, active) {
  const u = me();
  const nav = [['/', 'Home'], ['/templates', 'Designs'], ['/pricing', 'Pricing'], ['/contact', 'Contact']].map(([h, l]) => `<a href="${h}" class="${active === h ? 'on' : ''}">${l}</a>`).join('') + (u ? `<a href="/my-plan" class="${active === 'plan' ? 'on' : ''}">My plan</a><a href="/dashboard" class="${active === 'dash' ? 'on' : ''}">My invitations</a><a href="/logout">Logout</a>` : `<a href="/login">Login</a>`) + `<a class="k-btn sm" href="/${'templates'}" style="margin-left:6px">Browse designs</a>`;
  return `<header class="k-head"><div class="k-wrap"><a class="k-logo" href="/"><img class="k-logoimg" src="${LOGO_URI}" alt="OM Designs"></a><button class="k-burger" data-act="burger" aria-label="Menu">☰</button><nav class="k-nav">${nav}</nav></div></header><main>${content}</main>
  <footer class="k-foot"><div class="k-wrap"><div class="cols"><div><a class="k-logo" href="/"><img class="k-logoimg" src="${LOGO_URI}" alt="OM Designs"></a><p style="max-width:34ch;opacity:.8;margin-top:14px;font-family:var(--f-d);font-size:1.2rem">Create · Design · Impact</p></div><div><h4>Explore</h4><ul><li><a href="/templates">All designs</a></li><li><a href="/pricing">Pricing</a></li><li><a href="/templates?t=marathi">Marathi</a></li><li><a href="/templates?t=punjabi">Punjabi</a></li></ul></div><div><h4>Traditions</h4><ul><li><a href="/templates?t=rajasthani">Rajasthani</a></li><li><a href="/templates?t=gujarati">Gujarati</a></li><li><a href="/templates?t=south">South Indian</a></li><li><a href="/templates?t=bengali">Bengali</a></li></ul></div><div><h4>Account</h4><ul><li><a href="/login">Login</a></li><li><a href="/register">Register</a></li><li><a href="/dashboard">Dashboard</a></li></ul></div></div><p style="margin-top:36px;font-size:.75rem;opacity:.6">© ${new Date().getFullYear()} OM Designs. Create · Design · Impact.</p></div></footer>`;
}
function panelShell(kind, active, content) {
  const u = me(), adm = kind === 'admin';
  const items = adm ? ADM_TABS.map(([k, l]) => [ADMIN_BASE + '/' + k, l, k]) : [['/my-plan', 'My plan', 'plan'], ['/dashboard', 'My invitations', 'inv'], ['/dashboard/payments', 'Payments', 'pay'], ['/templates', 'Browse designs', 'tpl'], ['/pricing', 'Pricing', 'price']];
  document.body.className = 'pnlpage ' + kind;
  $('#app').innerHTML = `<div class="pnl ${kind}"><aside class="pnl-side"><a class="pnl-logo" href="${adm ? ADMIN_BASE : '/dashboard'}"><img src="${LOGO_URI}" alt="OM Designs"></a><span class="pnl-tag">${adm ? 'Admin panel' : 'My account'}</span><nav>${items.map(([h, l, k]) => `<a href="${h}" class="${k === active ? 'on' : ''}">${l}</a>`).join('')}</nav><div class="pnl-foot"><b>${esc(u.name)}</b><span>${esc(u.email)}</span><a href="/logout">Logout</a>${adm ? '' : '<a href="/">← Website</a>'}</div></aside><main class="pnl-main">${content}</main></div>`;
  hydrateThumbs(); window.scrollTo(0, 0);
}
function bareView(html) { document.body.className = 'bare'; $('#app').innerHTML = `<div class="bare-in"><a class="k-logo" href="/"><img class="k-logoimg" style="height:90px" src="${LOGO_URI}" alt="OM Designs"></a>${html}</div>`; }
function view(html, active) { document.body.className = ''; $('#app').innerHTML = layout(html, active); hydrateThumbs(); window.scrollTo(0, 0); }
function notFound(msg) { view(`<div class="k-wrap" style="text-align:center;padding:100px 0"><p class="k-eye">Not found</p><h1 class="k-h2" style="margin:10px 0">${esc(msg)}</h1><a class="k-btn" href="/">Back to OM Designs</a></div>`); }
function frameDoc(iframe) {
  const doc = iframe.contentDocument; const font = ($('link[href*="fonts.googleapis.com/css2"]') || {}).href || '';
  doc.open(); doc.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${font ? `<link rel="stylesheet" href="${font}">` : ''}<link rel="stylesheet" href="/static/css/inv.css"><style>html,body{margin:0;background:#000}</style></head><body><div id="root"></div></body></html>`); doc.close(); Inv.ensureDefs(doc); return doc;
}
function openPreview(inv, opts = {}) {
  const m = modal(`<div class="pv-bar"><b>${esc(opts.title || 'Preview')}</b><span class="sp"></span><div class="seg" data-seg="dev"><button data-d="mob" class="on">Mobile</button><button data-d="desk">Desktop</button></div><button class="k-btn ghost sm" data-r>Replay envelope</button>${opts.use ? `<button class="k-btn ghost sm" data-cl>Copy link</button><button class="k-btn gold sm" data-use>Use this design</button>` : ''}<button class="k-btn sm" data-x>Close</button></div><div class="pv-stage mob"><iframe class="pv-frame" title="Preview"></iframe></div>`, 'full');
  const fr = $('iframe', m), stage = $('.pv-stage', m); let doc = frameDoc(fr), root = doc.getElementById('root');
  const mount = () => { doc = frameDoc(fr); root = doc.getElementById('root'); Inv.render(root, inv, { envelope: true, shareUrl: opts.shareUrl }); };
  mount();
  $$('[data-seg=dev] button', m).forEach(b => b.onclick = () => { $$('[data-seg=dev] button', m).forEach(x => x.classList.toggle('on', x === b)); stage.classList.toggle('mob', b.dataset.d === 'mob'); });
  $('[data-r]', m).onclick = mount; $('[data-x]', m).onclick = () => { Music.stop(); m.close(); };
  if (opts.use) $('[data-cl]', m).onclick = () => { navigator.clipboard?.writeText(base() + 't/' + opts.use); toast('Design link copied'); };
  if (opts.use) $('[data-use]', m).onclick = () => { Music.stop(); m.close(); startInvitation(opts.use); };
  return m;
}
const ACT = {
  burger() { $('.k-nav').classList.toggle('open'); },
  theme(a) { const p = new URLSearchParams(location.search); p.set('t', a.dataset.k); p.delete('preview'); location.href = '/templates?' + p; },
  preview(a) { const t = TPL[a.dataset.id]; openPreview({ templateId: t.id, data: sampleData(t) }, { title: t.name, use: t.id }); },
  use(a) { startInvitation(a.dataset.id); },
  tlink(a) { const u = base() + 't/' + a.dataset.id; navigator.clipboard?.writeText(u); toast('Design link copied'); }
};
document.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a && ACT[a.dataset.act]) { e.preventDefault(); ACT[a.dataset.act](a, e); } });
function startInvitation(tid) {
  if (!me()) { toast('Create a free account and choose a plan to start designing.'); setTimeout(() => location.href = '/register?next=' + encodeURIComponent('/pricing'), 700); return; }
  const s = useState(TPL[tid]); if (!s.ok) { toast(s.wait ? 'Your payment is awaiting approval. You can preview designs until it is accepted.' : 'Please choose a plan that includes this design first.'); setTimeout(() => location.href = s.href, 900); return; }
  location.href = '/new/' + tid;
}
function createInvitation(tid) {
  const t = TPL[tid]; const inv = { id: 'inv' + (Store.db.seq++).toString(36) + uid(''), userId: Store.db.session, templateId: tid, slug: '', status: 'draft', tier: null, data: sampleData(t), created: Date.now(), updated: Date.now(), views: 0 };
  Store.db.invitations.push(inv); Store.save(); return inv;
}
function statusBadge(inv) { return inv.status === 'published' ? '<span class="badge ok">Live</span>' : inv.status === 'disabled' ? '<span class="badge bad">Disabled</span>' : '<span class="badge warn">Draft</span>'; }
function csv(rows) { return rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n'); }
function download(name, text, type = 'text/csv') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
function effective(inv) { // apply package limits to what guests see
  const d = JSON.parse(JSON.stringify(inv.data)), rank = TIER_RANK[inv.tier || 'basic'] || 1;
  if (rank < 2) { d.rsvp.on = false; d.music.on = false; }
  const c = Object.assign({}, inv, { data: d, _adv: rank >= 3 }); return c;
}
function publicShell(inv, extra = {}) {
  document.body.className = 'pub'; const app = $('#app'); app.innerHTML = '<div id="kdefs"></div><div id="root"></div>'; $('#kdefs').innerHTML = ART.DEFS;
  const n = names(inv, inv.data.lang);
  document.title = `${n.b} & ${n.g} — Wedding Invitation`;
  const eff = effective(inv);
  Inv.render($('#root'), eff, { envelope: true, shareUrl: location.href, onRsvp: r => saveRsvp(inv, r), onLang: l => { } });
  window.scrollTo(0, 0);
}
async function exportStandalone(inv, tpl) {
  try {
    const r = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(tpl ? { template: tpl } : { invId: inv.id }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); return toast(j.error || 'Export failed'); }
    const b = await r.blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b);
    const cd = r.headers.get('Content-Disposition') || ''; a.download = (cd.match(/filename="([^"]+)"/) || [0, 'invitation.html'])[1]; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { toast('Export failed'); }
}
function paymentsTable(list, admin) {
  if (!list.length) return '<div class="empty">No payments yet.</div>';
  return `<div class="tblw"><table class="tbl"><tr><th>Receipt</th><th>Date</th>${admin ? '<th>Customer</th>' : ''}<th>Invitation</th><th>Package</th><th>Method</th><th>Amount</th><th>Status</th><th>Ref</th><th></th></tr>${[...list].reverse().map(p => { const inv = invById(p.invId), u = Store.db.users.find(x => x.id === p.userId) || {}; return `<tr><td>${esc(p.no)}</td><td>${fdate(p.t)}</td>${admin ? `<td>${esc(u.name)}<br><small>${esc(u.email)}</small></td>` : ''}<td>${inv ? esc(inv.slug || autoSlug(inv)) : p.invId ? '—' : 'Package purchase'}</td><td><b>${esc(p.pkgName)}</b></td><td>${esc(p.method)}${p.test ? ' <small>(test)</small>' : ''}</td><td>${INR(p.amount)}</td><td><span class="badge ${p.status === 'paid' ? 'ok' : p.status === 'pending' ? 'warn' : 'bad'}">${p.status}</span></td><td><small>${esc(p.ref)}</small></td><td style="white-space:nowrap"><a class="ib" href="/receipt/${p.id}">Receipt</a>${admin && p.status !== 'paid' && p.status !== 'refunded' ? ` <button class="ib" data-act="pay" data-s="paid" data-id="${p.id}">Mark paid</button>` : ''}${admin && p.status === 'pending' ? ` <button class="ib" data-act="pay" data-s="failed" data-id="${p.id}">Reject</button>` : ''}${admin && p.status === 'paid' ? ` <button class="ib" data-act="pay" data-s="refunded" data-id="${p.id}">Refund</button>` : ''}</td></tr>`; }).join('')}</table></div>`;
}
ACT.pay = a => { const p = Store.db.payments.find(x => x.id === a.dataset.id); p.status = a.dataset.s; const inv = invById(p.invId); if (inv && (p.status === 'failed' || p.status === 'refunded')) { const still = Store.db.payments.some(x => x.invId === inv.id && x !== p && (x.status === 'paid' || x.status === 'pending')); if (!still && inv.status === 'published') inv.status = 'disabled'; } if (inv && p.status === 'paid' && inv.status === 'disabled') inv.status = 'published'; Store.save(); toast('Payment ' + p.status); route(); };
const tcard = t => `<article class="tcard"><span class="badge ${t.tier}">${t.tier}</span><div data-act="preview" data-id="${t.id}">${thumbHTML(t.id)}</div><div class="meta"><span class="th">${(THEMES.find(x => x.k === t.theme) || {}).label || ''}</span><h3>${esc(t.name)}</h3><p>${esc(t.desc || '')}</p><div class="acts"><button class="k-btn ghost sm" data-act="preview" data-id="${t.id}">Preview</button>${(() => { const s = useState(t); return s.ok ? `<button class="k-btn sm" data-act="use" data-id="${t.id}">Use design</button>` : `<a class="k-btn sm ${s.wait ? 'ghost' : 'lockbtn'}" href="${s.href}">🔒 ${s.label}</a>`; })()}</div></div></article>`;
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };

function finishPublish(inv, rank) {
  inv.tier = TIERS[Math.max(rank, TIER_RANK[inv.tier] || 0)]; inv.status = 'published'; inv.publishedAt = inv.publishedAt || Date.now();
  Store.save(); toast('Published! Your invitation is live.');
}

async function readImage(file, max = 900, q = .8) {
  const d = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q)); }; im.onerror = rej; im.src = fr.result; }; fr.onerror = rej; fr.readAsDataURL(file); });
  return (await api('/api/upload', { data: d })).url;   // stored on the server, the invitation keeps only the URL
}

/* modal: choose one of our pictures or upload your own; cb(value) gets a library key or an uploaded URL ('' = original) */
function pickImage(k, cb) {
  const keys = Object.keys(IMGDATA).filter(x => x !== 'logo');
  const m = modal(`<h3 class="k-h3">Replace “${esc(k)}”</h3><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><label class="k-btn gold sm" style="cursor:pointer">Upload your own photo<input type="file" accept="image/*" hidden id="imgup"></label><button class="k-btn ghost sm" id="imgrs">Use original</button></div><p class="hint">Or choose from our pictures:</p><div class="imggrid lib">${keys.map(x => `<button class="imgtile" data-lib="${x}" title="${x}"><img loading="lazy" src="${IMGDATA[x]}" alt=""></button>`).join('')}</div>`);
  m.addEventListener('click', e => { const b = e.target.closest('[data-lib]'); if (b) { cb(b.dataset.lib); m.close(); } });
  $('#imgrs', m).onclick = () => { cb(''); m.close(); };
  $('#imgup', m).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { cb(await readImage(f, 1000, .85)); m.close(); } catch (er) { toast('Upload failed'); } };
}

const upiVpa = U => { const a = (U.accounts || [])[U.active || 0]; return a && /^[\w.\-]+@[\w.\-]+$/.test(a.id || '') ? a.id : ''; };
const upiUrl = (vpa, name, amt, note) => `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(name)}${amt ? '&am=' + Number(amt).toFixed(2) : ''}&cu=INR${note ? '&tn=' + encodeURIComponent(note) : ''}`;
const qrSvg = (txt, cell = 4) => { try { const q = qrcode(0, 'M'); q.addData(txt); q.make(); return q.createSvgTag({ cellSize: cell, margin: 0, scalable: true }); } catch (e) { return ''; } };

const tierLabel = t => (pkgOfTier(t) || {}).name || t;
