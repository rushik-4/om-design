/* Admin sign-in (shown only at the secret admin address when not logged in as admin) */
(function () {
  document.body.className = 'bare';
  $('#app').innerHTML = `<div class="bare-in"><img class="k-logoimg" style="height:90px" src="/static/img/logo.webp" alt="">
  <div class="authcard"><h1 class="k-h3" style="margin-bottom:6px">Admin sign-in</h1><p class="hint" style="margin-bottom:16px">Authorised staff only.</p>
  <form id="af"><div class="fld"><label>Email</label><input class="k-in" name="email" type="email" required autocomplete="username"></div>
  <div class="fld"><label>Password</label><input class="k-in" name="password" type="password" required autocomplete="current-password"></div>
  <p id="aerr" class="hint" style="color:#b3261e;min-height:1.2em"></p><button class="k-btn gold" style="width:100%">Sign in</button></form></div></div>`;
  $('#af').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await api('/api/admin-login', { email: f.get('email'), pw: f.get('password') }); location.reload(); }
    catch (er) { $('#aerr').textContent = er.message; }
  };
})();
