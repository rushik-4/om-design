function loadScript(src) { return new Promise((res, rej) => { if ($(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); }); }
function priceFor(pkg, coupon) { const c = coupon && Store.db.settings.coupons.find(x => x.on && x.code.toLowerCase() === coupon.trim().toLowerCase()); const disc = c ? Math.round(pkg.price * c.pct / 100) : 0; return { base: pkg.price, disc, total: pkg.price - disc, coupon: c ? c.code : '' }; }
function makePayment(inv, pkg, method, status, ref, pr, extra = {}) {
  const p = Object.assign({ id: 'pay' + (Store.db.seq++), no: 'KAL-' + String(Store.db.payments.length + 1001), userId: inv.userId, invId: inv.id, pkg: pkg.id, tier: pkg.tier, pkgName: pkg.name, amount: pr.total, base: pr.base, disc: pr.disc, coupon: pr.coupon, method, status, ref, t: Date.now() }, extra);
  Store.db.payments.push(p); Store.log('payment', p.id); Store.save(); return p;
}
function pageCheckout() {
  const id = location.pathname.split('/')[2], q = new URLSearchParams(location.search);
  const u = me(); if (!u) { location.href = '/login?next=' + encodeURIComponent(location.pathname + location.search); return; }
  const plan = id === 'plan';
  const inv = plan ? { id: '', userId: u.id, slug: 'plan', data: {} } : invById(id); if (!inv || (inv.userId !== u.id && u.role !== 'admin')) return notFound('Invitation not found.');
  const S = Store.db.settings, pk = S.packages, cur = myPlan().rank;
  if (plan && cur >= 3) return view('<div class="k-wrap" style="padding:80px 0;text-align:center"><h1 class="k-h2">You already have the top package</h1><p style="margin:14px 0 22px">Every design is unlocked.</p><a class="k-btn gold" href="/templates">Browse designs</a></div>');
  const rq = plan ? Math.min(cur + 1, 3) : reqRank(inv).rank;
  const pre = pk.find(p => p.id === q.get('pkg'));
  const st = { pkg: (pre && TIER_RANK[pre.tier] >= rq ? pre : (pk.find(p => TIER_RANK[p.tier] === Math.max(rq, TIER_RANK[q.get('need')] || 0)) || pk[0])).id, coupon: '', method: null };
  const P = S.pay;
  const methods = [['demo', 'Test payment', P.demo.on], ['upi', 'UPI / QR', P.upi.on], ['razorpay', 'Card · Netbanking · Wallet', P.razorpay.on && Store.db.flags.razorpay], ['bank', 'Bank transfer', P.bank.on], ['link', P.link.label || 'Payment link', P.link.on && P.link.url], ['wa', 'Pay later via WhatsApp', P.wa.on && S.whatsapp]].filter(m => m[2]);
  st.method = methods[0] && methods[0][0];
  const n = plan ? { b: 'Package purchase', g: '' } : names(inv, 'en');
  const draw = () => {
    const pkg = pk.find(p => p.id === st.pkg), pr = priceFor(pkg, st.coupon);
    view(`<div class="k-wrap"><div class="co"><div><div class="panel"><p class="k-eye">Step 1</p><h3>Choose your package</h3><div class="pkgs">${pk.map(p => `<label class="pk ${p.id === st.pkg ? 'on' : ''} ${TIER_RANK[p.tier] < rq ? 'dis' : ''}"><input type="radio" name="pkg" value="${p.id}" ${p.id === st.pkg ? 'checked' : ''}><b>${esc(p.name)}</b><span>${INR(p.price)}</span></label>`).join('')}</div>${TIER_RANK[pkg.tier] < rq ? '' : ''}<p class="hint">Needs at least <b>${TIERS[rq]}</b> for: ${esc((plan ? { why: [] } : reqRank(inv)).why.map(w => w[1]).join('; '))}.</p></div>
    <div class="panel" style="margin-top:22px"><p class="k-eye">Step 2</p><h3>Payment method</h3><div class="pm-tabs">${methods.map(([k, l]) => `<button data-m="${k}" class="${st.method === k ? 'on' : ''}">${l}</button>`).join('')}</div><div id="pmbody"></div></div></div>
    <aside><div class="panel" style="position:sticky;top:90px"><h3>Order summary</h3><div class="sum"><div><span>${plan ? 'Package purchase' : esc(n.b) + ' &amp; ' + esc(n.g)}</span><span></span></div><div><span>${esc(pkg.name)} package</span><span>${INR(pr.base)}</span></div>${pr.disc ? `<div style="color:var(--k-ok)"><span>Coupon ${esc(pr.coupon)}</span><span>− ${INR(pr.disc)}</span></div>` : ''}<div class="tot"><span>Total</span><span>${INR(pr.total)}</span></div></div><div class="fld" style="margin-top:18px"><label>Coupon code</label><div style="display:flex;gap:8px"><input class="k-in" id="cpn" value="${esc(st.coupon)}"><button class="k-btn ghost sm" id="capply">Apply</button></div></div><p class="hint">Inclusive of all taxes. Receipt is available immediately after payment.</p></div></aside></div></div>`);
    $$('input[name=pkg]').forEach(r => r.onchange = () => { st.pkg = r.value; draw(); });
    $$('[data-m]').forEach(b => b.onclick = () => { st.method = b.dataset.m; draw(); });
    $('#capply').onclick = () => { st.coupon = $('#cpn').value; if (st.coupon && !priceFor(pkg, st.coupon).coupon) toast('Invalid coupon'); draw(); };
    payBody(inv, pkg, pr, st.method, P, S);
  };
  draw();
}
function afterPay(inv, pkg, p) {
  if (!inv.id) { Store.save().then(() => go('/receipt/' + p.id)); return; }
  const r = TIER_RANK[pkg.tier]; inv.tier = TIERS[Math.max(r, TIER_RANK[inv.tier] || 0)];
  const need = reqRank(inv).rank;
  if (p.status === 'paid' && r >= need) { finishPublish(inv, r); }
  Store.save(); go('/receipt/' + p.id);
}
function payBody(inv, pkg, pr, m, P, S) {
  const box = $('#pmbody'); if (!box || !m) { if (box) box.innerHTML = '<div class="msgbox err">No payment method is enabled. The owner can enable methods in Admin → Payment settings.</div>'; return; }
  const ref = `<div class="fld" style="margin-top:14px"><label>Transaction / UTR reference</label><input class="k-in" id="pref" placeholder="12-digit UTR or reference no."></div>`;
  const pending = `<div class="msgbox info">Your payment is marked <b>pending</b> until the OM Designs team verifies it (usually within a few hours). Editing unlocks as soon as it is accepted — you can preview all designs meanwhile. We have been notified by email.</div>`;
  if (m === 'demo') {
    box.innerHTML = `<div class="msgbox info">Demo mode: no money moves. Use this to try the full publish flow. The owner turns demo mode off in Admin → Payment settings before going live.</div><button class="k-btn gold" id="go">Pay ${INR(pr.total)} (test)</button>`;
    $('#go').onclick = () => afterPay(inv, pkg, makePayment(inv, pkg, 'demo', 'paid', 'TEST-' + Date.now().toString(36).toUpperCase(), pr, { test: true }));
  } else if (m === 'upi') {
    const vpa = upiVpa(P.upi);
    if (!vpa) { box.innerHTML = `<div class="msgbox info">UPI QR is being activated. Please pay on GPay / PhonePe to <b>${esc((P.upi.accounts || []).map(a => a.label || a.id).filter(Boolean).join(' or ') || 'the number shown on WhatsApp')}</b> (OM Designs) and enter the UTR below, or choose another method.</div>${ref}${pending}<button class="k-btn gold" id="go">I have paid ${INR(pr.total)}</button>`; }
    else {
      const url = upiUrl(vpa, P.upi.name, pr.total, 'OM Designs ' + (inv.slug || ''));
      box.innerHTML = `<div class="qr"><div class="code">${qrSvg(url)}</div><div><p style="margin:0 0 8px">Scan with Google Pay, PhonePe, Paytm or any UPI app</p><dl class="kv"><dt>Pay to</dt><dd>${esc(vpa)}</dd><dt>Name</dt><dd>${esc(P.upi.name)}</dd><dt>Amount</dt><dd>${INR(pr.total)}</dd></dl><a class="k-btn ghost sm" style="margin-top:12px" href="${esc(url)}">Open UPI app (mobile)</a></div></div>${ref}${pending}<button class="k-btn gold" id="go">I have paid ${INR(pr.total)}</button>`;
    }
    $('#go').onclick = () => { const r = $('#pref').value.trim(); if (r.length < 6) return toast('Please enter the UTR / reference number'); afterPay(inv, pkg, makePayment(inv, pkg, 'upi', 'pending', r, pr)); };
  } else if (m === 'bank') {
    const b = P.bank.accounts[P.bank.active || 0] || {}; box.innerHTML = `<dl class="kv"><dt>Account name</dt><dd>${esc(b.holder)}</dd><dt>Account no.</dt><dd>${esc(b.acc)}</dd><dt>IFSC</dt><dd>${esc(b.ifsc)}</dd><dt>Bank</dt><dd>${esc(b.bank)}</dd><dt>Amount</dt><dd>${INR(pr.total)}</dd><dt>Reference</dt><dd>${esc(inv.slug || autoSlug(inv))}</dd></dl>${ref}${pending}<button class="k-btn gold" id="go">I have transferred ${INR(pr.total)}</button>`;
    $('#go').onclick = () => { const r = $('#pref').value.trim(); if (r.length < 6) return toast('Please enter the transfer reference'); afterPay(inv, pkg, makePayment(inv, pkg, 'bank', 'pending', r, pr)); };
  } else if (m === 'link') {
    box.innerHTML = `<p>Pay securely on the payment page, then come back and enter the receipt number.</p><a class="k-btn ghost" target="_blank" rel="noopener" href="${esc(P.link.url)}">Open payment page</a>${ref}${pending}<button class="k-btn gold" id="go">I have paid</button>`;
    $('#go').onclick = () => { const r = $('#pref').value.trim(); if (r.length < 4) return toast('Please enter the receipt number'); afterPay(inv, pkg, makePayment(inv, pkg, 'link', 'pending', r, pr)); };
  } else if (m === 'wa') {
    const txt = `Hello OM Designs, I would like to pay ${INR(pr.total)} for the ${pkg.name} package. Invitation: ${inv.slug || autoSlug(inv)}`;
    box.innerHTML = `<p>Message us on WhatsApp to pay by cash, cheque or any other method. Your payment is recorded as pending until confirmed.</p><a class="k-btn ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(S.whatsapp.replace(/\D/g, ''))}?text=${encodeURIComponent(txt)}">Open WhatsApp</a>${pending}<button class="k-btn gold" id="go" style="margin-top:12px">Record as pending</button>`;
    $('#go').onclick = () => afterPay(inv, pkg, makePayment(inv, pkg, 'whatsapp', 'pending', 'WA', pr));
  } else if (m === 'razorpay') {
    box.innerHTML = `<p>Pay ${INR(pr.total)} with cards, netbanking, UPI or wallets through Razorpay.</p><button class="k-btn gold" id="go">Pay ${INR(pr.total)} securely</button><p class="hint" style="margin-top:12px">Payments are verified on the server before your invitation is activated.</p>`;
    $('#go').onclick = async () => {
      try { await loadScript('https://checkout.razorpay.com/v1/checkout.js'); } catch (e) { return toast('Could not load Razorpay — check your connection.'); }
      let o; try { o = await api('/api/razorpay/order', { pkg: pkg.id, coupon: pr.coupon }); } catch (e) { return toast(e.message); }
      const u = me(), rz = new Razorpay({ key: o.key, order_id: o.orderId, amount: o.amount, currency: 'INR', name: 'OM Designs', description: pkg.name + ' package', prefill: { name: u.name, email: u.email, contact: u.phone || '' }, theme: { color: '#5b1424' },
        handler: async r => { try { const v = await api('/api/razorpay/verify', { order_id: r.razorpay_order_id, payment_id: r.razorpay_payment_id, signature: r.razorpay_signature, invId: inv.id, pkg: pkg.id, coupon: pr.coupon }); await Store.load(); applyTplDb(); const inv2 = invById(inv.id); afterPay(inv2, pkg, Store.db.payments.find(x => x.id === v.id)); } catch (e) { toast(e.message); } } });
      rz.on('payment.failed', r => toast('Payment failed: ' + (r.error && r.error.description || 'please try again'))); rz.open();
    };
  }
}
boot(pageCheckout);
