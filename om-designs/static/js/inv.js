/* ===== OM Designs INVITATION ENGINE: data → markup → behaviour ===== */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IMGURL = {}; const IMGREV = {};
function img(k) {
  if (!k) return '';
  const o = (window.__IMGOV || {})[k]; if (o) k = o;   // customer-chosen replacement (library key or uploaded URL)
  if (k.startsWith('data:') || k.startsWith('http') || k.startsWith('blob:') || k.startsWith('/')) return k;
  return IMGDATA[k] || '';
}
/* text resolvers: Txt = string | {en,mr,hi,gu,_} */
function rs(t, lang) { if (t == null) return ''; if (typeof t === 'string') return t; return t[lang] || t.en || t._ || Object.values(t).find(Boolean) || ''; }
function rd(t, lang, def) { if (t == null || t === '') return def; if (typeof t === 'string') return t; return t[lang] || (lang === 'en' ? (t.en || def) : def); }
function setTxt(obj, key, lang, val) { let t = obj[key]; if (typeof t === 'string') t = { en: t }; if (!t) t = {}; t[lang] = val; obj[key] = t; }
function getTxt(obj, key, lang) { const t = obj[key]; if (t == null) return ''; if (typeof t === 'string') return lang === 'en' ? t : ''; return t[lang] || ''; }
const T_ = (lang, k) => (TR[lang] && TR[lang][k]) || TR.en[k] || k;
const locale = lang => (LANGS.find(l => l.k === lang) || LANGS[0]).locale;
function dateObj(d, t) { return new Date((d || '2027-04-25') + 'T' + (t || '00:00') + ':00'); }
const PA_M = ['ਜਨਵਰੀ', 'ਫ਼ਰਵਰੀ', 'ਮਾਰਚ', 'ਅਪ੍ਰੈਲ', 'ਮਈ', 'ਜੂਨ', 'ਜੁਲਾਈ', 'ਅਗਸਤ', 'ਸਤੰਬਰ', 'ਅਕਤੂਬਰ', 'ਨਵੰਬਰ', 'ਦਸੰਬਰ'], PA_W = ['ਐਤਵਾਰ', 'ਸੋਮਵਾਰ', 'ਮੰਗਲਵਾਰ', 'ਬੁੱਧਵਾਰ', 'ਵੀਰਵਾਰ', 'ਸ਼ੁੱਕਰਵਾਰ', 'ਸ਼ਨੀਵਾਰ'];
const paFix = (str, dt) => (/M\d\d|Mon|Tue|Wed|Thu|Fri|Sat|Sun/.test(str) ? str.replace(/M\d\d/, PA_M[dt.getMonth()]).replace(/Mon|Tue|Wed|Thu|Fri|Sat|Sun/, PA_W[dt.getDay()]) : str);
function fmtDate(d, lang, o) { try { if (lang === 'pa') return paFix(new Intl.DateTimeFormat(locale(lang), o || { day: 'numeric', month: 'long', year: 'numeric' }).format(dateObj(d)), dateObj(d)); return new Intl.DateTimeFormat(locale(lang), o || { day: 'numeric', month: 'long', year: 'numeric' }).format(dateObj(d)); } catch (e) { return d; } }
function fmtTime(t, lang) { if (!t) return ''; try { return new Intl.DateTimeFormat(locale(lang), { hour: 'numeric', minute: '2-digit', hour12: true }).format(dateObj('2027-01-01', t)); } catch (e) { return t; } }
function dateParts(d, lang) { const o = {}; try { new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).formatToParts(dateObj(d)).forEach(p => o[p.type] = p.value); if (lang === 'pa') { const dt = dateObj(d); if (/M\d\d/.test(o.month || '')) o.month = PA_M[dt.getMonth()]; if (/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)/.test(o.weekday || '')) o.weekday = PA_W[dt.getDay()]; } } catch (e) { } return o; }
function slugify(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48); }
function uid(p = 'id') { return p + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3); }
function addDays(d, n) { const x = dateObj(d); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
function mix(a, b, t) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const c = s => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t); return '#' + [16, 8, 0].map(s => c(s).toString(16).padStart(2, '0')).join(''); }

/* ----- default content ----- */
function defaultEvents(tpl, date) {
  return (EVENT_SETS[tpl.es] || EVENT_SETS.default).map(type => {
    const et = EVENT_TYPES[type] || EVENT_TYPES.custom;
    return { id: uid('e'), type, title: '', date: addDays(date, et.off), time: et.time, venue: '', addr: '', note: '', photo: '', show: true };
  });
}
const SOUTH_LANG = { 'sd-temple': 'ta', 'sd-kanjivaram': 'te', 'sd-banana': 'ml', 'sd-jasmine': 'kn', 'sd-kolam': 'ta' };
const tplLang = tpl => SOUTH_LANG[tpl.id] || (THEME_LANGS[tpl.theme] || ['en'])[0];
const tplLangs = tpl => { const l = tplLang(tpl), a = [l, 'en', ...(THEME_LANGS[tpl.theme] || []), ...LANGS.map(x => x.k)]; return [...new Set(a)]; };
const NAME_B = { pa: 'ਆਰੋਹੀ', bn: 'আরোহী', ta: 'ஆரோஹி', te: 'ఆరోహి', kn: 'ಆರೋಹಿ', ml: 'ആരോഹി', ur: 'آروہی' }, NAME_G = { pa: 'ਵਿਹਾਨ', bn: 'বিহান', ta: 'விஹான்', te: 'విహాన్', kn: 'ವಿಹಾನ್', ml: 'വിഹാൻ', ur: 'وہان' };
function sampleData(tpl, over = {}) {
  const date = '2027-04-25';
  const d = {
    v: 1, lang: tplLang(tpl), langs: tplLangs(tpl), order: 'bride',
    bride: { name: { ...NAME_B, en: 'Aarohi', mr: 'आरोही', hi: 'आरोही', gu: 'આરોહી' }, parents: { en: 'Mr. & Mrs. Deshmukh', mr: 'श्री. व सौ. देशमुख', hi: 'श्री व श्रीमती देशमुख', gu: 'શ્રી અને શ્રીમતી દેશમુખ' }, photo: '' },
    groom: { name: { ...NAME_G, en: 'Vihaan', mr: 'विहान', hi: 'विहान', gu: 'વિહાન' }, parents: { en: 'Mr. & Mrs. Kulkarni', mr: 'श्री. व सौ. कुलकर्णी', hi: 'श्री व श्रीमती कुलकर्णी', gu: 'શ્રી અને શ્રીમતી કુલકર્ણી' }, photo: '' },
    couplePhoto: '', date, time: '11:00', msg: {}, thanks: {}, hashtag: '#AarohiWedsVihaan',
    families: { bride: { en: 'Deshmukh Family' }, groom: { en: 'Kulkarni Family' } },
    venue: { name: { en: 'Heritage Palace Lawns' }, addr: { en: 'Baner Road, Pune, Maharashtra 411045' }, query: 'Baner Road, Pune', photo: '' },
    events: defaultEvents(tpl, date),
    story: [{ id: uid('s'), date: { en: 'June 2022' }, title: {}, text: {}, photo: '' }, { id: uid('s'), date: { en: 'December 2025' }, title: {}, text: {}, photo: '' }, { id: uid('s'), date: { en: 'January 2027' }, title: {}, text: {}, photo: '' }],
    gallery: [],
    sections: { couple: true, story: true, events: true, venue: true, countdown: true, rsvp: true, gallery: true },
    style: { font: '', pal: {}, fr: '', m: '', bg: '', fx: '', an: '', animOn: true, bl: '', en: '', se: '', hero: '', ev: '', cp: '', sh: '' },
    rsvp: { on: true, whatsapp: '', meals: ['veg', 'nonveg', 'jain'], askMeal: true, by: '', max: 8 },
    music: { on: false, kind: 'raga', url: '' }
  };
  return Object.assign(d, over);
}
function cfg(inv) { // resolved template config with customisations applied
  const d = inv.data, t = TPL[inv.templateId] || TEMPLATES[0], s = d.style || {};
  const pal = t.pal.slice(); const P = s.pal || {};
  ['bg', 'bg2', 'ink', 'ac', 'ac2', 'card'].forEach((k, i) => { if (P[k]) pal[i] = P[k]; });
  return { t, pal, f: s.font || t.f, fr: s.fr || t.fr, m: s.m || t.m, bg: s.bg || t.bg, fx: s.fx || t.fx, an: s.an || t.an, bl: s.bl || t.bl, en: s.en || t.en, se: s.se || t.se, hero: s.hero === 'none' ? '' : (s.hero !== undefined && s.hero !== '' ? s.hero : t.h), ev: s.ev || t.ev, cp: s.cp || t.cp, sh: s.sh || t.sh, c: s.cover || t.c, anim: s.animOn !== false, st: t.st, co: t.co, dv: t.dv, sky: t.sky, ec: t.ec };
}
function names(inv, lang) {
  const d = inv.data, b = rs(d.bride.name, lang) || 'Bride', g = rs(d.groom.name, lang) || 'Groom';
  return d.order === 'groom' ? { first: g, second: b, b, g, order: 'groom' } : { first: b, second: g, b, g, order: 'bride' };
}
const initial = s => { const ch = Array.from(String(s || '').trim())[0] || ''; return ch.toUpperCase(); };
function monogram(inv, lang) { const n = names(inv, 'en'); const n2 = names(inv, lang); return initial(n.first) && initial(n.second) ? (/[A-Za-z]/.test(n.first) ? initial(n.first) + '&' + initial(n.second) : initial(n2.first) + '&' + initial(n2.second)) : 'K'; }

/* ----- markup helpers ----- */
const rv = (i = 0, kind) => `class="rv" ${kind ? `data-rv="${kind}"` : ''} style="--i:${i}"`;
function chars(s) { s = String(s); if (/[^\u0000-\u024F\s]/.test(s)) return s.split(/\s+/).map((w, i) => `<span class="ch" style="--ci:${i * 3}">${esc(w)}</span>`).join(' '); return Array.from(s).map((c, i) => c === ' ' ? ' ' : `<span class="ch" style="--ci:${i}">${esc(c)}</span>`).join(''); }
function frameHTML(C) {
  const k = C.fr; if (k === 'none') return '';
  const [bg, bg2, ink, ac, ac2, card] = C.pal;
  if (k === 'floralimg') return `<div class="frame fl" data-k="floralimg"><img class="fi tl" src="${img('cornerTL')}" alt=""><img class="fi tr" src="${img('cornerTR')}" alt=""><img class="fi bl" src="${img('cornerBL1')}" alt=""><img class="fi br" src="${img('cornerBR1')}" alt=""></div>`;
  const e = ART.edgeURI(k, ac, ac2, card), h = ART.EDGEH[k] || 14;
  const strips = e ? `<i class="fe t" style="background-image:url('${e}');--eh:${h}px"></i><i class="fe b" style="background-image:url('${e}');--eh:${h}px"></i>` : '';
  return `<div class="frame" data-k="${k}">${strips}${['tl', 'tr', 'bl', 'br'].map(p => `<i class="fc ${p}">${ART.corner(C.co, ac, ac2)}</i>`).join('')}</div>`;
}
function blessingHTML(C, lang) {
  const b = BLESSINGS[C.bl]; if (!b || C.bl === 'none') return '';
  const [, , , ac, ac2] = C.pal;
  let h = '';
  if (b.img) h += `<img class="bl-img" src="${img(b.img)}" alt="">`;
  if (b.art) h += `<span class="bl-art">${ART.motif(b.art, ac, ac2)}</span>`;
  if (b.glyph) h += `<span class="bl-glyph" data-g="${C.bl}">${esc(b.glyph)}</span>`;
  return `<div class="bless rv" style="--i:0">${h}</div>`;
}
function photoSrc(inv, who) { const p = inv.data[who].photo; return p ? { src: p, own: true } : { src: img(who === 'bride' ? 'bride' : 'groom'), own: false }; }
function heroHTML(inv, C, cls = '') {
  const d = inv.data;
  if (d.couplePhoto) return `<div class="cv-hero own ${cls}"><img src="${esc(d.couplePhoto)}" alt=""></div>`;
  if (!C.hero) return `<div class="cv-hero art ${cls}">${ART.motif(C.m, C.pal[3], C.pal[4])}</div>`;
  return `<div class="cv-hero ${cls}"><img src="${img(C.hero)}" alt=""></div>`;
}
function datebHTML(inv, lang) {
  const p = dateParts(inv.data.date, lang), tm = fmtTime(inv.data.time, lang);
  return `<div class="dateb rv" style="--i:6"><span class="dm">${esc(p.month || '')}</span><span class="dd">${esc(p.day || '')}</span><span class="dy">${esc(p.year || '')}</span></div><div class="dw rv" style="--i:7">${esc(p.weekday || '')}${tm ? ' · ' + esc(tm) : ''}</div>`;
}
function namesH1(inv, lang) { const n = names(inv, lang); return `<h1 class="names"><span class="nm n1">${chars(n.first)}</span><span class="amp">&amp;</span><span class="nm n2">${chars(n.second)}</span></h1>`; }
function famHTML(inv, lang) {
  const d = inv.data, fb = rs(d.families.bride, lang), fg = rs(d.families.groom, lang);
  if (!fb && !fg) return '';
  return `<div class="fam rv" style="--i:8"><div><small>${esc(T_(lang, 'brideSide'))}</small><b>${esc(fb)}</b></div><i></i><div><small>${esc(T_(lang, 'groomSide'))}</small><b>${esc(fg)}</b></div></div>`;
}
const fxHTML = fx => fx === 'none' ? '' : `<div class="fx" data-fx="${fx}" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--x:${(i * 6.4 + (i % 3) * 3) % 100}%;--dl:${((i * 1.37) % 9).toFixed(1)}s;--du:${(7 + (i * 3) % 7)}s;--sz:${8 + (i * 5) % 14}px;--r:${(i * 47) % 360}deg"></i>`).join('')}</div>`;
const scrollHint = lang => `<div class="shint" aria-hidden="true"><span>${esc(T_(lang, 'scroll'))}</span><i></i></div>`;
function skyHTML(C, cls) { return `<div class="sky ${cls || ''}">${ART.skyline(C.sky || 'palace', C.pal[3], C.pal[4])}</div>`; }
function stackDecor(inv, C) {
  const th = C.t.theme, id = C.t.id;
  if (['mr-haldi', 'fl-marigold'].includes(id)) return `<div class="sd garl"><img class="sw a" src="${img('garlandsMarig')}" alt=""><img class="sw b" src="${img('garlandsMarig')}" alt=""></div>`;
  if (id === 'sd-jasmine') return `<div class="sd garl"><img class="sw a" src="${img('garlandPair')}" alt=""><img class="sw b" src="${img('garlandPair')}" alt=""><img class="sw c" src="${img('garlandPair')}" alt=""></div>`;
  if (id === 'pb-phulkari') return `<div class="sd tor"><img class="sw a" src="${img('hangL')}" alt=""><img class="sw b" src="${img('hangR')}" alt=""></div><div class="sd band"><img src="${img('garlandBand')}" alt=""></div>`;
  if (id === 'fl-watercolor') return `<div class="sd tor"><img class="sw a big" src="${img('cornerTL')}" alt=""><img class="sw b big" src="${img('cornerTR')}" alt=""></div><div class="sd bq"><img src="${img('bouquet2')}" alt=""></div>`;
  if (id === 'lux-peacock') return `<div class="sd pk">${ART.motif('peacock', C.pal[3], C.pal[4])}</div>`;
  if (id === 'gj-kutch') return `<div class="sd lan"><img class="sw a" src="${img('lantern')}" alt=""><img class="sw b" src="${img('lantern')}" alt=""></div>`;
  return `<div class="sd tor"><img class="sw a" src="${img('toranTL')}" alt=""><img class="sw b mir" src="${img('toranTL')}" alt=""></div>`;
}

/* ----- COVER ----- */
function coverHTML(inv, C, lang) {
  const d = inv.data, v = C.c, n = names(inv, lang);
  const msg = rd(d.msg, lang, T_(lang, 'msgDefault'));
  const bless = blessingHTML(C, lang), nm = namesH1(inv, lang), date = datebHTML(inv, lang), fam = famHTML(inv, lang), hero = heroHTML(inv, C);
  const eyebrow = `<p class="eyebrow rv" style="--i:1">${esc(T_(lang, 'together'))}</p>`;
  const invite = `<p class="invite rv" style="--i:4">${esc(T_(lang, 'invite'))}</p>`;
  const msgP = `<p class="msg rv" style="--i:5">${esc(msg)}</p>`;
  const frame = frameHTML(C), fx = fxHTML(C.fx), hint = scrollHint(lang);
  const std = `${bless}${eyebrow}${nm}${invite}`;
  let inner = '';
  switch (v) {
    case 'arch': inner = `${frame}<div class="cv-in">${bless}${eyebrow}<div class="archw sh-${C.sh} rv" style="--i:2"><div class="archin">${hero}</div></div>${nm}${date}${msgP}${fam}</div>`; break;
    case 'stack': inner = `${stackDecor(inv, C)}<div class="cv-in">${eyebrow}${nm}<div class="ormo rv" style="--i:3">${ART.divider(C.dv, C.pal[3], C.pal[4])}</div>${hero}${date}${msgP}${fam}</div>`; break;
    case 'palace': inner = `<div class="sun"></div><div class="cv-in">${bless}${eyebrow}${nm}${date}</div><div class="stage">${skyHTML(C)}${hero}</div><div class="cv-msg">${msgP}${fam}</div>`; break;
    case 'split': inner = `<div class="sp-l"><div class="sp-art">${ART.motif(C.m, C.pal[3], C.pal[4])}</div>${hero}</div><div class="sp-r cv-in">${bless}${eyebrow}${nm}${invite}${date}${msgP}${fam}</div>`; break;
    case 'circle': inner = `${frame}<div class="cv-in"><div class="medal rv" style="--i:1"><div class="mandala">${ART.motif(C.m, C.pal[3], C.pal[4])}</div><div class="mph">${hero}</div></div>${bless}${nm}${invite}${date}${msgP}${fam}</div>`; break;
    case 'seal': inner = `${frame}<div class="cv-in">${bless}${eyebrow}<div class="monoring rv" style="--i:2"><div class="mandala">${ART.motif(C.m, C.pal[3], C.pal[4])}</div><b>${esc(monogram(inv, lang))}</b></div>${nm}${invite}${date}${msgP}${fam}</div>`; break;
    case 'editorial': inner = `<div class="cv-in"><p class="eyebrow rv" style="--i:0">${esc(T_(lang, 'saveDate'))}</p>${nm}<div class="ed-row">${hero}<div class="ed-side">${date}${invite}</div></div>${msgP}${fam}</div>`; break;
    case 'full': inner = `<div class="fullbg">${C.hero === 'banner' && !d.couplePhoto ? `<img src="${img('banner')}" alt="">` : hero}</div><div class="cv-in">${bless}${eyebrow}${nm}${date}${msgP}</div>`; break;
    case 'diptych': { const pb = photoSrc(inv, 'bride'), pg = photoSrc(inv, 'groom'); inner = `${frame}<div class="cv-in">${eyebrow}<div class="dip rv" style="--i:2"><figure class="dipf sh-${C.sh}"><div class="archin ${pb.own ? 'own' : ''}"><img src="${esc(pb.src)}" alt=""></div><figcaption>${esc(n.b)}</figcaption></figure><div class="dipm">${ART.motif(C.m, C.pal[3], C.pal[4])}</div><figure class="dipf sh-${C.sh}"><div class="archin ${pg.own ? 'own' : ''}"><img src="${esc(pg.src)}" alt=""></div><figcaption>${esc(n.g)}</figcaption></figure></div>${invite}${date}${msgP}${fam}</div>`; break; }
    case 'temple': inner = `${frame}<div class="tempsky">${skyHTML(C, 'top')}</div><div class="cv-in">${bless}${eyebrow}${nm}${hero}${date}${msgP}${fam}</div>`; break;
    case 'postcard': inner = `<div class="pcard rv" style="--i:1"><div class="stamp">${ART.motif(C.m, C.pal[3], C.pal[4])}<small>${esc(T_(lang, 'saveDate'))}</small></div><div class="pc-in">${bless}${eyebrow}${nm}${invite}${hero}${date}</div></div><div class="stage">${skyHTML(C)}</div><div class="cv-msg">${msgP}</div>`; break;
    default: inner = `${frame}<div class="cv-in">${bless}${eyebrow}${nm}${invite}${hero}${date}${msgP}${fam}</div>`;
  }
  return `<section class="s-cover c-${v}" id="top">${fx}${inner}${hint}</section>`;
}

/* ----- section heading ----- */
function shead(C, lang, eyebrow, title, sub) {
  return `<header class="sh"><p class="eyebrow rv" style="--i:0">${esc(eyebrow)}</p><h2 class="rv" style="--i:1">${esc(title)}</h2><div class="ormo rv" style="--i:2">${ART.divider(C.dv, C.pal[3], C.pal[4])}</div>${sub ? `<p class="sub rv" style="--i:3">${esc(sub)}</p>` : ''}</header>`;
}
/* ----- COUPLE ----- */
function photoHTML(inv, C, who, extra = '') {
  const p = photoSrc(inv, who);
  return `<div class="phw sh-${C.sh} ${extra}"><div class="ph ${p.own ? 'own' : 'art'}"><img src="${esc(p.src)}" alt="${esc(who)}" loading="lazy"></div></div>`;
}
function coupleHTML(inv, C, lang) {
  const d = inv.data, n = names(inv, lang);
  const card = (who, role, i) => {
    const nm = rs(d[who].name, lang), par = rs(d[who].parents, lang), bio = rs(d[who].bio, lang);
    return `<article class="rv cp-card" style="--i:${i}"><div class="cp-ph">${photoHTML(inv, C, who)}</div><p class="role">${esc(T_(lang, role))}</p><h3>${esc(nm)}</h3>${par ? `<p class="par"><small>${esc(T_(lang, who === 'bride' ? 'dOf' : 'sOf'))}</small> ${esc(par)}</p>` : ''}${bio ? `<p class="bio">${esc(bio)}</p>` : ''}</article>`;
  };
  const order = d.order === 'groom' ? ['groom', 'bride'] : ['bride', 'groom'];
  const mid = `<div class="cp-mid rv" style="--i:2">${ART.motif(C.m, C.pal[3], C.pal[4])}<span>&amp;</span></div>`;
  return `<section class="sec s-couple cp-${C.cp}" id="couple">${shead(C, lang, T_(lang, 'coupleT'), T_(lang, 'weds'), T_(lang, 'coupleS'))}<div class="cp-grid">${card(order[0], order[0], 1)}${mid}${card(order[1], order[1], 3)}</div></section>`;
}
/* ----- STORY ----- */
function storyHTML(inv, C, lang) {
  const d = inv.data; const defs = [[T_(lang, 'story1'), T_(lang, 'story1t')], [T_(lang, 'story2'), T_(lang, 'story2t')], [T_(lang, 'story3'), T_(lang, 'story3t')]];
  const items = d.story.map((s, i) => {
    const df = defs[i] || ['', ''];
    const title = rd(s.title, lang, df[0]), text = rd(s.text, lang, df[1]), dt = rs(s.date, lang);
    const ph = s.photo ? `<div class="st-ph"><img src="${esc(s.photo)}" alt="" loading="lazy"></div>` : `<div class="st-ic">${ART.motif(['lotus', 'rose', 'diya', 'paisley', 'star'][i % 5], C.pal[3], C.pal[4])}</div>`;
    return `<article class="st-it rv" style="--i:${Math.min(i, 3)}" data-rv="${C.st === 'alt' ? (i % 2 ? 'right' : 'left') : ''}"><div class="st-dot"><i></i></div>${ph}<div class="st-tx"><span class="st-d">${esc(dt)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></div></article>`;
  }).join('');
  return `<section class="sec s-story st-${C.st}" id="story">${shead(C, lang, T_(lang, 'storyS'), T_(lang, 'storyT'))}<div class="st-list">${items}</div></section>`;
}
/* ----- EVENTS ----- */
function gcalURL(inv, ev, lang) {
  const s = dateObj(ev.date, ev.time || '10:00'), e = new Date(s.getTime() + 3 * 3600e3);
  const f = x => x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0') + 'T' + String(x.getHours()).padStart(2, '0') + String(x.getMinutes()).padStart(2, '0') + '00';
  const n = names(inv, 'en'); const title = `${evTitle(ev, lang)} – ${n.b} & ${n.g}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${f(s)}/${f(e)}&location=${encodeURIComponent(rs(ev.addr, lang) || rs(inv.data.venue.addr, lang) || '')}`;
}
const evTitle = (ev, lang) => rs(ev.title, lang) || (TR[lang].ev[ev.type] || TR.en.ev[ev.type] || TR[lang].ev.custom);
const mapsDir = q => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(q);
function eventsHTML(inv, C, lang) {
  const d = inv.data, evs = d.events.filter(e => e.show !== false);
  if (!evs.length) return '';
  const ac = C.pal[3], ac2 = C.pal[4];
  const card = (ev, i) => {
    const t = evTitle(ev, lang), p = dateParts(ev.date, lang), tm = fmtTime(ev.time, lang), et = EVENT_TYPES[ev.type] || EVENT_TYPES.custom;
    const vn = rs(ev.venue, lang) || rs(d.venue.name, lang), ad = rs(ev.addr, lang) || rs(d.venue.addr, lang), note = rs(ev.note, lang);
    const src = ev.photo || img(et.img);
    const pic = `<div class="ev-pic ${ev.photo ? 'own' : ''}"><img src="${esc(src)}" alt="" loading="lazy"></div>`;
    const rows = `<ul class="ev-rows"><li><span class="ic">${ART.calIcon(ac)}</span><span><small>${esc(T_(lang, 'date'))}</small>${esc(p.weekday || '')}, ${esc(fmtDate(ev.date, lang))}</span></li><li><span class="ic">${ART.clockIcon(ac)}</span><span><small>${esc(T_(lang, 'time'))}</small>${esc(tm)}</span></li>${vn || ad ? `<li><span class="ic">${ART.pinIcon(ac)}</span><span><small>${esc(T_(lang, 'venue'))}</small>${esc(vn)}${ad && ad !== vn ? `<br><em>${esc(ad)}</em>` : ''}</span></li>` : ''}</ul>`;
    const links = `<div class="ev-links"><a href="${esc(gcalURL(inv, ev, lang))}" target="_blank" rel="noopener">${esc(T_(lang, 'addCal'))}</a>${ad ? `<a href="${esc(mapsDir(ad))}" target="_blank" rel="noopener">${esc(T_(lang, 'getDir'))}</a>` : ''}</div>`;
    const noteH = note ? `<p class="ev-note">${esc(note)}</p>` : '';
    const ic = `<span class="ev-ic">${ART.evIcon(ev.type, ac)}</span>`;
    const dayBig = `<div class="ev-date"><b>${esc(p.day || '')}</b><span>${esc(p.month || '')}</span><small>${esc(p.year || '')}</small></div>`;
    switch (C.ev) {
      case 'timeline': return `<article class="ev ev-tl rv" data-rv="${i % 2 ? 'right' : 'left'}"><div class="tl-dot">${ic}</div><div class="tl-card">${pic}<div class="tl-tx"><h3>${esc(t)}</h3>${rows}${noteH}${links}</div></div></article>`;
      case 'arches': return `<article class="ev ev-ar rv" style="--i:${i % 3}"><div class="ar-pic sh-arch">${pic}</div><h3>${esc(t)}</h3>${rows}${noteH}${links}</article>`;
      case 'alternate': return `<article class="ev ev-al rv" data-rv="${i % 2 ? 'right' : 'left'}"><span class="al-n">${String(i + 1).padStart(2, '0')}</span>${pic}<div class="al-tx"><h3>${esc(t)}</h3>${rows}${noteH}${links}</div></article>`;
      case 'ticket': return `<article class="ev ev-tk rv" style="--i:${i % 3}">${dayBig}<div class="tk-main"><h3>${esc(t)}</h3>${rows}${noteH}${links}</div><div class="tk-pic">${pic}</div></article>`;
      case 'ribbon': return `<article class="ev ev-rb rv" style="--i:${i % 3}"><div class="rb-head"><h3>${esc(t)}</h3></div>${pic}<div class="rb-body">${rows}${noteH}${links}</div></article>`;
      case 'polaroid': return `<article class="ev ev-pl rv" data-rv="zoom" style="--i:${i % 3};--tilt:${[-2.4, 1.8, -1.2, 2.6, -2][i % 5]}deg"><div class="pl-pic">${pic}</div><h3>${esc(t)}</h3>${rows}${noteH}${links}</article>`;
      default: return `<article class="ev ev-cd rv" style="--i:${i % 3}">${pic}<div class="cd-in">${ic}<h3>${esc(t)}</h3>${rows}${noteH}${links}</div></article>`;
    }
  };
  return `<section class="sec s-events evl-${C.ev}" id="events">${shead(C, lang, T_(lang, 'eventsS'), T_(lang, 'eventsT'))}<div class="ev-list">${evs.map(card).join('')}</div></section>`;
}
/* ----- VENUE ----- */
function venueHTML(inv, C, lang) {
  const d = inv.data, v = d.venue, name = rs(v.name, lang), addr = rs(v.addr, lang), q = v.query || [name, addr].filter(Boolean).join(', ');
  const photo = v.photo || img('pathway');
  const map = q && !inv._static ? `<div class="map"><iframe title="map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${esc(v.mapEmbed || 'https://maps.google.com/maps?q=' + encodeURIComponent(q) + '&z=15&output=embed')}"></iframe></div>` : '';
  return `<section class="sec s-venue" id="venue">${shead(C, lang, T_(lang, 'venueS'), T_(lang, 'venueT'))}<div class="ve-grid"><div class="ve-ph rv" data-rv="left"><img src="${esc(photo)}" alt="" loading="lazy"></div><div class="ve-tx rv" data-rv="right"><h3>${esc(name)}</h3><p class="addr">${esc(addr)}</p><div class="btns"><a class="btn" href="${esc(v.mapUrl || mapsDir(q))}" target="_blank" rel="noopener">${esc(T_(lang, 'getDir'))}</a><a class="btn ghost" href="${esc('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q))}" target="_blank" rel="noopener">${esc(T_(lang, 'openMap'))}</a></div></div></div>${map ? `<div class="rv" style="--i:2">${map}</div>` : ''}</section>`;
}
function countHTML(inv, C, lang) {
  return `<section class="sec s-count" id="count" data-target="${esc(inv.data.date + 'T' + (inv.data.time || '00:00'))}">${shead(C, lang, T_(lang, 'countS'), T_(lang, 'countT'))}<div class="cd rv" style="--i:2">${['days', 'hours', 'minutes', 'seconds'].map(k => `<div class="cdu"><b data-u="${k}">00</b><span>${esc(T_(lang, k))}</span></div>`).join('')}</div></section>`;
}
function galleryHTML(inv, C, lang) {
  const g = inv.data.gallery || []; if (!g.length) return '';
  return `<section class="sec s-gal" id="gallery">${shead(C, lang, T_(lang, 'storyS'), T_(lang, 'momentsT'))}<div class="gal">${g.map((s, i) => `<figure class="rv" data-rv="zoom" style="--i:${i % 4}"><img src="${esc(s)}" alt="" loading="lazy"></figure>`).join('')}</div></section>`;
}
function rsvpHTML(inv, C, lang) {
  const r = inv.data.rsvp; const adv = inv._adv !== false;
  const by = r.by ? `<p class="rsvp-by">${esc(T_(lang, 'rsvpBy'))}: <b>${esc(fmtDate(r.by, lang))}</b></p>` : '';
  const meals = (r.meals || []).map(m => `<option value="${m}">${esc(T_(lang, m))}</option>`).join('');
  if (r.on === false) {
    return r.whatsapp ? `<section class="sec s-rsvp" id="rsvp">${shead(C, lang, T_(lang, 'rsvpS'), T_(lang, 'rsvpT'))}<div class="btns c rv"><a class="btn" href="https://wa.me/${esc(String(r.whatsapp).replace(/\D/g, ''))}" target="_blank" rel="noopener">${esc(T_(lang, 'contactHost'))}</a></div></section>` : '';
  }
  return `<section class="sec s-rsvp" id="rsvp">${shead(C, lang, T_(lang, 'rsvpS'), T_(lang, 'rsvpT'))}${by}
  <form class="rsvp rv" style="--i:2" novalidate>
    <label class="f"><span>${esc(T_(lang, 'name'))}</span><input name="name" required autocomplete="name"></label>
    <label class="f"><span>${esc(T_(lang, 'phone'))}</span><input name="phone" inputmode="tel" autocomplete="tel"></label>
    <fieldset class="f att"><legend>${esc(T_(lang, 'attend'))}</legend>
      <label><input type="radio" name="att" value="yes" checked><i>${esc(T_(lang, 'yes'))}</i></label>
      <label><input type="radio" name="att" value="maybe"><i>${esc(T_(lang, 'maybe'))}</i></label>
      <label><input type="radio" name="att" value="no"><i>${esc(T_(lang, 'no'))}</i></label></fieldset>
    <div class="row2"><label class="f"><span>${esc(T_(lang, 'guests'))}</span><select name="guests">${Array.from({ length: r.max || 8 }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></label>
    ${r.askMeal !== false && adv && meals ? `<label class="f"><span>${esc(T_(lang, 'meal'))}</span><select name="meal">${meals}</select></label>` : ''}</div>
    <label class="f"><span>${esc(T_(lang, 'msg'))}</span><textarea name="message" rows="3"></textarea></label>
    <p class="err" hidden>${esc(T_(lang, 'required'))}</p>
    <button class="btn" type="submit">${esc(T_(lang, 'send'))}</button>
    <div class="ok" hidden><p>${esc(T_(lang, 'sent'))}</p><a class="btn ghost wa" target="_blank" rel="noopener" href="#">${esc(T_(lang, 'waBtn'))}</a></div>
  </form></section>`;
}
function thanksHTML(inv, C, lang) {
  const d = inv.data, n = names(inv, lang), msg = rd(d.thanks, lang, T_(lang, 'thanksDefault'));
  return `<section class="sec s-thanks" id="thanks">${fxHTML(C.fx === 'none' ? 'petals' : C.fx)}<div class="th-in"><img class="th-decor rv" style="--i:0" alt="" src="${img(['floral', 'modern', 'destination'].includes(C.t.theme) ? 'bouquet' : 'marigold')}"><div class="th-hero rv" style="--i:0">${ART.motif(C.m, C.pal[3], C.pal[4])}</div><p class="eyebrow rv" style="--i:1">${esc(T_(lang, 'thanksT'))}</p><p class="th-msg rv" style="--i:2">${esc(msg)}</p><p class="th-love rv" style="--i:3">${esc(T_(lang, 'withLove'))}</p><h2 class="th-names rv" style="--i:4"><span>${esc(n.first)}</span> <em>&amp;</em> <span>${esc(n.second)}</span></h2>${d.hashtag ? `<p class="hash rv" style="--i:5">${esc(d.hashtag)}</p>` : ''}<div class="btns c rv" style="--i:6"><a class="btn wa-share" target="_blank" rel="noopener" href="#">${esc(T_(lang, 'share'))}</a></div><p class="made">Made with <a href="/" target="_top">OM Designs</a></p></div></section>`;
}

/* ----- ENVELOPE / DOORS / CURTAIN ----- */
function sealHTML(inv, C, lang) {
  const m = monogram(inv, lang);
  return `<button class="seal se-${C.se}" type="button" aria-label="${esc(T_(lang, 'open'))}"><span class="se-bg">${C.se === 'lotus' ? ART.motif('lotus', 'rgba(255,255,255,.55)', 'rgba(255,255,255,.9)') : ''}</span><b>${esc(m)}</b></button>`;
}
function envelopeHTML(inv, C, lang) {
  const n = names(inv, lang), ec = C.ec && C.ec.length ? C.ec : [C.pal[4], mix(C.pal[4], '#000000', .25), C.pal[1]];
  const common = `<p class="env-t1">${esc(T_(lang, 'cordial'))}</p><p class="env-t2">${esc(n.first)} &amp; ${esc(n.second)}</p>`;
  const btn = `<button class="env-open" type="button">${esc(T_(lang, 'open'))}</button>`;
  const st = inv.data.style || {}, ov = st.envc || {};
  const style = `--ef:${ov.f || ec[0]};--eb:${ov.b || ec[1]};--el:${ov.l || ec[2]}`;
  const ed = st.envd || ENV_DEFAULT[C.t.t] || 'plain';
  const p = dateParts(inv.data.date, lang);
  if (C.en === 'doors') return `<div class="envl en-doors" style="${style}"><div class="gate"><div class="door l"><div class="dpat">${ART.motif(C.m, 'rgba(255,255,255,.35)', 'rgba(255,255,255,.6)')}</div></div><div class="door r"><div class="dpat">${ART.motif(C.m, 'rgba(255,255,255,.35)', 'rgba(255,255,255,.6)')}</div></div><div class="gl"></div></div><div class="gate-c">${sealHTML(inv, C, lang)}${common}${btn}</div></div>`;
  if (C.en === 'curtain') return `<div class="envl en-curtain" style="${style}"><div class="curt l"></div><div class="curt r"></div><div class="spot"></div><div class="gate-c">${sealHTML(inv, C, lang)}${common}${btn}</div></div>`;
  return `<div class="envl en-env" data-ed="${ed}" style="${style}"><div class="env-wrap"><div class="env-top">${common}</div><div class="env-stage"><div class="env-card"><div class="ec-in"><small>${esc(T_(lang, 'saveDate'))}</small><b>${esc(n.first)}</b><i>&amp;</i><b>${esc(n.second)}</b><span>${esc((p.day || '') + ' ' + (p.month || ''))}</span></div></div><div class="env-back"></div><div class="env-flap"></div><div class="env-front"></div>${sealHTML(inv, C, lang)}</div>${btn}</div></div>`;
}

/* ----- ROOT ----- */
function langBar(inv, lang) {
  const ls = (inv.data.langs || ['en']).filter(k => LANGS.find(l => l.k === k)); if (ls.length < 2) return '';
  const cur = LANGS.find(l => l.k === lang) || LANGS[0];
  return `<div class="lbar"><button type="button" class="lb-t" aria-haspopup="true" aria-expanded="false" title="${esc(T_(lang, 'lang'))}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg><span>${esc(cur.short)}</span></button><div class="lb-pop" role="menu" hidden>${ls.map(k => { const L = LANGS.find(l => l.k === k); return `<button type="button" role="menuitem" data-l="${k}" class="${k === lang ? 'on' : ''}">${esc(L.label)}</button>`; }).join('')}</div></div>`;
}
function invStyle(inv, C) {
  const [bg, bg2, ink, ac, ac2, card] = C.pal, fs = FONTSETS[C.f] || FONTSETS.royal;
  const pat = ART.bgPattern(C.bg, ac, C.t.dark ? .1 : .13);
  return `--bg:${bg};--bg2:${bg2};--ink:${ink};--soft:${hexA(ink, .72)};--line:${hexA(ac, .45)};--ac:${ac};--ac2:${ac2};--card:${card};--on:${C.t.dark ? bg : '#fff'};--disp:${fs.disp};--script:${fs.script};--body:${fs.body};${pat ? `--pat:url("${pat}");` : '--pat:none;'}`;
}
function sectionsHTML(inv, C, lang) {
  const s = inv.data.sections || {}, SEC = {
    cover: () => coverHTML(inv, C, lang),
    couple: () => s.couple !== false ? coupleHTML(inv, C, lang) : '',
    story: () => s.story !== false && inv.data.story.length ? storyHTML(inv, C, lang) : '',
    events: () => s.events !== false ? eventsHTML(inv, C, lang) : '',
    venue: () => s.venue !== false ? venueHTML(inv, C, lang) : '',
    countdown: () => s.countdown !== false ? countHTML(inv, C, lang) : '',
    gallery: () => s.gallery !== false ? galleryHTML(inv, C, lang) : '',
    thanks: () => thanksHTML(inv, C, lang)
  };
  // a design made in the admin studio may define its own list of pages (sections) and their order
  const order = Array.isArray(C.t.pages) && C.t.pages.length ? C.t.pages : ['cover', 'couple', 'story', 'events', 'venue', 'countdown', 'gallery', 'thanks'];
  return order.map(k => SEC[k] ? SEC[k]() : '').join('');
}

const Inv = {
  ensureDefs(doc) { if (!doc.getElementById('kdefs')) { const d = doc.createElement('div'); d.id = 'kdefs'; d.innerHTML = ART.DEFS; doc.body.prepend(d); } },
  /* fill element `el` with the invitation. opts: {envelope, lang, thumb, doc} */
  render(el, inv, opts = {}) {
    window.__IMGOV = Object.assign({}, (TPL[inv.templateId] || {}).imgs, (inv.data.style && inv.data.style.imgs) || {});
    const C = cfg(inv), lang = opts.lang || inv.data.lang || 'en';
    el.className = 'inv' + (opts.thumb ? ' thumb' : '') + (inv.data.style.animOn === false ? ' noanim' : '') + (opts.envelope ? ' locked' : ' opened');
    el.dataset.lang = lang; el.dataset.tid = C.t.id; el.dataset.cover = C.c; el.dataset.frame = C.fr; el.dataset.an = C.an; el.dataset.ev = C.ev; el.dataset.dark = C.t.dark ? '1' : '0';
    el.setAttribute('style', invStyle(inv, C));
    el._inv = inv; el._opts = opts; el._lang = lang;
    const body = opts.thumb ? coverHTML(inv, C, lang) : sectionsHTML(inv, C, lang);
    el.innerHTML = (opts.thumb ? '' : langBar(inv, lang) + (inv.data.music && inv.data.music.on ? `<button class="mbtn" type="button" aria-label="Music" title="${esc(T_(lang, 'music'))}"><i></i><i></i><i></i></button>` : '')) + `<div class="inv-main">${body}</div>` + (opts.envelope && !opts.thumb ? envelopeHTML(inv, C, lang) : '');
    if (!opts.thumb) Inv.bind(el);
    else el.querySelectorAll('.ch').forEach(c => c.classList.add('go'));
    return el;
  },
  /* re-render keeping scroll (used for live preview) */
  refresh(el, inv, opts) {
    const win = el.ownerDocument.defaultView, y = win.scrollY, o = Object.assign({}, el._opts || {}, opts || {});
    if (el._timer) clearInterval(el._timer); if (el._io) el._io.disconnect();
    const wasOpen = !el.classList.contains('locked'); o.envelope = o.envelope && !wasOpen ? true : false;
    Inv.render(el, inv, o); win.scrollTo(0, y);
  },
  bind(el) {
    const doc = el.ownerDocument, win = doc.defaultView, inv = el._inv, lang = el._lang, opts = el._opts, C = cfg(inv);
    const animOn = inv.data.style.animOn !== false && !(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
    /* reveal on scroll */
    const rvs = el.querySelectorAll('.rv');
    const observe = () => {
      if (!animOn) { rvs.forEach(x => x.classList.add('in')); }
      else if ('IntersectionObserver' in win) {
        const io = new win.IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .1, rootMargin: '0px 0px -4% 0px' });
        rvs.forEach(x => io.observe(x)); el._io = io;
      } else rvs.forEach(x => x.classList.add('in'));
    };
    const go = () => { observe(); el.querySelectorAll('.ch').forEach(c => c.classList.add('go')); el.classList.add('ready'); };
    if (!opts.envelope) setTimeout(go, 50); else el._go = go;
    /* language */
    const lb = el.querySelector('.lbar');
    if (lb) {
      const pop = lb.querySelector('.lb-pop'), tg = lb.querySelector('.lb-t');
      const shut = () => { pop.hidden = true; tg.setAttribute('aria-expanded', 'false'); };
      tg.addEventListener('click', e => { e.stopPropagation(); pop.hidden = !pop.hidden; tg.setAttribute('aria-expanded', String(!pop.hidden)); });
      doc.addEventListener('click', e => { if (!lb.contains(e.target)) shut(); });
      lb.querySelectorAll('.lb-pop button').forEach(b => b.addEventListener('click', () => { const l = b.dataset.l; shut(); if (l === el._lang) return; if (opts.onLang) opts.onLang(l); Inv.refresh(el, inv, { lang: l, envelope: false }); }));
    }
    /* envelope */
    const envl = el.querySelector('.envl');
    if (envl) {
      doc.documentElement.classList.add('inv-lock');
      const trigger = () => Inv.open(el);
      envl.querySelectorAll('.env-open,.seal').forEach(b => b.addEventListener('click', trigger));
      envl.addEventListener('click', e => { if (e.target.closest('.env-card,.env-flap,.env-front,.env-back,.gate,.curt')) trigger(); });
    }
    /* countdown */
    const cs = el.querySelector('.s-count');
    if (cs) {
      const tg = new Date(cs.dataset.target).getTime();
      const tick = () => { let s = Math.max(0, Math.floor((tg - Date.now()) / 1000)); const v = { days: Math.floor(s / 86400), hours: Math.floor(s % 86400 / 3600), minutes: Math.floor(s % 3600 / 60), seconds: s % 60 }; for (const k in v) { const b = cs.querySelector(`[data-u=${k}]`); const t = String(v[k]).padStart(2, '0'); if (b && b.textContent !== t) { b.textContent = t; b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); } } };
      tick(); el._timer = setInterval(tick, 1000);
    }
    /* parallax on cover hero */
    const hero = el.querySelector('.s-cover .cv-hero img, .s-cover .fullbg img');
    if (hero && animOn) { let raf; win.addEventListener('scroll', () => { if (raf) return; raf = win.requestAnimationFrame(() => { raf = 0; const y = Math.min(win.scrollY, 600); hero.style.transform = `translate3d(0,${y * .08}px,0)`; }); }, { passive: true }); }
    /* RSVP */
    const form = el.querySelector('form.rsvp');
    if (form) form.addEventListener('submit', e => {
      e.preventDefault(); const f = new FormData(form), name = (f.get('name') || '').trim(), err = form.querySelector('.err');
      if (!name) { err.hidden = false; return; } err.hidden = true;
      const rec = { name, phone: f.get('phone') || '', attending: f.get('att') || 'yes', guests: +f.get('guests') || 1, meal: f.get('meal') || '', message: f.get('message') || '' };
      if (opts.onRsvp) opts.onRsvp(rec);
      const n = names(inv, lang), wa = String(inv.data.rsvp.whatsapp || '').replace(/\D/g, '');
      const txt = `${n.b} & ${n.g} — ${T_(lang, 'rsvpT')}\n${name}: ${T_(lang, rec.attending)}\n${T_(lang, 'guests')}: ${rec.guests}${rec.meal ? '\n' + T_(lang, 'meal') + ': ' + T_(lang, rec.meal) : ''}${rec.message ? '\n' + rec.message : ''}`;
      const a = form.querySelector('.wa'); if (wa) a.href = `https://wa.me/${wa}?text=${encodeURIComponent(txt)}`; else a.remove();
      form.querySelector('.ok').hidden = false; form.querySelector('button[type=submit]').hidden = true; form.querySelectorAll('input,select,textarea').forEach(x => x.disabled = true);
    });
    /* share */
    const sh = el.querySelector('.wa-share'); if (sh) { const n = names(inv, lang); sh.href = 'https://wa.me/?text=' + encodeURIComponent(`${n.b} & ${n.g} — ${fmtDate(inv.data.date, lang)}\n${opts.shareUrl || (win.location && win.location.href) || ''}`); }
    /* music */
    const mb = el.querySelector('.mbtn'); if (mb) mb.addEventListener('click', () => { const on = Music.toggle(inv.data.music); mb.classList.toggle('on', on); });
  },
  open(el) {
    if (el.classList.contains('opening') || !el.classList.contains('locked')) return;
    const envl = el.querySelector('.envl'), doc = el.ownerDocument;
    el.classList.add('opening');
    if (el._inv.data.music && el._inv.data.music.on) { const mb = el.querySelector('.mbtn'); if (Music.toggle(el._inv.data.music, true)) mb && mb.classList.add('on'); }
    const t = envl.classList.contains('en-env') ? [1500, 2900] : [1300, 2300];
    if (!envl.classList.contains('en-env') && el._go) { el._go(); el._go = null; }
    setTimeout(() => { envl.classList.add('zoom'); if (el._go) { el._go(); el._go = null; } }, t[0]);
    setTimeout(() => { el.classList.remove('locked', 'opening'); el.classList.add('opened'); doc.documentElement.classList.remove('inv-lock'); envl.remove(); el.ownerDocument.defaultView.scrollTo(0, 0); }, t[1]);
  }
};

/* ----- ambient music: procedural tanpura + pentatonic plucks (no audio files needed) ----- */
const Music = (() => {
  let ctx, master, timer, on = false, audio;
  function pluck(f, t, v = .12) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), fl = ctx.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.01; fl.type = 'lowpass'; fl.frequency.setValueAtTime(3200, t); fl.frequency.exponentialRampToValueAtTime(500, t + 1.8);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + 2.6);
    o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(master); o.start(t); o2.start(t); o.stop(t + 2.7); o2.stop(t + 2.7);
  }
  const scale = [0, 2, 4, 7, 9, 12, 14, 16]; const root = 146.83; // D3 – raga bhoopali notes
  function start() {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
    master = master || (() => { const g = ctx.createGain(); g.gain.value = .55; const c = ctx.createDynamicsCompressor(); g.connect(c); c.connect(ctx.destination); return g; })();
    let i = 0, note = 3;
    const drone = () => { const t = ctx.currentTime; pluck(root / 2, t, .1); pluck(root, t + .55, .07); pluck(root * 1.5, t + 1.1, .05); pluck(root, t + 1.65, .07); };
    const phrase = () => { const t = ctx.currentTime + .05; for (let k = 0; k < 4; k++) { note = Math.max(0, Math.min(scale.length - 1, note + [-1, 1, 2, -2, 0, 1][Math.floor(Math.random() * 6)])); pluck(root * 2 * Math.pow(2, scale[note] / 12), t + k * .9 + (Math.random() * .08), .08); } };
    drone(); phrase(); timer = setInterval(() => { i++; drone(); if (i % 2) phrase(); }, 3600);
  }
  return {
    toggle(cfg, forceOn) {
      if (cfg && cfg.kind !== 'raga' && cfg.url) { audio = audio || Object.assign(new Audio(cfg.url), { loop: true, volume: .6 }); if (audio.paused || forceOn) { audio.play().catch(() => { }); on = true; } else { audio.pause(); on = false; } return on; }
      if (forceOn && on) return true;
      if (on) { clearInterval(timer); if (ctx) ctx.suspend(); on = false; } else { try { start(); on = true; } catch (e) { on = false; } }
      return on;
    },
    stop() { if (on) { clearInterval(timer); if (ctx) ctx.suspend(); if (audio) audio.pause(); on = false; } }
  };
})();
