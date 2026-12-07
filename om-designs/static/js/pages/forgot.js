boot(() => {
  view(`<div class="k-wrap"><form class="auth" id="af"><p class="k-eye">Account help</p><h1>Forgot password</h1><p class="hint" style="margin:10px 0 18px">Enter your registered email. We will send a reset link (valid for 1 hour).</p><div class="fld"><label>Email</label><input class="k-in" name="email" type="email" required autocomplete="email"></div><div id="aerr"></div><button class="k-btn gold" style="width:100%;margin-top:8px">Send reset link</button><p class="hint" style="margin-top:16px"><a href="/login">Back to login</a></p></form></div>`);
  $('#af').onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      const r = await api('/api/forgot', { email: new FormData(e.target).get('email') });
      $('#aerr').innerHTML = r.mailed ? '<div class="msgbox info">If that email is registered, a reset link has been sent. Please check your inbox (and spam).</div>'
        : '<div class="msgbox info">Request received. Email sending is not set up on this site yet, so please contact OM Designs on WhatsApp — we will send you a reset link.</div>';
    } catch (ex) { $('#aerr').innerHTML = '<div class="msgbox err">' + esc(ex.message) + '</div>'; btn.disabled = false; }
  };
});
