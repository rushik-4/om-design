/* Runs inside an exported single-file invitation. No server needed. */
(function () {
  const X = window.__EXPORT__;
  (X.custom || []).forEach(c => { if (!TPL[c.id]) { TEMPLATES.push(c); } TPL[c.id] = c; });
  Object.entries(X.overrides || {}).forEach(([id, o]) => { if (TPL[id] && o && o.name) TPL[id].name = o.name; });
  document.getElementById('kdefs').innerHTML = ART.DEFS;
  const inv = X.inv, n = names(inv, inv.data.lang);
  document.title = n.b + ' & ' + n.g + ' — Wedding Invitation';
  const rank = { basic: 1, premium: 2, signature: 3 }[inv.tier || 'basic'] || 1, d = JSON.parse(JSON.stringify(inv.data));
  if (rank < 2) { d.rsvp.on = false; d.music.on = false; }
  Inv.render(document.getElementById('root'), Object.assign({}, inv, { data: d, _adv: rank >= 3 }), { envelope: true, shareUrl: '' });
})();
