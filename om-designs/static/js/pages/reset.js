boot(() => {
  view(`<div class="k-wrap"><form class="auth" id="af"><p class="k-eye">Account help</p><h1>Set a new password</h1><div class="fld" style="margin-top:18px"><label>New password (min 6 characters)</label><input class="k-in" name="pw" type="password" minlength="6" required autocomplete="new-password"></div><div class="fld"><label>Repeat password</label><input class="k-in" name="pw2" type="password" required autocomplete="new-password"></div><div id="aerr"></div><button class="k-btn gold" style="width:100%;margin-top:8px">Save password</button></form></div>`);
  $('#af').onsubmit = async e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    if (f.pw !== f.pw2) { $('#aerr').innerHTML = '<div class="msgbox err">Passwords do not match.</div>'; return; }
    try { await api('/api/reset', { token: window.OM_TOKEN, pw: f.pw }); $('#af').innerHTML = '<h1>Password changed</h1><p style="margin:14px 0 20px">You can now log in with your new password.</p><a class="k-btn gold" href="/login">Log in</a>'; }
    catch (ex) { $('#aerr').innerHTML = '<div class="msgbox err">' + esc(ex.message) + '</div>'; }
  };
});
