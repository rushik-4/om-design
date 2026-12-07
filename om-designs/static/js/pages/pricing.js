function pagePricing() {
  const pk = Store.db.settings.packages, tpls = visibleTpls();
  const n = t => tpls.filter(x => x.tier === t).length, envs = t => ENV_DESIGNS.filter(e => e.t === t);
  const cum = (rank) => ({ d: tpls.filter(x => TIER_RANK[x.tier] <= rank).length, e: ENV_DESIGNS.filter(e => TIER_RANK[e.t] <= rank) });
  const rows = pk.map(p => { const r = TIER_RANK[p.tier], c = cum(r); return `<div class="plancol"><h3>${esc(p.name)} <small>${INR(p.price)}</small></h3><p><b>${c.d}</b> designs<br><span class="hint">${n(p.tier)} ${esc(p.tier)}-level designs${r > 1 ? ' + everything in lower packages' : ''}</span></p><p><b>${c.e.length}</b> envelope styles</p><ul>${c.e.map(e => `<li>${esc(e.name)}${e.t === p.tier ? ' <em>new</em>' : ''}</li>`).join('')}</ul></div>`; }).join('');
  const themes = THEMES.map(th => `<tr><td>${esc(th.label)}</td>${['basic', 'premium', 'signature'].map(t => `<td>${tpls.filter(x => x.theme === th.k && x.tier === t).length || '–'}</td>`).join('')}</tr>`).join('');
  view(`<section class="k-sec"><div class="k-wrap"><div class="head"><p class="k-eye">Pricing</p><h1 class="k-h2" style="margin-top:10px">Packages for every celebration</h1><p class="k-lead">Browse and preview every design free. Choose a package, pay, and once we confirm your payment you can edit every design included in it.</p></div>${pricingGrid(pk)}
  <div class="head" style="margin-top:70px"><p class="k-eye">What you get</p><h2 class="k-h2" style="margin-top:10px">Variety of designs &amp; envelopes in every package</h2></div>
  <div class="plancols">${rows}</div>
  <div class="panel" style="margin-top:34px;overflow:auto"><h3>Designs by region</h3><table class="tbl"><thead><tr><th>Theme</th><th>${esc(tierLabel('basic'))}</th><th>${esc(tierLabel('premium'))}</th><th>${esc(tierLabel('signature'))}</th></tr></thead><tbody>${themes}</tbody></table><p class="hint" style="margin-top:10px">Higher packages include every design of the lower ones. Designs above your package can be previewed but not edited.</p></div>
  <p class="note" style="max-width:760px;margin:36px auto 0;text-align:center">Pay by UPI, card, netbanking, wallet or bank transfer at checkout. Questions? <a href="/contact">Contact us</a>.</p></div></section>`, '/pricing');
}
boot(pagePricing);
