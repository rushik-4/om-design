function pageDesign() {
  const id = window.OM_TID, t = TPL[id]; if (!t) return notFound('Design not found.');
  publicShell({ id: 'tpl-' + id, templateId: id, slug: '', status: 'published', tier: 'signature', data: sampleData(t) });
  const b = document.createElement('div'); b.className = 'tplbar'; b.innerHTML = `<span>${esc(t.name)} · sample</span><a class="k-btn gold sm" data-act="use" data-id="${id}">Use this design</a><a class="k-btn ghost sm" href="/templates">All designs</a>`; document.body.appendChild(b);
}
boot(pageDesign);
