function pageNew() {
  const tid = window.OM_TID;
  if (!TPL[tid]) return notFound('Design not found.');
  if (!me()) return startInvitation(tid);
  const gate = useState(TPL[tid]); if (!gate.ok) return startInvitation(tid);
  const inv = createInvitation(tid);
  go('/edit/' + inv.id);
}
boot(pageNew);
