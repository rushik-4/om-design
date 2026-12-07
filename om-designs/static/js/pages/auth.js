function pageAuth(mode) {
  const nextUrl = new URLSearchParams(location.search).get('next') || '/dashboard';
  const reg = mode === 'register';
  view(`<div class="k-wrap"><form class="auth" id="af"><p class="k-eye">${reg ? 'Begin your invitation' : 'Welcome back'}</p><h1>${reg ? 'Create account' : 'Login'}</h1><div style="margin-top:20px">${reg ? '<div class="fld"><label>Your name</label><input class="k-in" name="name" required autocomplete="name"></div><div class="fld"><label>Phone / WhatsApp</label><input class="k-in" name="phone" inputmode="tel" autocomplete="tel"></div>' : ''}<div class="fld"><label>Email</label><input class="k-in" type="email" name="email" required autocomplete="email"></div><div class="fld"><label>Password</label><input class="k-in" type="password" name="pw" required minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}"></div></div><div id="aerr"></div><button class="k-btn" style="width:100%">${reg ? 'Create account' : 'Login'}</button><p class="hint" style="text-align:center;margin-top:16px">${reg ? 'Already registered? <a href="/login">Login</a>' : 'New here? <a href="/register">Create an account</a> · <a href="/forgot">Forgot password?</a>'}</p></form></div>`);
  $('#af').onsubmit = async e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), err = $('#aerr'), btn = e.target.querySelector('button'); btn.disabled = true;
    try { await api(reg ? '/api/register' : '/api/login', f); location.href = nextUrl.startsWith('/') ? nextUrl : '/dashboard'; }
    catch (ex) { err.innerHTML = '<div class="msgbox err">' + esc(ex.message) + '</div>'; btn.disabled = false; }
  };
}
boot(() => { if (me()) { location.href = '/dashboard'; return; } pageAuth(window.OM_AUTH); });
