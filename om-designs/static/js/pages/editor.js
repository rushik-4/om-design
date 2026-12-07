const ED = { inv: null, lang: 'en', tab: 'design', dev: 'mob', saveT: null, prevT: null, root: null, doc: null };
const TABS = [['design', 'Design'], ['images', 'Images'], ['couple', 'Couple'], ['events', 'Events'], ['story', 'Story'], ['venue', 'Venue'], ['extras', 'Extras'], ['publish', 'Publish']];
const getPath = (o, path) => path.split('.').reduce((a, k) => a == null ? a : a[k], o);
function parentOf(o, path) { const ks = path.split('.'); const last = ks.pop(); const p = ks.reduce((a, k) => a[k], o); return [p, last]; }
function val(path, isT) { const [p, k] = parentOf(ED.inv.data, path); return isT ? getTxt(p, k, ED.lang) : (p[k] ?? ''); }
function phDefault(path) { const l = ED.lang; if (path === 'msg') return TR[l].msgDefault; if (path === 'thanks') return TR[l].thanksDefault; const m = path.match(/^story\.(\d)\.(title|text)$/); if (m) return TR[l]['story' + (+m[1] + 1) + (m[2] === 'text' ? 't' : '')] || ''; return ''; }
function F(label, path, o = {}) {
  const v = val(path, o.t), ph = o.ph ?? (o.t ? phDefault(path) || (ED.lang !== 'en' ? rs(getPath(ED.inv.data, path), 'en') : '') : '');
  const tag = o.area ? `<textarea class="k-ta" rows="${o.rows || 3}"` : `<input class="k-in" type="${o.type || 'text'}"`;
  const lb = o.t ? ` <span style="text-transform:none;letter-spacing:0;color:#9a8a80">· ${LANGS.find(l => l.k === ED.lang).label}</span>` : '';
  return `<div class="fld"><label>${label}${lb}</label>${tag} data-p="${path}" ${o.t ? 'data-t="1"' : ''} placeholder="${esc(ph)}" ${o.area ? `>${esc(v)}</textarea>` : `value="${esc(v)}" ${o.max ? `max="${o.max}"` : ''}>`}${o.hint ? `<p class="hint">${o.hint}</p>` : ''}</div>`;
}
function SEL(label, path, opts, o = {}) { const v = val(path); return `<div class="fld"><label>${label}</label><select class="k-sel" data-p="${path}">${opts.map(x => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select></div>`; }
function CHK(label, path) { return `<label class="chk"><input type="checkbox" data-p="${path}" ${val(path) ? 'checked' : ''}> ${label}</label>`; }
function UP(label, path) { const v = val(path); return `<div class="fld"><label>${label}</label><div class="upl"><span class="pv" style="${v ? `background-image:url('${esc(v)}')` : ''}"></span><label class="k-btn ghost sm" style="cursor:pointer">Upload<input type="file" accept="image/*" data-up="${path}"></label>${v ? `<button class="ib" data-clr="${path}">Remove</button>` : ''}</div></div>`; }
const styleOpts = (arr, def) => [['', 'Template default' + (def ? ' (' + def + ')' : '')], ...arr.map(x => [x, x])];

function pageEditor() {
  const id = location.pathname.split('/')[2], q = new URLSearchParams(location.search);
  const inv = invById(id);
  if (!inv || (inv.userId !== Store.db.session && me().role !== 'admin')) return notFound('Invitation not found.');
  if (me().role !== 'admin' && paidRank(inv) < TIER_RANK[(TPL[inv.templateId] || {}).tier || 'signature']) { const pl = myPlan(); return view(`<div class="k-wrap" style="max-width:640px;padding:80px 16px;text-align:center"><p class="k-eye">Locked</p><h1 class="k-h2" style="margin:10px 0">${pl.pending && !pl.rank ? 'Your payment is awaiting approval' : 'Choose a package to edit this design'}</h1><p style="margin:0 0 24px">${pl.pending && !pl.rank ? 'We have been notified. Editing opens as soon as the OM Designs team accepts your payment — usually within a few hours.' : 'Your package does not include this design yet. You can preview it, or upgrade to unlock editing.'}</p><a class="k-btn gold" href="${pl.pending && !pl.rank ? '/my-plan' : '/pricing'}">${pl.pending && !pl.rank ? 'View my plan' : 'See packages'}</a> <a class="k-btn ghost" href="/templates?preview=${inv.templateId}">Preview design</a></div>`); }
  ED.inv = inv; ED.lang = inv.data.lang || 'en'; ED.tab = q.get('tab') || ED.tab || 'design'; ED.dev = ED.dev || 'mob';
  document.body.className = 'edpage'; document.title = 'Editor — OM Designs';
  $('#app').innerHTML = `<div class="ed-top"><a class="k-logo" href="/dashboard"><img class="k-logoimg" src="${LOGO_URI}" alt="OM Designs"></a><span class="sp"></span><label class="hint" style="margin:0">Editing language</label><select class="k-sel" id="edlang">${LANGS.map(l => `<option value="${l.k}" ${l.k === ED.lang ? 'selected' : ''}>${l.label}</option>`).join('')}</select><span class="hint" id="saved">Saved</span><a class="k-btn ghost sm" href="/dashboard">Dashboard</a><button class="k-btn gold sm" id="gopub">Publish</button></div>
  <div class="ed"><aside class="ed-side"><div class="ed-tabs">${TABS.map(([k, l]) => `<button data-tab="${k}" class="${ED.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="ed-body" id="edbody"></div></aside>
  <section class="ed-prev"><div class="pv-bar"><b>Live preview</b><span class="sp"></span><div class="seg" data-seg="dev"><button data-d="mob" class="${ED.dev === 'mob' ? 'on' : ''}">Mobile</button><button data-d="desk" class="${ED.dev === 'desk' ? 'on' : ''}">Desktop</button></div><button class="k-btn ghost sm" style="color:#f1dfc0;border-color:#6b4a55" id="replay">Replay envelope</button><button class="k-btn sm" id="full">Full preview</button></div><div class="pv-stage ${ED.dev === 'mob' ? 'mob' : ''}" id="pvstage"><iframe class="pv-frame" id="pvf" title="Live preview"></iframe></div></section></div>`;
  const fr = $('#pvf'); ED.doc = frameDoc(fr); ED.root = ED.doc.getElementById('root');
  mountPreview(true);
  renderTab();
  $$('.ed-tabs button').forEach(b => b.onclick = () => { ED.tab = b.dataset.tab; $$('.ed-tabs button').forEach(x => x.classList.toggle('on', x === b)); renderTab(); });
  $('#edlang').onchange = e => { ED.lang = e.target.value; inv.data.lang = ED.lang; touch(); renderTab(); };
  $$('[data-seg=dev] button').forEach(b => b.onclick = () => { ED.dev = b.dataset.d; $$('[data-seg=dev] button').forEach(x => x.classList.toggle('on', x === b)); $('#pvstage').classList.toggle('mob', ED.dev === 'mob'); });
  $('#replay').onclick = () => mountPreview(true);
  $('#full').onclick = () => openPreview(inv, { title: 'Full preview' });
  $('#gopub').onclick = () => { ED.tab = 'publish'; $$('.ed-tabs button').forEach(x => x.classList.toggle('on', x.dataset.tab === 'publish')); renderTab(); };
  const body = $('#edbody');
  body.addEventListener('input', onField); body.addEventListener('change', onField);
  body.addEventListener('click', onEdClick);
}
function mountPreview(env) { Inv.render(ED.root, ED.inv, { envelope: !!env, lang: ED.lang, onRsvp: () => { }, shareUrl: 'https://kalyani.example/preview' }); }
function refreshPreview() { clearTimeout(ED.prevT); ED.prevT = setTimeout(() => { if (!ED.root) return; const locked = ED.root.classList.contains('locked'); Inv.refresh(ED.root, ED.inv, { lang: ED.lang, envelope: locked }); }, 140); }
function touch() { ED.inv.updated = Date.now(); $('#saved').textContent = 'Saving…'; clearTimeout(ED.saveT); ED.saveT = setTimeout(() => { if (Store.save()) { const s = $('#saved'); if (s) s.textContent = 'Saved ' + new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); } }, 500); refreshPreview(); }
function onField(e) {
  const el = e.target; if (e.type === 'input' && el.tagName === 'SELECT') return; if (e.type === 'change' && el.tagName !== 'SELECT' && el.type !== 'checkbox' && el.type !== 'file' && el.type !== 'color' && el.type !== 'date' && el.type !== 'time') return;
  if (el.dataset.up) { const f = el.files[0]; if (!f) return; readImage(f, el.dataset.up.includes('gallery') ? 1100 : 900).then(d => { const [p, k] = parentOf(ED.inv.data, el.dataset.up); p[k] = d; touch(); renderTab(true); }).catch(() => toast('Could not read that image')); return; }
  if (el.dataset.upg !== undefined) { const fs = [...el.files].slice(0, 12); Promise.all(fs.map(f => readImage(f, 1100, .75))).then(a => { ED.inv.data.gallery.push(...a); touch(); renderTab(true); }); return; }
  if (el.dataset.ps !== undefined) return;
  const p = el.dataset.p; if (!p) return;
  const v = el.type === 'checkbox' ? el.checked : el.value; const [o, k] = parentOf(ED.inv.data, p);
  if (el.dataset.t) setTxt(o, k, ED.lang, v); else o[k] = v;
  if (p === 'lang') { ED.lang = v; }
  touch();
  if (el.type === 'checkbox' || el.tagName === 'SELECT') { if (/^(sections|rsvp|music)/.test(p) || p === 'style.cover') renderTab(true); }
}
function keepScroll(fn) { const b = $('#edbody'), y = b.scrollTop; fn(); b.scrollTop = y; }
function renderTab(keep) { const b = $('#edbody'), y = b.scrollTop; b.innerHTML = PANEL[ED.tab](); if (keep) b.scrollTop = y; else b.scrollTop = 0; setupDnD(); if (ED.tab === 'publish') pubExtras(); }

/* ----- panels ----- */
const PANEL = {
  images() {
    const inv = ED.inv, ov = (inv.data.style && inv.data.style.imgs) || {}, keys = Object.keys(IMGDATA).filter(k => k !== 'logo');
    const G = [['Gods & blessings', k => /^(ganesh|kalash|tilak|urli|urliLotus|urn|diyaStand|thali|lantern|lanternVase)$/.test(k)], ['Couple, hero & venue', k => /^(couple|bride|groom|mandap|pheras|banner|pathway|swing)/.test(k)], ['Haldi', k => /^haldi/.test(k)], ['Mehendi', k => /^meh/.test(k)], ['Baraat, sangeet & reception', k => /^(baraat|sang|recStage)/.test(k)], ['Flowers & garlands', k => /^(bouquet|marigold|jasmine|lotus|petals|spray|garland|roseBowl|basket|floralBar)/.test(k)]];
    const used = new Set(); const sec = G.map(([n, f]) => { const l = keys.filter(k => !used.has(k) && f(k)); l.forEach(k => used.add(k)); return [n, l]; }); sec.push(['Frames, corners & decoration', keys.filter(k => !used.has(k))]);
    return `<div class="note" style="margin:0 0 12px">Tap any picture to replace it with one of our pictures or your own photo. Changes appear in the live preview wherever that picture is used (cover, blessing, events, thank-you…).</div>${Object.keys(ov).length ? '<button class="ib" data-act="imgreset">Reset all pictures</button>' : ''}` + sec.filter(x => x[1].length).map(([n, l]) => `<h4>${n}</h4><div class="imggrid">${l.map(k => `<button class="imgtile ${ov[k] ? 'on' : ''}" data-act="imgpick" data-k="${k}" title="${k}"><img loading="lazy" src="${img(k)}" alt="">${ov[k] ? '<i>custom</i>' : ''}</button>`).join('')}</div>`).join('');
  },
  design() {
    const inv = ED.inv, C = cfg(inv), s = inv.data.style, t = C.t;
    const heroOpts = [['', 'Template default'], ['none', 'No figure (ornament only)'], ['coupleA', 'Couple — standing'], ['coupleB', 'Couple — petals'], ['coupleArch', 'Couple — gold arch'], ['coupleC', 'Couple — close'], ['coupleD', 'Couple — with diya'], ['mandapA', 'Wedding mandap'], ['mandapB', 'Floral mandap'], ['pheras', 'Pheras'], ['tilak', 'Tilak'], ['banner', 'Garden photograph']];
    const col = (k, l, i) => `<label>${l}<input type="color" data-p="style.pal.${k}" value="${(s.pal && s.pal[k]) || C.pal[i]}"></label>`;
    return `<h4>Template</h4><div class="note" style="margin:0 0 12px">Current: <b>${esc(t.name)}</b> · ${t.tier} · ${(THEMES.find(x => x.k === t.theme) || {}).label}</div><button class="k-btn ghost sm" data-ea="chgtpl">Change template</button>
    <h4>Typography</h4>${SEL('Font pairing', 'style.font', styleOpts(Object.keys(FONTSETS)).map(x => x[0] ? [x[0], FONTSETS[x[0]].label] : x))}
    <h4>Colours</h4><div class="sw">${col('bg', 'Page', 0)}${col('bg2', 'Alt section', 1)}${col('ink', 'Text', 2)}${col('ac', 'Accent', 3)}${col('ac2', 'Headline', 4)}${col('card', 'Cards', 5)}</div><button class="ib" style="margin-top:8px" data-ea="resetpal">Reset colours</button>
    <h4>Decorative elements</h4>${SEL('Blessing symbol', 'style.bl', [['', 'Template default'], ...Object.entries(BLESSINGS).map(([k, v]) => [k === 'none' ? 'none' : k, v.label])])}${SEL('Cover layout', 'style.cover', styleOpts(COVERS, t.c))}${SEL('Frame & border', 'style.fr', styleOpts([...ART.EDGE_KEYS, 'floralimg', 'none'], t.fr))}${SEL('Central motif', 'style.m', styleOpts(ART.MOTIF_KEYS, t.m))}${SEL('Hero artwork', 'style.hero', heroOpts)}${SEL('Photo shape', 'style.sh', styleOpts(SHAPES, t.sh))}
    <h4>Background artwork</h4>${SEL('Pattern', 'style.bg', styleOpts(['jali', 'dots', 'diamond', 'lotus', 'paisley', 'star', 'bandhani', 'kolam', 'wave', 'leaf', 'deco', 'none'], t.bg))}${SEL('Floating effect', 'style.fx', styleOpts(FXS, t.fx))}
    <h4>Layouts</h4>${SEL('Events layout', 'style.ev', styleOpts(EVLAYOUTS, t.ev))}${SEL('Couple layout', 'style.cp', styleOpts(['duo', 'overlap', 'stack'], t.cp))}
    <h4>Envelope</h4><p class="hint" style="margin:0 0 8px">Same size, different needlework. Designs above your package are locked.</p><div class="envgrid">${ENV_DESIGNS.map(x => { const cur = (s.envd || ENV_DEFAULT[t.t] || 'plain') === x.k, lock = TIER_RANK[x.t] > myPlan().rank; return `<button class="envopt ${cur ? 'on' : ''} ${lock ? 'lock' : ''}" data-act="envd" data-k="${x.k}" data-t="${x.t}"><span class="envsw" data-prev="${x.k}"></span><b>${x.name}</b><i>${lock ? '🔒 ' : ''}${x.t}</i></button>`; }).join('')}</div>
    <div class="sw" style="margin-top:10px">${['f:Flap', 'b:Body', 'l:Lining'].map(z => { const [k, l] = z.split(':'), ec = (t.ec && t.ec.length ? t.ec : [t.p[4], mix(t.p[4], '#000000', .25), t.p[1]]), d0 = { f: ec[0], b: ec[1], l: ec[2] }[k]; return `<label>${l}<input type="color" data-p="style.envc.${k}" value="${(s.envc && s.envc[k]) || d0}"></label>`; }).join('')}</div><button class="ib" style="margin-top:8px" data-act="envreset">Reset envelope colours</button>
    <h4>Opening & motion</h4>${SEL('Opening experience', 'style.en', styleOpts(ENVS, t.en))}${SEL('Seal style', 'style.se', styleOpts(SEALS, t.se))}${SEL('Scroll animation', 'style.an', styleOpts(ANIMS, t.an))}${CHK('Enable animations', 'style.animOn')}`;
  },
  couple() {
    const d = ED.inv.data;
    return `<h4>Bride</h4>${F('Bride name', 'bride.name', { t: 1, ph: 'Bride name' })}${F('Parents', 'bride.parents', { t: 1 })}${F('About (optional)', 'bride.bio', { t: 1, area: 1, rows: 2 })}${UP('Bride photograph', 'bride.photo')}
    <h4>Groom</h4>${F('Groom name', 'groom.name', { t: 1 })}${F('Parents', 'groom.parents', { t: 1 })}${F('About (optional)', 'groom.bio', { t: 1, area: 1, rows: 2 })}${UP('Groom photograph', 'groom.photo')}
    <p class="hint">Names are never auto-translated. To show a name in Devanagari or Gujarati script, switch "Editing language" at the top and type it there.</p>${SEL('Name order', 'order', [['bride', 'Bride first'], ['groom', 'Groom first']])}
    <h4>Joint photograph</h4>${UP('Couple photograph (used on the cover)', 'couplePhoto')}
    <h4>Wedding day</h4><div class="g2">${F('Date', 'date', { type: 'date' })}${F('Time', 'time', { type: 'time' })}</div>
    <h4>Invitation message</h4>${F('Message', 'msg', { t: 1, area: 1, rows: 5 })}<p class="hint">Leave blank to use the complete default text for each language.</p>
    <h4>Families</h4>${F("Bride's family", 'families.bride', { t: 1 })}${F("Groom's family", 'families.groom', { t: 1 })}${F('Hashtag', 'hashtag')}
    <h4>Closing</h4>${F('Thank-you message', 'thanks', { t: 1, area: 1, rows: 3 })}`;
  },
  events() {
    const evs = ED.inv.data.events;
    return `<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><select class="k-sel" id="newev" data-ps>${Object.keys(EVENT_TYPES).map(k => `<option value="${k}">${esc(TR.en.ev[k])}</option>`).join('')}</select><button class="k-btn sm" data-ea="addev">Add event</button></div><p class="hint" style="margin-bottom:12px">Drag ⠿ or use arrows to reorder. Rename any event; leave the title blank to use the translated default.</p>
    <div id="evlist">${evs.map((e, i) => evCard(e, i)).join('') || '<div class="empty">No events yet.</div>'}</div>`;
  },
  story() {
    const st = ED.inv.data.story;
    return `<button class="k-btn sm" data-ea="addst">Add story moment</button><div id="stlist" style="margin-top:14px">${st.map((s, i) => `<details class="ec" draggable="false" data-i="${i}" ${i === 0 ? 'open' : ''}><summary><span class="t">${esc(rs(s.title, ED.lang) || TR[ED.lang]['story' + (i + 1)] || 'Moment ' + (i + 1))}</span><button class="ib" data-ea="stup" data-i="${i}">↑</button><button class="ib" data-ea="stdn" data-i="${i}">↓</button><button class="ib" data-ea="stdel" data-i="${i}">✕</button></summary><div class="in">${F('Date / label', `story.${i}.date`, { t: 1 })}${F('Title', `story.${i}.title`, { t: 1 })}${F('Story', `story.${i}.text`, { t: 1, area: 1 })}${UP('Photo (optional)', `story.${i}.photo`)}</div></details>`).join('')}</div>`;
  },
  venue() {
    return `<h4>Main venue</h4>${F('Venue name', 'venue.name', { t: 1 })}${F('Full address', 'venue.addr', { t: 1, area: 1, rows: 3 })}${F('Google Maps search text', 'venue.query', { hint: 'Used for the embedded map and the Get Directions button. e.g. "Heritage Palace Lawns, Baner, Pune".' })}${F('Custom Maps / directions link (optional)', 'venue.mapUrl')}${UP('Venue photograph', 'venue.photo')}`;
  },
  extras() {
    const d = ED.inv.data, sec = k => CHK(k[1], 'sections.' + k[0]);
    return `<h4>Sections</h4>${[['couple', 'Couple introduction'], ['story', 'Our story'], ['events', 'Wedding events'], ['venue', 'Venue & map'], ['countdown', 'Countdown'], ['gallery', 'Photo gallery']].map(sec).join('')}
    <h4>Languages guests can switch to</h4>${LANGS.map(l => `<label class="chk"><input type="checkbox" data-ps data-lg="${l.k}" ${d.langs.includes(l.k) ? 'checked' : ''}> ${l.label}</label>`).join('')}${SEL('Opens in', 'lang', LANGS.map(l => [l.k, l.label]))}
    <h4>Music <span class="lock">Premium</span></h4>${CHK('Play ambient music when the invitation opens', 'music.on')}${SEL('Source', 'music.kind', [['raga', 'Built-in ambient raga'], ['url', 'My own audio URL (mp3)']])}${F('Audio URL', 'music.url', { hint: 'Direct link to an mp3 you have the rights to use.' })}
    <h4>Photo gallery</h4><div class="gal-up">${d.gallery.map((g, i) => `<div style="background-image:url('${esc(g)}')"><button class="ib" data-ea="gdel" data-i="${i}">✕</button></div>`).join('')}</div><label class="k-btn ghost sm" style="cursor:pointer;margin-top:10px">Add photos<input type="file" accept="image/*" multiple data-upg style="display:none"></label>`;
  },
  publish() {
    const inv = ED.inv, rq = reqRank(inv), paid = paidRank(inv), n = names(inv, 'en');
    const ok = paid >= rq.rank, auto = autoSlug(inv), isAdm = me().role === 'admin';
    return `<h4>Status</h4><p>${statusBadge(inv)} ${inv.tier ? `<span class="badge ${inv.tier}">${inv.tier} package</span>` : '<span class="badge">not paid</span>'}</p>
    ${paid > 0 || inv.status === 'published' ? `    <h4>Your web address</h4><div class="fld"><label>Link name</label><div style="display:flex;align-items:center;gap:6px"><span class="hint" style="margin:0;white-space:nowrap">${esc(Store.db.settings.domain)}/</span><input class="k-in" id="slug" value="${esc(inv.slug || auto)}"></div><p class="hint">Automatic: <b>${esc(auto)}</b>. Changing it requires the Signature (personalised URL) package.</p></div>` : '<div class="msgbox info">Your shareable link is unlocked after you choose a package and pay.</div>'}
    <h4>What this invitation needs</h4><ul style="padding-left:18px;margin:0 0 10px;font-size:.9rem">${rq.why.map(([r, t]) => `<li>${esc(t)} → <b>${TIERS[r]}</b></li>`).join('')}</ul>
    <div class="msgbox ${ok ? 'ok' : 'info'}">${ok ? `Your ${inv.tier || TIERS[paid]} package covers this invitation.` : `Minimum package: <b>${TIERS[rq.rank]}</b> (${INR((Store.db.settings.packages.find(p => p.tier === TIERS[rq.rank]) || {}).price)}).`}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0">${inv.status === 'published' ? `<button class="k-btn gold" data-ea="update">Save & update live invitation</button><button class="k-btn ghost" data-ea="unpub">Unpublish</button>` : `<button class="k-btn gold" data-ea="publish">${ok ? 'Publish invitation' : 'Pay & publish'}</button>`}<a class="k-btn ghost" href="/checkout/${inv.id}">Packages & payment</a></div>
    ${isAdm ? '<div class="msgbox ok">Admin account: publishing and exporting are free.</div><button class="k-btn ghost sm" data-ea="admexport">Download standalone HTML (free export)</button>' : ''}<div id="pubx">${inv.status === 'published' ? '<p class="hint">Loading share links…</p>' : '<p class="hint">The public link and WhatsApp sharing unlock once you pay and publish.</p>'}</div>`;
  }
};
function evCard(e, i) {
  const t = TR[ED.lang].ev[e.type] || TR.en.ev[e.type];
  return `<details class="ec" draggable="false" data-i="${i}"><summary><span class="grip" data-grip>⠿</span><span class="t">${esc(rs(e.title, ED.lang) || t)} <small class="hint">${esc(e.date)} ${esc(e.time || '')}</small></span><button class="ib" data-ea="evup" data-i="${i}">↑</button><button class="ib" data-ea="evdn" data-i="${i}">↓</button><button class="ib" data-ea="evdel" data-i="${i}">✕</button></summary><div class="in">
  ${SEL('Type', `events.${i}.type`, Object.keys(EVENT_TYPES).map(k => [k, TR.en.ev[k]]))}${F('Title (rename)', `events.${i}.title`, { t: 1, ph: t })}<div class="g2">${F('Date', `events.${i}.date`, { type: 'date' })}${F('Time', `events.${i}.time`, { type: 'time' })}</div>${F('Venue (blank = main venue)', `events.${i}.venue`, { t: 1 })}${F('Address (blank = main venue)', `events.${i}.addr`, { t: 1, area: 1, rows: 2 })}${F('Note / dress code', `events.${i}.note`, { t: 1 })}${CHK('Show this event', `events.${i}.show`)}${UP('Event photograph', `events.${i}.photo`)}</div></details>`;
}
function onEdClick(e) {
  const t = e.target.closest('[data-ea],[data-clr],[data-tpl]'); if (!t) return; if (t.closest('summary') && t.tagName !== 'BUTTON') return;
  e.preventDefault(); e.stopPropagation(); const d = ED.inv.data, i = +t.dataset.i;
  if (t.dataset.clr) { const [p, k] = parentOf(d, t.dataset.clr); p[k] = ''; touch(); return renderTab(true); }
  if (t.dataset.tpl) { ED.inv.templateId = t.dataset.tpl; const tp = TPL[t.dataset.tpl]; d.style = Object.assign(d.style, { font: '', pal: {}, fr: '', m: '', bg: '', fx: '', an: '', bl: '', en: '', se: '', hero: '', ev: '', cp: '', sh: '', cover: '' }); touch(); $('.modal')?.remove(); toast('Switched to ' + tp.name); return renderTab(); }
  const mv = (a, i, dlt) => { const j = i + dlt; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; };
  const A = {
    addev() { const type = $('#newev').value, et = EVENT_TYPES[type]; d.events.push({ id: uid('e'), type, title: '', date: addDays(d.date, et.off), time: et.time, venue: '', addr: '', note: '', photo: '', show: true }); },
    evdel() { d.events.splice(i, 1); }, evup() { mv(d.events, i, -1); }, evdn() { mv(d.events, i, 1); },
    addst() { d.story.push({ id: uid('s'), date: '', title: '', text: '', photo: '' }); }, stdel() { d.story.splice(i, 1); }, stup() { mv(d.story, i, -1); }, stdn() { mv(d.story, i, 1); },
    gdel() { d.gallery.splice(i, 1); },
    resetpal() { d.style.pal = {}; },
    chgtpl() { const m = modal(`<h3 class="k-h3">Choose another design</h3><p class="hint">Your content is kept. Style customisations are reset.</p><div class="tpick" style="margin-top:14px">${visibleTpls().map(x => `<article class="tcard ${x.id === ED.inv.templateId ? 'cur' : ''}" data-tpl="${x.id}" style="cursor:pointer"><span class="badge ${x.tier}">${x.tier}</span>${thumbHTML(x.id)}<div class="meta"><h3>${esc(x.name)}</h3></div></article>`).join('')}</div>`); hydrateThumbs(m); m.addEventListener('click', ev => { const c = ev.target.closest('[data-tpl]'); if (c) onEdClick({ target: c, preventDefault() { }, stopPropagation() { } }); }); return 'nr'; },
    update() { ED.inv.updated = Date.now(); Store.save(); toast('Live invitation updated'); return 'nr'; },
    async unpub() { if (await confirmBox('Unpublish this invitation? The link will stop working.', 'Unpublish')) { ED.inv.status = 'draft'; Store.save(); toast('Unpublished'); } else return 'nr'; },
    admexport() { exportStandalone(ED.inv); return 'nr'; },
    publish() { return doPublish(); }
  };
  const r = A[t.dataset.ea] && A[t.dataset.ea](); if (r === 'nr') return;
  touch(); renderTab(true);
}
function doPublish() {
  const inv = ED.inv, rq = reqRank(inv), paid = paidRank(inv);
  const sl = slugify(($('#slug') || {}).value || '') || autoSlug(inv);
  inv.slug = sl; if (sl !== autoSlug(inv)) { } const rq2 = reqRank(Object.assign({}, inv, { status: 'draft' }));
  if (Store.db.invitations.some(i => i !== inv && i.slug === sl)) { toast('That link name is taken — please choose another.'); return 'nr'; }
  if (paid < rq2.rank) { Store.save(); go('/checkout/' + inv.id + '?need=' + TIERS[rq2.rank]); return 'nr'; }
  finishPublish(inv, paid); return;
}
async function pubExtras() {
  const inv = ED.inv, box = $('#pubx'); if (!box || inv.status !== 'published') return;
  const link = linkFor(inv), n = names(inv, 'en');
  const wa = 'https://wa.me/?text=' + encodeURIComponent(`You are cordially invited to the wedding of ${n.b} & ${n.g}\n${link}`);
  const qr = (() => { try { const q = qrcode(0, 'M'); q.addData(link); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return ''; } })();
  box.innerHTML = `<h4>Share your invitation</h4><div class="share"><div class="fld"><label>Public link</label><div class="row"><input class="k-in" readonly value="${esc(link)}"><button class="k-btn sm" data-cp="${esc(link)}">Copy</button></div></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="k-btn ghost sm" href="/i/${inv.slug}" target="_blank">Open invitation</a><a class="k-btn ghost sm" href="${wa}" target="_blank" rel="noopener">Share on WhatsApp</a>${paidRank(inv) > 0 ? '<button class="k-btn sm" data-dl>Download standalone HTML</button>' : ''}</div>
  ${paidRank(inv) > 0 ? '<p class="hint">The standalone HTML file contains the whole invitation with your photographs — keep it as a backup or host it anywhere.</p>' : ''}${qr ? `<div class="qr"><div class="code">${qr}</div><span class="hint">QR code for printed cards</span></div>` : ''}</div>`;
  $$('[data-cp]', box).forEach(b => b.onclick = () => { navigator.clipboard?.writeText(b.dataset.cp); toast('Copied'); });
  if ($('[data-dl]', box)) $('[data-dl]', box).onclick = () => exportStandalone(inv);
}
function setupDnD() {
  const list = $('#evlist'); if (!list) return; let from = -1;
  $$('.ec', list).forEach(c => {
    const g = $('[data-grip]', c); if (!g) return;
    g.addEventListener('mousedown', () => c.draggable = true); g.addEventListener('touchstart', () => c.draggable = true, { passive: true });
    c.addEventListener('dragstart', e => { from = +c.dataset.i; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(from)); } catch (x) { } });
    c.addEventListener('dragend', () => { c.draggable = false; c.classList.remove('drag'); $$('.ec', list).forEach(x => x.classList.remove('over')); });
    c.addEventListener('dragover', e => { e.preventDefault(); c.classList.add('over'); }); c.addEventListener('dragleave', () => c.classList.remove('over'));
    c.addEventListener('drop', e => { e.preventDefault(); const to = +c.dataset.i; if (from < 0 || from === to) return; const a = ED.inv.data.events; a.splice(to, 0, a.splice(from, 1)[0]); touch(); renderTab(true); });
  });
}
document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.lg) { const d = ED.inv.data; const on = el.checked; d.langs = LANGS.map(l => l.k).filter(k => k === el.dataset.lg ? on : d.langs.includes(k)); touch(); } });

boot(pageEditor);

/* ---- picture replacement: choose from our library or upload your own ---- */
function setImgOverride(k, v) { const st = ED.inv.data.style = ED.inv.data.style || {}; st.imgs = st.imgs || {}; if (v && v !== k) st.imgs[k] = v; else delete st.imgs[k]; touch(); renderTab(true); }
Object.assign(ACT, {
  imgreset() { ED.inv.data.style.imgs = {}; touch(); renderTab(true); },
  imgpick(a) { pickImage(a.dataset.k, v => setImgOverride(a.dataset.k, v)); }
});

Object.assign(ACT, {
  envd(a) { if (TIER_RANK[a.dataset.t] > myPlan().rank) return toast('This envelope is part of the ' + a.dataset.t + ' package. See Pricing to upgrade.'); ED.inv.data.style.envd = a.dataset.k; touch(); renderTab(true); },
  envreset() { ED.inv.data.style.envc = {}; touch(); renderTab(true); }
});
