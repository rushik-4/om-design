/* Premium visual layer for the public website: falling petals, 3D tilt, scroll reveal, floating phones, count-up. Respects reduced-motion. */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  function petals(host) {
    if (!host || host.querySelector('canvas.petals')) return;
    const c = document.createElement('canvas'); c.className = 'petals'; host.prepend(c); const x = c.getContext('2d');
    let W, H, P = []; const cols = ['#e8b64c', '#d9885a', '#c24a5a', '#f2d48a', '#b8862f'];
    const fit = () => { W = c.width = host.clientWidth; H = c.height = host.clientHeight; P = Array.from({ length: Math.min(34, W / 38 | 0) }, () => mk(true)); };
    const mk = init => ({ x: Math.random() * W, y: init ? Math.random() * H : -20, r: 5 + Math.random() * 7, v: .35 + Math.random() * .8, s: Math.random() * 6.28, w: .01 + Math.random() * .02, c: cols[Math.random() * cols.length | 0], a: .25 + Math.random() * .4 });
    let run = true, last = 0;
    const tick = t => { if (!run) return; if (t - last > 30) { last = t; x.clearRect(0, 0, W, H); P.forEach((p, i) => { p.y += p.v; p.s += p.w; p.x += Math.sin(p.s) * .7; if (p.y > H + 20) P[i] = mk(); x.save(); x.translate(p.x, p.y); x.rotate(p.s); x.globalAlpha = p.a; x.fillStyle = p.c; x.beginPath(); x.ellipse(0, 0, p.r, p.r * .5, 0, 0, 6.28); x.fill(); x.restore(); }); } requestAnimationFrame(tick); };
    fit(); addEventListener('resize', fit); new IntersectionObserver(e => { run = e[0].isIntersecting; if (run) requestAnimationFrame(tick); }).observe(host); requestAnimationFrame(tick);
  }
  function tilt(root) {
    root.querySelectorAll('.tcard:not([data-tilt]),.pcard:not([data-tilt]),.theme-card:not([data-tilt]),.plancol:not([data-tilt])').forEach(el => {
      el.dataset.tilt = 1;
      el.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5; el.style.transform = `perspective(900px) rotateY(${px * 9}deg) rotateX(${-py * 9}deg) translateY(-4px)`; el.style.setProperty('--gx', (px + .5) * 100 + '%'); el.style.setProperty('--gy', (py + .5) * 100 + '%'); });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }
  function reveal(root) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
    root.querySelectorAll('.head,.step,.feat>div,.theme-card,.tcard,.pcard,.plancol,.panel,.stats>div').forEach((el, i) => { if (el.dataset.rv) return; el.dataset.rv = 1; el.classList.add('rv'); el.style.setProperty('--d', (i % 6) * 70 + 'ms'); io.observe(el); });
  }
  function count(root) {
    root.querySelectorAll('.stats b').forEach(b => { const n = parseInt(b.textContent); if (!n || b.dataset.c) return; b.dataset.c = 1; let k = 0; const io = new IntersectionObserver(e => { if (!e[0].isIntersecting) return; io.disconnect(); const t0 = performance.now(); const f = t => { const p = Math.min(1, (t - t0) / 1200); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); io.observe(b); });
  }
  function run() { const app = document.getElementById('app'); if (!app) return; if (document.body.className.match(/pnlpage|edpage|bare/)) return; petals(app.querySelector('.hero')); tilt(app); reveal(app); count(app); }
  new MutationObserver(() => { clearTimeout(run.t); run.t = setTimeout(run, 80); }).observe(document.getElementById('app'), { childList: true, subtree: true });
  run();
})();
