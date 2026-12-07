function pageContact() {
  const u = me(), S = Store.db.settings, wa = String(S.whatsapp || '').replace(/\D/g, '');
  view(`<section class="k-sec"><div class="k-wrap"><div class="head"><p class="k-eye">Contact</p><h1 class="k-h2" style="margin-top:10px">Tell us what you need</h1><p class="k-lead">Custom designs, a language we do not have yet, a question about your order — write to us and we will reply by email.</p></div>
  <div class="contact"><form class="panel" id="cf"><div class="fld"><label>Your name</label><input class="k-in" name="name" required maxlength="80" value="${esc(u ? u.name : '')}"></div><div class="fld"><label>Email</label><input class="k-in" name="email" type="email" required value="${esc(u ? u.email : '')}"></div><div class="fld"><label>Phone / WhatsApp (optional)</label><input class="k-in" name="phone" maxlength="30" value="${esc(u ? u.phone || '' : '')}"></div><div class="fld"><label>Your message / requirement</label><textarea class="k-in" name="message" rows="6" required minlength="5" maxlength="3000" placeholder="Tell us about your wedding, the style you want, or your question…"></textarea></div><div id="cmsg"></div><button class="k-btn gold" style="width:100%">Send message</button></form>
  <aside class="panel cinfo"><h3>OM Designs</h3><p class="hint">Create · Design · Impact</p>${wa ? `<p style="margin-top:14px"><b>WhatsApp</b><br><a href="https://wa.me/${wa}" target="_blank" rel="noopener">+${esc(wa)}</a></p>` : ''}<p style="margin-top:14px"><b>Replies</b><br>Usually within a day.</p><p style="margin-top:14px"><a class="k-btn ghost sm" href="/pricing">See packages</a></p></aside></div></div></section>`, '/contact');
  $('#cf').onsubmit = async e => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
    try { await api('/api/contact', Object.fromEntries(new FormData(e.target))); e.target.innerHTML = '<h3>Thank you!</h3><p style="margin:12px 0 18px">Your message has reached OM Designs. We will reply to your email soon.</p><a class="k-btn ghost" href="/">Back to home</a>'; }
    catch (er) { $('#cmsg').innerHTML = '<div class="msgbox err">' + esc(er.message) + '</div>'; b.disabled = false; }
  };
}
boot(pageContact);
