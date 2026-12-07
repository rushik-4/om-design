function pageMyPlan() {
  const u = me(); if (!u) { location.href = '/login?next=/my-plan'; return; }
  const pl = myPlan(), S = Store.db.settings, tpls = visibleTpls();
  const cur = pl.paid ? pkgOfTier(pl.paid.tier) : null, next = pl.rank < 3 ? S.packages.find(p => TIER_RANK[p.tier] === pl.rank + 1) : null;
  const inc = r => `${tpls.filter(t => TIER_RANK[t.tier] <= r).length} designs · ${ENV_DESIGNS.filter(e => TIER_RANK[e.t] <= r).length} envelope styles`;
  const mine = Store.db.payments.filter(p => p.userId === u.id).sort((a, b) => b.t - a.t);
  const badge = p => `<span class="badge ${p.status === 'paid' ? 'ok' : p.status === 'pending' ? 'warn' : 'bad'}">${p.status === 'paid' ? 'accepted' : p.status}</span>`;
  const body = `<div class="dash"><div class="top"><div><p class="k-eye">My account</p><h1 class="k-h2" style="margin-top:6px">My plan</h1></div></div>
  <div class="planhero ${pl.rank ? 't' + pl.rank : ''}">
    <div><p class="k-eye" style="color:inherit;opacity:.75">Current package</p><h2>${u.role === 'admin' ? 'Admin — everything free' : cur ? esc(cur.name) : pl.pending ? 'Waiting for approval' : 'No package yet'}</h2>
    <p>${u.role === 'admin' ? '' : cur ? `${INR(pl.paid.amount)} · accepted ${fdate(pl.paid.t)} · ${esc(pl.paid.no)}<br>${inc(pl.rank)}` : pl.pending ? `You selected <b>${esc(pl.pending.pkgName)}</b> (${INR(pl.pending.amount)}), payment ${esc(pl.pending.no || '')} via ${esc(pl.pending.method)}. Editing opens once OM Designs accepts it.` : 'Choose a package to unlock editing. Previewing every design is free.'}</p></div>
    <div class="acts">${pl.pending && !pl.rank ? '<span class="badge warn">Pending approval</span>' : ''}${next ? `<a class="k-btn gold" href="/checkout/plan?pkg=${next.id}">${pl.rank ? 'Upgrade to' : 'Choose'} ${esc(next.name)} · ${INR(next.price)}</a>` : ''}<a class="k-btn ghost light" href="/templates">Browse designs</a></div></div>
  ${pl.pending && pl.rank ? `<div class="msgbox info" style="margin-top:16px">Your upgrade to <b>${esc(pl.pending.pkgName)}</b> (${INR(pl.pending.amount)}) is awaiting approval. Your current package keeps working meanwhile.</div>` : ''}
  <div class="grid2" style="margin-top:22px"><div class="panel"><h3>Profile</h3><dl class="kv"><dt>Name</dt><dd>${esc(u.name)}</dd><dt>Email</dt><dd>${esc(u.email)}</dd><dt>Phone</dt><dd>${esc(u.phone || '—')}</dd><dt>Member since</dt><dd>${fdate(u.created)}</dd><dt>Package</dt><dd>${u.role === 'admin' ? 'Admin' : cur ? esc(cur.name) : '—'}</dd></dl></div>
  <div class="panel"><h3>What each package includes</h3><dl class="kv">${S.packages.map(p => `<dt>${esc(p.name)} ${INR(p.price)}</dt><dd>${inc(TIER_RANK[p.tier])}${pl.rank >= TIER_RANK[p.tier] ? ' ✓' : ''}</dd>`).join('')}</dl><a href="/pricing" class="hint">Compare in detail →</a></div></div>
  <h3 class="k-h3" style="margin:26px 0 10px">My payments</h3>${mine.length ? `<div class="panel" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>No.</th><th>Date</th><th>Package</th><th>Amount</th><th>Method</th><th>Status</th><th></th></tr></thead><tbody>${mine.map(p => `<tr><td>${esc(p.no)}</td><td>${fdate(p.t)}</td><td>${esc(p.pkgName)}</td><td>${INR(p.amount)}</td><td>${esc(p.method)}</td><td>${badge(p)}</td><td><a href="/receipt/${p.id}">Receipt</a></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No payments yet.</div>'}</div>`;
  panelShell('user', 'plan', body);
}
boot(pageMyPlan);
