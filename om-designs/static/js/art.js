/* ===== OM DESIGNS ART — original SVG illustration & ornament generators ===== */
const ART = (() => {
  const enc = s => 'data:image/svg+xml;utf8,' + encodeURIComponent(s);
  const svg = (vb, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" ${extra}>${body}</svg>`;
  const rot = (n, fn, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360 / n).toFixed(2)} ${cx} ${cy})">${fn(i)}</g>`).join('');
  const petal = (w, h) => `M0,0 C${-w},${-h * .35} ${-w * .7},${-h * .95} 0,${-h} C${w * .7},${-h * .95} ${w},${-h * .35} 0,0Z`;
  const S = (c, w = 1.2) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

  /* ---------- central motifs (viewBox -100 -100 200 200) ---------- */
  const lotusG = (c1, c2) =>
    rot(12, () => `<path d="${petal(15, 82)}" ${S(c1, 1)} opacity=".55"/>`) +
    rot(8, () => `<path d="${petal(20, 66)}" ${S(c1, 1.3)} fill="${c1}" fill-opacity=".08"/>`) +
    rot(8, () => `<path d="${petal(15, 46)}" ${S(c2, 1.2)} fill="${c2}" fill-opacity=".14" transform="rotate(22.5)"/>`) +
    rot(6, () => `<path d="${petal(9, 26)}" ${S(c1, 1.1)} fill="${c1}" fill-opacity=".25"/>`) +
    `<circle r="5" fill="${c2}"/>`;
  const mandalaG = (c1, c2) =>
    `<circle r="96" ${S(c1, .8)}/><circle r="90" ${S(c1, .5)} stroke-dasharray="1.5 4"/>` +
    rot(24, () => `<path d="${petal(7, 26)}" ${S(c1, .9)} transform="translate(0,-64)"/>`) +
    rot(12, () => `<path d="${petal(14, 44)}" ${S(c2, 1.1)} fill="${c2}" fill-opacity=".1" transform="translate(0,-18)"/>`) +
    rot(16, () => `<circle cy="-52" r="2.2" fill="${c1}"/>`) +
    rot(8, () => `<path d="M0,-24 L6,-12 L0,0 L-6,-12Z" ${S(c1, 1)} fill="${c1}" fill-opacity=".2"/>`) +
    `<circle r="22" ${S(c2, 1)}/><circle r="6" fill="${c2}"/>`;
  const paisleyG = (c1, c2) =>
    `<path d="M-6,66 C-48,52 -58,-6 -22,-50 C-4,-72 30,-66 40,-40 C50,-14 26,10 8,4 C-6,-2 -2,-22 12,-24" ${S(c1, 2)}/>` +
    `<path d="M-6,52 C-36,40 -42,-4 -16,-36 C-2,-52 22,-48 28,-30" ${S(c2, 1.2)}/>` +
    Array.from({ length: 7 }, (_, i) => `<circle cx="${-30 + i * 6}" cy="${40 - i * 12}" r="2.4" fill="${c2}"/>`).join('') +
    `<circle cx="14" cy="-22" r="4" fill="${c1}"/>`;
  const featherEye = (c1, c2) =>
    `<path d="M0,0 C-26,-30 -26,-80 0,-98 C26,-80 26,-30 0,0Z" fill="${c1}" fill-opacity=".14" stroke="${c1}" stroke-width="1.2"/>` +
    `<ellipse cy="-64" rx="13" ry="19" fill="${c2}" fill-opacity=".3" stroke="${c2}" stroke-width="1"/>` +
    `<ellipse cy="-64" rx="6" ry="10" fill="${c1}"/><circle cy="-68" r="2.6" fill="${c2}"/>` +
    Array.from({ length: 9 }, (_, i) => `<path d="M0,${-10 - i * 4} l${6 + (i % 3)},-3 M0,${-10 - i * 4} l${-6 - (i % 3)},-3" ${S(c1, .7)}/>`).join('');
  const peacockFan = (c1, c2) => `<g transform="translate(0,70)">` + [-66, -44, -22, 0, 22, 44, 66].map(a => `<g transform="rotate(${a}) scale(${a === 0 ? 1 : .94 - Math.abs(a) / 480})">${featherEye(c1, c2)}</g>`).join('') + `<circle r="9" fill="${c2}"/></g>`;
  const diyaG = (c1, c2) =>
    `<path d="M-46,10 Q0,66 46,10 Z" ${S(c1, 1.6)} fill="${c1}" fill-opacity=".18"/><path d="M-30,10 Q0,40 30,10" ${S(c2, 1)}/><path d="M-12,-2 Q0,-2 12,-2" ${S(c1, 1)}/>` +
    `<path d="M0,-4 C-16,-24 -6,-40 0,-62 C6,-40 16,-24 0,-4Z" fill="${c2}" fill-opacity=".85"/><path d="M0,-10 C-6,-20 -2,-30 0,-40 C3,-30 6,-20 0,-10Z" fill="#fff" fill-opacity=".6"/>` +
    `<path d="M-60,34 L60,34" ${S(c1, .8)} opacity=".5"/>`;
  const kalashG = (c1, c2) =>
    `<path d="M-34,-2 C-52,24 -46,62 -22,72 L22,72 C46,62 52,24 34,-2 Z" ${S(c1, 1.6)} fill="${c1}" fill-opacity=".16"/><path d="M-26,-2 L-20,-14 L20,-14 L26,-2" ${S(c1, 1.4)}/>` +
    `<path d="M-40,26 Q0,40 40,26 M-42,44 Q0,58 42,44" ${S(c2, 1)}/>` +
    `<path d="M0,-14 C-34,-16 -46,-48 -30,-70 C-14,-60 -6,-40 0,-14 C6,-40 14,-60 30,-70 C46,-48 34,-16 0,-14Z" ${S(c1, 1.2)} fill="${c1}" fill-opacity=".12"/>` +
    `<ellipse cx="0" cy="-48" rx="17" ry="21" ${S(c2, 1.4)} fill="${c2}" fill-opacity=".35"/><path d="M-6,-60 q6,-6 12,0" ${S(c2, 1)}/>`;
  const sunG = (c1, c2) => `<circle r="30" fill="${c2}" fill-opacity=".9"/>` + rot(24, i => `<path d="M0,-40 L${i % 2 ? 3 : 5},-${i % 2 ? 54 : 72} L-${i % 2 ? 3 : 5},-${i % 2 ? 54 : 72}Z" fill="${c1}" opacity=".8"/>`);
  const starG = (c1, c2) => rot(8, () => `<path d="M0,-86 L11,-22 L0,0 L-11,-22Z" ${S(c1, 1.2)} fill="${c1}" fill-opacity=".14"/>`) + rot(8, () => `<path d="M0,-52 L8,-24 L0,0 L-8,-24Z" ${S(c2, 1)} fill="${c2}" fill-opacity=".2" transform="rotate(22.5)"/>`) + `<circle r="10" ${S(c1, 1.4)}/><circle r="3.5" fill="${c2}"/>`;
  const chinarG = (c1, c2) => {
    const pts = []; for (let i = 0; i < 10; i++) { const a = (i * 36 - 90) * Math.PI / 180, r = i % 2 ? 36 : 84; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    return `<path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L')}Z" ${S(c1, 1.6)} fill="${c1}" fill-opacity=".16"/>` + rot(5, () => `<path d="M0,0 L0,-72" ${S(c2, 1)}/>`) + `<path d="M0,0 L0,70" ${S(c1, 2)}/>`;
  };
  const roseG = (c1, c2) => `<g ${S(c1, 1.3)}>` + [10, 20, 30, 42, 56].map((r, i) => `<path d="M${-r},0 C${-r},${-r * 1.1} ${r},${-r * 1.1} ${r},0 C${r},${r * .9} ${-r},${r * .9} ${-r},0Z" transform="rotate(${i * 36})" fill="${i % 2 ? c1 : c2}" fill-opacity=".1"/>`).join('') + `</g>` + `<circle r="4" fill="${c1}"/>`;
  const waveG = (c1, c2) => [0, 1, 2, 3].map(i => `<path d="M-90,${-30 + i * 22} q22,-16 45,0 t45,0 t45,0 t45,0" ${S(i % 2 ? c2 : c1, 1.6)}/>`).join('') + `<circle cx="0" cy="-62" r="22" fill="${c2}" fill-opacity=".85"/>`;
  const bandhaniG = (c1, c2) => rot(8, i => Array.from({ length: 4 }, (_, k) => `<circle cy="${-20 - k * 17}" r="${3.4 - k * .5}" fill="${i % 2 ? c1 : c2}"/>`).join('')) + `<circle r="9" fill="${c1}"/><circle r="4" fill="${c2}"/>`;
  const MOTIFS = { lotus: lotusG, mandala: mandalaG, paisley: paisleyG, peacock: peacockFan, diya: diyaG, kalash: kalashG, sun: sunG, star: starG, chinar: chinarG, rose: roseG, wave: waveG, bandhani: bandhaniG };
  function motif(kind, c1, c2, cls = '') { const g = (MOTIFS[kind] || lotusG)(c1, c2); return svg('-100 -100 200 200', g, `class="${cls}" fill="none"`); }

  /* ---------- skylines (viewBox 0 0 400 160) ---------- */
  function palaceSky(c1, c2) {
    let g = `<g fill="${c1}">`;
    g += `<rect x="0" y="140" width="400" height="20"/>`;
    // central dome palace
    g += `<path d="M150,140 V92 H250 V140Z"/><path d="M160,92 C160,50 240,50 240,92Z"/><rect x="198" y="30" width="4" height="22"/><circle cx="200" cy="28" r="4"/>`;
    // side chhatris
    [[110, 100], [290, 100], [62, 112], [338, 112]].forEach(([x, y]) => { g += `<path d="M${x - 22},140 V${y + 14} H${x + 22} V140Z"/><path d="M${x - 24},${y + 14} C${x - 24},${y - 18} ${x + 24},${y - 18} ${x + 24},${y + 14}Z"/><rect x="${x - 1.5}" y="${y - 24}" width="3" height="12"/>`; });
    // minarets
    [28, 372, 130, 270].forEach(x => { g += `<rect x="${x - 4}" y="${x < 150 || x > 250 ? 96 : 76}" width="8" height="64"/><path d="M${x - 6},${x < 150 || x > 250 ? 96 : 76} q6,-18 12,0Z"/>`; });
    g += `</g><g fill="${c2}">`;
    // arched windows
    [165, 180, 195, 210, 225, 240].forEach(x => { g += `<path d="M${x - 5},140 V116 q5,-9 10,0 V140Z" opacity=".9"/>`; });
    [[110, 128], [290, 128], [62, 132], [338, 132]].forEach(([x, y]) => { g += `<path d="M${x - 6},140 V${y} q6,-10 12,0 V140Z"/>`; });
    g += `<path d="M184,92 V76 q16,-16 32,0 V92Z" opacity=".95"/></g>`;
    return svg('0 0 400 160', g);
  }
  function fortSky(c1, c2) {
    let g = `<g fill="${c1}"><rect x="0" y="130" width="400" height="30"/>`;
    // wall with crenellations
    g += `<path d="M0,110 H400 V132 H0Z"/>` + Array.from({ length: 40 }, (_, i) => `<rect x="${i * 10 + 1}" y="102" width="6" height="8"/>`).join('');
    // bastions
    [[40, 78], [150, 70], [250, 70], [360, 78]].forEach(([x, y]) => { g += `<path d="M${x - 20},132 V${y} H${x + 20} V132Z"/>` + [-18, -9, 0, 9, 14].map(d => `<rect x="${x + d - 3}" y="${y - 8}" width="5" height="8"/>`).join(''); });
    // gate tower
    g += `<path d="M178,132 V60 H222 V132Z"/><path d="M174,60 H226 V52 H174Z"/>` + [-20, -10, 0, 10, 18].map(d => `<rect x="${200 + d - 3}" y="42" width="5" height="10"/>`).join('') + `<rect x="199" y="14" width="2" height="30"/><path d="M201,14 L224,20 L201,27Z" fill="${c2}"/></g>`;
    g += `<path d="M190,132 V102 q10,-16 20,0 V132Z" fill="${c2}"/>`;
    return svg('0 0 400 160', g);
  }
  function gopuramSky(c1, c2) {
    let g = `<g fill="${c1}"><rect x="0" y="146" width="400" height="14"/>`;
    for (let i = 0; i < 8; i++) { const w = 220 - i * 24, y = 146 - (i + 1) * 15; g += `<path d="M${200 - w / 2},${y + 15} L${200 - w / 2 + 6},${y} H${200 + w / 2 - 6} L${200 + w / 2},${y + 15}Z"/>`; }
    g += `<path d="M184,26 q16,-26 32,0Z"/><rect x="199" y="2" width="2" height="12"/>`;
    // side mini towers
    [[60, 3], [340, 3]].forEach(([x, n]) => { for (let i = 0; i < 4; i++) { const w = 70 - i * 14, y = 146 - (i + 1) * 14; g += `<path d="M${x - w / 2},${y + 14} H${x + w / 2} L${x + w / 2 - 4},${y} H${x - w / 2 + 4}Z"/>`; } });
    g += `</g><g fill="${c2}">` + Array.from({ length: 8 }, (_, i) => { const y = 146 - (i + 1) * 15 + 5; return [-1, 0, 1].map(k => `<rect x="${200 + k * 22 - 3}" y="${y}" width="6" height="7" rx="3" opacity=".85"/>`).join(''); }).join('') + `<path d="M190,146 V126 q10,-12 20,0 V146Z"/></g>`;
    return svg('0 0 400 160', g);
  }
  function palmSky(c1, c2) {
    let g = `<g stroke="${c1}" fill="none" stroke-linecap="round">`;
    const palm = (x, h, s) => { let p = `<path d="M${x},160 C${x + 6 * s},${160 - h * .5} ${x - 4 * s},${160 - h * .8} ${x + 8 * s},${160 - h}" stroke-width="${3.5 * Math.abs(s) + 1}"/>`; const tx = x + 8 * s, ty = 160 - h; for (let i = -3; i <= 3; i++) p += `<path d="M${tx},${ty} q${i * 14},${-18 + Math.abs(i) * 8} ${i * 26},${10 + Math.abs(i) * 8}" stroke-width="2.2"/>`; return p; };
    g += palm(60, 120, 1) + palm(340, 100, -1) + palm(30, 80, .8) + `</g>`;
    g += `<g fill="none" stroke="${c2}" stroke-width="1.6" stroke-linecap="round">` + [0, 1, 2].map(i => `<path d="M0,${142 + i * 8} q25,-8 50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0" opacity="${1 - i * .25}"/>`).join('') + `</g>`;
    return svg('0 0 400 160', g);
  }
  function shikaraSky(c1, c2) {
    let g = `<g fill="${c1}"><path d="M0,150 q20,-6 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 V160 H0Z"/>`;
    g += `<path d="M120,128 Q200,150 280,128 L270,136 Q200,152 130,136Z"/><path d="M150,128 V100 H250 V128Z" opacity=".9"/><path d="M146,100 H254 L200,78Z"/>`;
    // chinar / mountain
    g += `<path d="M0,150 L70,70 L110,110 L160,50 L220,120 L280,60 L340,110 L400,80 V150Z" opacity=".25"/></g><g fill="${c2}"><path d="M160,128 V108 H176 V128Z M184,128 V108 H200 V128Z M208,128 V108 H224 V128Z M232,128 V108 H244 V128Z" opacity=".9"/></g>`;
    return svg('0 0 400 160', g);
  }
  function mountainSky(c1, c2) { return svg('0 0 400 160', `<g fill="${c1}"><path d="M0,160 V110 L50,80 L90,104 L150,50 L210,100 L260,70 L320,108 L360,84 L400,104 V160Z" opacity=".5"/><path d="M0,160 V130 L60,106 L120,130 L190,92 L260,128 L330,104 L400,132 V160Z"/></g><circle cx="320" cy="38" r="16" fill="${c2}"/>`); }
  function artDecoSky(c1, c2) {
    let g = `<g fill="none" stroke="${c1}" stroke-width="1.6">`;
    [0, 1, 2, 3, 4, 5].forEach(i => g += `<path d="M${200 - 30 - i * 22},160 V${100 - i * 14} H${200 + 30 + i * 22} V160" opacity="${1 - i * .12}"/>`.replace('H', 'H'));
    g += rot(11, () => `<path d="M0,0 L0,-120" opacity=".5"/>`, 200, 160) + `</g><g fill="${c2}" opacity=".9">${[0, 1, 2, 3].map(i => `<path d="M${200 - 14 - i * 30},160 V${130 - i * 8} h6 V160Z M${200 + 8 + i * 30},160 V${130 - i * 8} h6 V160Z"/>`).join('')}</g>`;
    return svg('0 0 400 160', g);
  }
  const SKY = { palace: palaceSky, fort: fortSky, gopuram: gopuramSky, palm: palmSky, shikara: shikaraSky, mountain: mountainSky, deco: artDecoSky };
  function skyline(kind, c1, c2, cls = '') { return (SKY[kind] || palaceSky)(c1, c2).replace('<svg ', `<svg class="${cls}" preserveAspectRatio="xMidYMax meet" `); }

  /* ---------- edge tiles for frames and strips ---------- */
  const T = (w, h, body) => svg(`0 0 ${w} ${h}`, body, `width="${w}" height="${h}"`);
  const EDGE = {
    double: (a, b) => T(24, 12, `<path d="M0,3 H24 M0,9 H24" ${S(a, 1)}/><path d="M12,2 l3,4 l-3,4 l-3,-4Z" fill="${b}"/>`),
    jali: (a, b) => T(28, 16, `<path d="M0,8 L7,1 L14,8 L21,1 L28,8 M0,8 L7,15 L14,8 L21,15 L28,8" ${S(a, 1.1)}/><circle cx="14" cy="8" r="1.6" fill="${b}"/>`),
    scallop: (a, b) => T(22, 12, `<path d="M0,12 A11,11 0 0 1 22,12" ${S(a, 1.3)}/><path d="M4,12 A7,7 0 0 1 18,12" ${S(b, 1)}/>`),
    greek: (a) => T(40, 14, `<path d="M0,12 V2 H10 V9 H4 M12,12 H20 V2 H30 V9 H24 M32,12 H40" ${S(a, 1.4)}/>`),
    lotus: (a, b) => T(30, 16, `<g transform="translate(15,14)"><path d="${petal(5, 12)}" ${S(a, 1)} fill="${a}" fill-opacity=".2"/><path d="${petal(5, 11)}" ${S(a, 1)} transform="rotate(-38)"/><path d="${petal(5, 11)}" ${S(a, 1)} transform="rotate(38)"/></g><circle cx="2" cy="12" r="1.3" fill="${b}"/><circle cx="28" cy="12" r="1.3" fill="${b}"/>`),
    paisley: (a, b) => T(30, 16, `<path d="M8,13 C3,10 3,3 9,2 C13,2 14,6 11,8 C9,9 8,7 9,6" ${S(a, 1.2)}/><path d="M23,13 C18,10 18,3 24,2 C28,2 29,6 26,8" ${S(a, 1.2)} transform="translate(0,0)"/><circle cx="16" cy="8" r="1.5" fill="${b}"/>`),
    phulkari: (a, b, c) => T(32, 14, `<path d="M0,14 L8,2 L16,14Z" fill="${a}"/><path d="M16,14 L24,2 L32,14Z" fill="${b}"/><path d="M4,14 L8,8 L12,14Z" fill="${c || '#fff'}" opacity=".9"/><path d="M20,14 L24,8 L28,14Z" fill="${c || '#fff'}" opacity=".9"/>`),
    kolam: (a, b) => T(26, 14, `<circle cx="3" cy="7" r="1.3" fill="${a}"/><circle cx="13" cy="7" r="1.3" fill="${a}"/><circle cx="23" cy="7" r="1.3" fill="${a}"/><path d="M3,7 Q8,0 13,7 Q18,14 23,7" ${S(b, 1)}/>`),
    deco: (a, b) => T(24, 14, `<path d="M0,13 L12,2 L24,13" ${S(a, 1.3)}/><path d="M5,13 L12,6 L19,13" ${S(b, 1)}/>`),
    temple: (a, b, c) => T(18, 14, `<rect width="18" height="14" fill="${c || '#fff'}"/><rect x="0" width="6" height="14" fill="${a}"/><rect x="6" width="1.4" height="14" fill="${b}"/><rect x="16.6" width="1.4" height="14" fill="${b}"/>`),
    vine: (a, b) => T(34, 14, `<path d="M0,7 q8.5,-9 17,0 t17,0" ${S(a, 1.2)}/><path d="M9,3.5 q3,-3 5,0 q-2,3 -5,0Z M26,10.5 q3,3 5,0 q-2,-3 -5,0Z" fill="${b}"/>`),
    wave: (a, b) => T(30, 12, `<path d="M0,6 q7.5,-8 15,0 t15,0" ${S(a, 1.3)}/><path d="M0,10 q7.5,-8 15,0 t15,0" ${S(b, 1)}/>`),
    dots: (a, b) => T(14, 10, `<circle cx="7" cy="5" r="2" fill="${a}"/><circle cx="0" cy="5" r="1" fill="${b}"/><circle cx="14" cy="5" r="1" fill="${b}"/>`),
    bandhani: (a, b) => T(20, 14, `<circle cx="10" cy="7" r="2.4" fill="${a}"/><circle cx="3" cy="7" r="1.2" fill="${b}"/><circle cx="17" cy="7" r="1.2" fill="${b}"/><circle cx="10" cy="2" r="1" fill="${b}"/><circle cx="10" cy="12" r="1" fill="${b}"/>`),
    paithani: (a, b) => T(26, 16, `<path d="M0,8 L6.5,2 L13,8 L6.5,14Z" fill="${a}"/><path d="M13,8 L19.5,2 L26,8 L19.5,14Z" fill="${b}"/><circle cx="6.5" cy="8" r="1.6" fill="#fff" opacity=".85"/><circle cx="19.5" cy="8" r="1.6" fill="#fff" opacity=".85"/>`),
    mughal: (a, b) => T(30, 18, `<path d="M0,18 V9 Q7.5,-1 15,9 Q22.5,-1 30,9 V18" ${S(a, 1.2)}/><path d="M8,18 V12 Q15,5 22,12 V18" ${S(b, 1)}/>`),
    floralimg: () => '', none: () => ''
  };
  const EDGEH = { double: 12, jali: 16, scallop: 12, greek: 14, lotus: 16, paisley: 16, phulkari: 14, kolam: 14, deco: 14, temple: 14, vine: 14, wave: 12, dots: 10, bandhani: 14, paithani: 16, mughal: 18 };
  function edgeURI(kind, a, b, c) { const f = EDGE[kind]; return f ? enc(f(a, b, c)) : ''; }

  /* ---------- frame corners (viewBox 0 0 60 60, drawn for top-left) ---------- */
  const CORNER = {
    diamond: (a, b) => `<path d="M2,58 V2 H58" ${S(a, 1.6)}/><path d="M9,58 V9 H58" ${S(a, .8)}/><path d="M9,9 l7,7 l-7,7 l-7,-7Z" fill="${b}"/>`,
    floral: (a, b) => `<path d="M2,58 V6 Q2,2 6,2 H58" ${S(a, 1.6)}/><g transform="translate(16,16)">${rot(6, () => `<path d="${petal(4, 11)}" ${S(b, 1)} fill="${b}" fill-opacity=".25"/>`)}<circle r="2" fill="${a}"/></g><path d="M26,26 q10,2 22,-6 M26,26 q2,10 -6,22" ${S(a, 1)}/>`,
    lotus: (a, b) => `<path d="M2,58 V2 H58" ${S(a, 1.4)}/>`,
    deco: (a, b) => `<path d="M2,58 V2 H58" ${S(a, 1.8)}/><path d="M9,58 V9 H58" ${S(b, 1)}/><path d="M16,58 V16 H58" ${S(a, .8)}/><path d="M2,2 L26,26" ${S(b, 1)}/>`,
    scroll: (a, b) => `<path d="M2,58 V8 Q2,2 8,2 H58" ${S(a, 1.6)}/><path d="M16,16 C16,8 28,8 28,16 C28,24 18,24 18,18 C18,14 23,14 23,17" ${S(b, 1.3)}/><path d="M28,16 H58 M16,28 V58" ${S(a, .8)}/>`,
    jali: (a, b) => `<path d="M2,58 V2 H58" ${S(a, 1.4)}/><path d="M8,8 H30 V30 H8Z" ${S(a, 1)}/><path d="M19,8 L30,19 L19,30 L8,19Z" ${S(b, 1)}/><circle cx="19" cy="19" r="2" fill="${b}"/>`
  };
  // fix lotus corner: simple clean fan
  CORNER.lotus = (a, b) => `<path d="M2,58 V2 H58" ${S(a, 1.4)}/><g transform="translate(6,6) rotate(-45) translate(0,0)" >${[-40, -20, 0, 20, 40].map(r => `<path d="${petal(6, r === 0 ? 40 : 32)}" transform="rotate(${r + 180})" ${S(a, 1)} fill="${a}" fill-opacity=".12"/>`).join('')}</g><circle cx="9" cy="9" r="2.6" fill="${b}"/>`;
  function corner(kind, a, b) { return svg('0 0 60 60', (CORNER[kind] || CORNER.diamond)(a, b), 'fill="none"'); }

  /* ---------- dividers (viewBox 0 0 260 24) ---------- */
  function divider(kind, c, c2 = c, cls = 'divider') {
    const mid = {
      lotus: `<g transform="translate(130,20) scale(.3)">${[-64,-32,0,32,64].map(r => `<path d="${petal(22, 60)}" transform="rotate(${r})" ${S(c, 3)} fill="${c2}" fill-opacity=".18"/>`).join('')}</g>`,
      diamond: `<path d="M130,3 l9,9 l-9,9 l-9,-9Z" fill="${c2}"/><path d="M110,12 l6,-4 l-6,-4 M150,12 l-6,-4 l6,-4" ${S(c, 1)} transform="translate(0,0)"/>`,
      paisley: `<path d="M136,20 C126,17 122,8 128,4 C133,1 138,5 135,9 C133,11 130,9 131,7" ${S(c, 1.6)}/><circle cx="141" cy="7" r="1.6" fill="${c2}"/>`,
      diya: `<path d="M120,18 Q130,26 140,18Z" fill="${c}"/><path d="M130,16 C126,11 128,8 130,3 C132,8 134,11 130,16Z" fill="${c2}"/>`,
      dots: `<circle cx="130" cy="12" r="3" fill="${c2}"/><circle cx="118" cy="12" r="1.8" fill="${c}"/><circle cx="142" cy="12" r="1.8" fill="${c}"/>`,
      star: `<path d="M130,2 L133,9 L140,12 L133,15 L130,22 L127,15 L120,12 L127,9Z" fill="${c2}"/>`,
      none: ''
    }[kind] ?? '';
    return svg('0 0 260 24', `<path d="M6,12 H112 M148,12 H254" ${S(c, 1)}/><path d="M6,12 q6,-5 12,0" ${S(c, 1)}/><circle cx="6" cy="12" r="1.6" fill="${c}"/><circle cx="254" cy="12" r="1.6" fill="${c}"/>${mid}`, `class="${cls}"`);
  }

  /* ---------- seamless background patterns ---------- */
  function bgPattern(kind, c, o = .12) {
    const P = {
      jali: () => T(48, 48, `<path d="M24,0 L48,24 L24,48 L0,24Z M0,0 L24,24 L48,0 M0,48 L24,24 L48,48" ${S(c, 1)} opacity="${o * 2}"/><circle cx="24" cy="24" r="2" fill="${c}" opacity="${o * 2.5}"/>`),
      dots: () => T(26, 26, `<circle cx="13" cy="13" r="1.4" fill="${c}" opacity="${o * 2.4}"/>`),
      diamond: () => T(34, 34, `<path d="M17,3 L31,17 L17,31 L3,17Z" ${S(c, .8)} opacity="${o * 2}"/>`),
      lotus: () => T(80, 80, `<g transform="translate(40,40) scale(.28)" opacity="${o * 2.4}">${rot(8, () => `<path d="${petal(16, 70)}" ${S(c, 3)}/>`)}</g>`),
      paisley: () => T(70, 70, `<g transform="translate(35,35) scale(.4)" opacity="${o * 2.4}"><path d="M-6,66 C-48,52 -58,-6 -22,-50 C-4,-72 30,-66 40,-40 C50,-14 26,10 8,4 C-6,-2 -2,-22 12,-24" ${S(c, 3)}/></g>`),
      star: () => T(60, 60, `<path d="M30,18 L33,27 L42,30 L33,33 L30,42 L27,33 L18,30 L27,27Z" fill="${c}" opacity="${o * 2.4}"/>`),
      bandhani: () => T(36, 36, `<g fill="${c}" opacity="${o * 2.6}"><circle cx="9" cy="9" r="1.6"/><circle cx="27" cy="9" r="1.6"/><circle cx="9" cy="27" r="1.6"/><circle cx="27" cy="27" r="1.6"/><circle cx="18" cy="18" r="2.2"/><circle cx="18" cy="12" r="1"/><circle cx="18" cy="24" r="1"/><circle cx="12" cy="18" r="1"/><circle cx="24" cy="18" r="1"/></g>`),
      kolam: () => T(44, 44, `<g fill="${c}" opacity="${o * 2.4}"><circle cx="11" cy="11" r="1.3"/><circle cx="33" cy="11" r="1.3"/><circle cx="11" cy="33" r="1.3"/><circle cx="33" cy="33" r="1.3"/><circle cx="22" cy="22" r="1.3"/></g><path d="M11,11 Q22,0 33,11 Q44,22 33,33 Q22,44 11,33 Q0,22 11,11Z" ${S(c, .8)} opacity="${o * 2}"/>`),
      wave: () => T(60, 24, `<path d="M0,12 q15,-12 30,0 t30,0" ${S(c, 1)} opacity="${o * 2.2}"/>`),
      leaf: () => T(60, 60, `<g opacity="${o * 2.4}" fill="${c}"><path d="M10,50 q-8,-16 6,-30 q8,14 -6,30Z"/><path d="M42,24 q-6,-12 4,-20 q6,10 -4,20Z"/></g>`),
      deco: () => T(40, 40, `<path d="M0,40 A40,40 0 0 1 40,0 M0,28 A28,28 0 0 1 28,0 M0,16 A16,16 0 0 1 16,0" ${S(c, .8)} opacity="${o * 2.2}"/><path d="M40,0 A40,40 0 0 1 0,40" ${S(c, .8)} opacity="${o * 2.2}" transform="translate(0,0)"/>`),
      none: () => ''
    };
    return P[kind] ? enc(P[kind]()) : '';
  }

  /* ---------- little page ornaments ---------- */
  const heart = c => svg('0 0 24 22', `<path d="M12,21 C-6,8 4,-3 12,5 C20,-3 30,8 12,21Z" fill="${c}"/>`);
  const ring = c => svg('0 0 40 40', `<circle cx="14" cy="22" r="10" ${S(c, 1.6)}/><circle cx="26" cy="22" r="10" ${S(c, 1.6)}/><path d="M20,6 l3,4 l-3,4 l-3,-4Z" fill="${c}"/>`);
  const calIcon = c => svg('0 0 24 24', `<rect x="3" y="5" width="18" height="16" rx="2" ${S(c, 1.5)}/><path d="M3,10 H21 M8,3 V7 M16,3 V7" ${S(c, 1.5)}/>`);
  const clockIcon = c => svg('0 0 24 24', `<circle cx="12" cy="12" r="9" ${S(c, 1.5)}/><path d="M12,7 V12 L15,14" ${S(c, 1.5)}/>`);
  const pinIcon = c => svg('0 0 24 24', `<path d="M12,22 C6,15 5,12 5,9 a7,7 0 0 1 14,0 c0,3 -1,6 -7,13Z" ${S(c, 1.5)}/><circle cx="12" cy="9" r="2.5" ${S(c, 1.5)}/>`);
  /* event icons as line art (fallback when no photo) */
  const EVICON = {
    haldi: c => svg('-100 -100 200 200', `<ellipse cy="20" rx="56" ry="18" ${S(c, 2)}/><path d="M-56,20 C-56,64 56,64 56,20" ${S(c, 2)}/><path d="M-34,10 q34,-34 68,0" ${S(c, 2)} fill="${c}" fill-opacity=".3"/>${[-60,-30,0,30,60].map(x => `<circle cx="${x}" cy="${-52 + Math.abs(x) / 6}" r="10" ${S(c, 1.6)} fill="${c}" fill-opacity=".3"/>`).join('')}`),
    mehendi: c => svg('-100 -100 200 200', `<path d="M-6,70 C-50,50 -60,-10 -20,-50 C0,-72 36,-64 44,-36 C52,-10 28,12 10,6 C-4,0 0,-22 14,-24" ${S(c, 2.4)}/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${-36 + i * 6}" cy="${52 - i * 12}" r="2.6" fill="${c}"/>`).join('')}`),
    sangeet: c => svg('-100 -100 200 200', `<ellipse cx="-34" cy="30" rx="28" ry="46" ${S(c, 2)}/><ellipse cx="34" cy="30" rx="28" ry="46" ${S(c, 2)}/><path d="M-34,-16 V76 M34,-16 V76" ${S(c, 1)}/>${[-60, -48, -36].map(x => `<path d="M${x},-20 L${x + 12},-4" ${S(c, 1.4)}/>`).join('')}<path d="M-10,-60 V-90 M10,-60 V-96" ${S(c, 2)}/><circle cx="-14" cy="-60" r="6" fill="${c}"/><circle cx="6" cy="-56" r="6" fill="${c}"/>`),
    wedding: c => svg('-100 -100 200 200', `<path d="M-72,80 V-10 Q0,-86 72,-10 V80" ${S(c, 2.4)}/><path d="M-52,80 V0 Q0,-62 52,0 V80" ${S(c, 1.2)}/><path d="M-26,40 q26,-30 52,0 M-20,80 V50 M20,80 V50" ${S(c, 1.6)}/><path d="M0,-86 v-14" ${S(c, 2)}/><circle cx="0" cy="-102" r="3" fill="${c}"/>`),
    reception: c => svg('-100 -100 200 200', `<path d="M-60,-10 L-40,-60 L-20,-10 L0,-70 L20,-10 L40,-60 L60,-10 V10 H-60Z" ${S(c, 2.2)} fill="${c}" fill-opacity=".18"/><path d="M-70,40 H70 M-56,40 V76 M56,40 V76" ${S(c, 2.2)}/><path d="M-30,40 V24 H30 V40" ${S(c, 1.6)}/>`),
    engagement: c => ring(c).replace('viewBox="0 0 40 40"', 'viewBox="-4 -4 48 48"'),
    baraat: c => svg('-100 -100 200 200', `<path d="M-50,10 q20,-50 50,-50 q30,0 50,50" ${S(c, 2)}/><path d="M0,-40 V-76" ${S(c, 2)}/>${[-3, -2, -1, 0, 1, 2, 3].map(i => `<path d="M0,-76 L${i * 26},-40" ${S(c, 1)}/>`).join('')}<path d="M-70,76 q20,-60 70,-50 q50,-10 70,50" ${S(c, 2)}/>`),
    pheras: c => svg('-100 -100 200 200', `<path d="M-30,60 q0,-30 30,-70 q30,40 30,70Z" ${S(c, 2)} fill="${c}" fill-opacity=".2"/><path d="M0,-20 C-14,-34 -6,-48 0,-64 C6,-48 14,-34 0,-20Z" fill="${c}"/><circle r="84" ${S(c, 1)} stroke-dasharray="3 6"/>`),
    custom: c => svg('-100 -100 200 200', `<path d="M0,-70 L14,-22 L66,-22 L24,8 L40,58 L0,28 L-40,58 L-24,8 L-66,-22 L-14,-22Z" ${S(c, 2)} fill="${c}" fill-opacity=".15"/>`)
  };
  EVICON.mehndi = EVICON.mehendi;
  function evIcon(type, c) { const m = { cocktail: 'sangeet', jaago: 'sangeet', garba: 'sangeet', chooda: 'mehendi', pithi: 'haldi', gayeholud: 'haldi', kelvan: 'engagement', simant: 'pheras', anandkaraj: 'wedding', nikah: 'wedding', walima: 'reception', muhurtham: 'wedding', nischayam: 'engagement', shubhodrishti: 'wedding', varghodo: 'baraat', dinner: 'reception' }; return (EVICON[type] || EVICON[m[type]] || EVICON.custom)(c); }

  /* ---------- clip shapes for photo frames (shared <defs>) ---------- */
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <clipPath id="clipMughal" clipPathUnits="objectBoundingBox"><path d="M0,1 V.42 C0,.3 .08,.26 .13,.22 C.2,.16 .3,.1 .5,0 C.7,.1 .8,.16 .87,.22 C.92,.26 1,.3 1,.42 V1Z"/></clipPath>
  <clipPath id="clipArch" clipPathUnits="objectBoundingBox"><path d="M0,1 V.5 C0,.22 .22,0 .5,0 C.78,0 1,.22 1,.5 V1Z"/></clipPath>
  <clipPath id="clipScallop" clipPathUnits="objectBoundingBox"><path d="M0,1 V.3 Q.0,.2 .08,.2 Q.1,.05 .25,.08 Q.35,-.02 .5,.02 Q.65,-.02 .75,.08 Q.9,.05 .92,.2 Q1,.2 1,.3 V1Z"/></clipPath>
  <clipPath id="clipLeaf" clipPathUnits="objectBoundingBox"><path d="M.5,0 C.9,.2 1,.6 .5,1 C0,.6 .1,.2 .5,0Z"/></clipPath>
  <clipPath id="clipHex" clipPathUnits="objectBoundingBox"><path d="M.5,0 L1,.25 V.75 L.5,1 L0,.75 V.25Z"/></clipPath>
  </defs></svg>`;

  return { enc, svg, motif, skyline, edgeURI, EDGEH, corner, CORNER, divider, bgPattern, heart, ring, calIcon, clockIcon, pinIcon, evIcon, DEFS, MOTIF_KEYS: Object.keys(MOTIFS), SKY_KEYS: Object.keys(SKY), EDGE_KEYS: Object.keys(EDGE).filter(k => k !== 'none' && k !== 'floralimg'), CORNER_KEYS: Object.keys(CORNER) };
})();
