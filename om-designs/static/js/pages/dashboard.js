function pageDashboard() {
  const sub = location.pathname.split('/')[2];
  const u = me(); if (!u) { location.href = '/login'; return; }
  const list = myInvs().sort((a, b) => b.updated - a.updated);
  const n = x => names(x, 'en');
  if (sub === 'payments') return panelShell('user', 'pay', `<div class="dash"><div class="top"><div><p class="k-eye">Welcome, ${esc(u.name)}</p><h1 class="k-h2" style="margin-top:6px">My payments</h1></div></div>${paymentsTable(Store.db.payments.filter(p => p.userId === u.id), false)}</div>`);
  panelShell('user', sub === 'payments' ? 'pay' : 'inv', `<div class="dash"><div class="top"><div><p class="k-eye">Welcome, ${esc(u.name)}</p><h1 class="k-h2" style="margin-top:6px">My invitations</h1></div><a class="k-btn gold" href="/templates">+ New invitation</a></div>
  ${list.length ? `<div class="icards">${list.map(i => `<div class="icard">${thumbHTML(i.templateId)}<div class="meta"><div>${statusBadge(i)} <span class="badge ${TPL[i.templateId]?.tier}">${i.tier || 'unpaid'}</span></div><h3>${esc(n(i).b)} &amp; ${esc(n(i).g)}</h3><span class="hint">${esc(TPL[i.templateId]?.name || '')} · edited ${fdate(i.updated)}</span>${i.status !== 'draft' ? `<span class="hint">👁 ${i.views || 0} views</span>` : ''}<div class="row"><a class="k-btn sm" href="/edit/${i.id}">Edit</a>${i.status === 'published' ? `<a class="k-btn ghost sm" href="/i/${i.slug}" target="_blank">Open</a><button class="k-btn ghost sm" data-act="copy" data-id="${i.id}">Copy link</button>` : `<a class="k-btn ghost sm" href="/edit/${i.id}?tab=publish">Publish</a>`}<button class="k-btn ghost sm bad" style="color:var(--k-bad)" data-act="delinv" data-id="${i.id}">Delete</button></div></div></div>`).join('')}</div>` : `<div class="empty"><p class="k-lead">You have no invitations yet.</p><a class="k-btn gold" href="/templates">Choose a design</a></div>`}</div>`);
}
Object.assign(ACT, {
  copy(a) { const i = invById(a.dataset.id); navigator.clipboard?.writeText(linkFor(i)); toast('Link copied'); },
  async delinv(a) { if (await confirmBox('Delete this invitation permanently?', 'Delete')) { Store.db.invitations = Store.db.invitations.filter(i => i.id !== a.dataset.id); Store.save(); route(); } }
});
boot(pageDashboard);
