"""OM Designs — wedding invitation platform (Flask + SQLite).

Run:  python setup.py     (once: creates the database, the admin account and .env)
      python app.py       (development)      |  gunicorn app:app   (production)
"""
import base64, hashlib, hmac, json, os, re, secrets, sqlite3, threading, time, urllib.request
from functools import wraps
from flask import (Flask, abort, g, jsonify, make_response, redirect, render_template, request,
                   send_from_directory, session)
from werkzeug.security import check_password_hash, generate_password_hash

BASE = os.path.dirname(os.path.abspath(__file__))


def load_env(path=os.path.join(BASE, '.env')):
    if os.path.exists(path):
        for line in open(path, encoding='utf-8'):
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                k, v = line.split('=', 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


load_env()
DB_PATH = os.environ.get('DATABASE', os.path.join(BASE, 'instance', 'omdesigns.db'))
ADMIN_PATH = os.environ.get('ADMIN_PATH', '').strip('/')
UPLOAD_DIR = os.path.join(BASE, 'uploads')
RZP_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
RZP_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')

app = Flask(__name__, static_folder='static', template_folder='templates')
app.secret_key = os.environ.get('SECRET_KEY') or secrets.token_hex(32)
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE='Lax',
                  SESSION_COOKIE_SECURE=os.environ.get('HTTPS', '0') == '1',
                  MAX_CONTENT_LENGTH=12 * 1024 * 1024, PERMANENT_SESSION_LIFETIME=60 * 60 * 24 * 30)
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)

TIER_RANK = {'basic': 1, 'premium': 2, 'signature': 3}
RANK_TIER = {v: k for k, v in TIER_RANK.items()}


# ------------------------------------------------------------------ database
def db():
    if 'db' not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute('PRAGMA foreign_keys=ON')
    return g.db


@app.teardown_appcontext
def close_db(_):
    d = g.pop('db', None)
    if d:
        d.close()


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    con.executescript(open(os.path.join(BASE, 'schema.sql'), encoding='utf-8').read())
    con.commit()
    con.close()


def now():
    return int(time.time() * 1000)


def log(type_, ref='', user_id=None):
    db().execute('INSERT INTO logs(t,type,ref,user_id,ip) VALUES(?,?,?,?,?)',
                 (now(), type_, str(ref), user_id or session.get('uid'), request.remote_addr))


def _merge(a, b):
    out = dict(a)
    for k, v in b.items():
        out[k] = _merge(a[k], v) if isinstance(v, dict) and isinstance(a.get(k), dict) else v
    return out


DEFAULTS = json.load(open(os.path.join(BASE, 'settings_default.json'), encoding='utf-8'))


def get_settings():
    row = db().execute("SELECT value FROM settings WHERE key='settings'").fetchone()
    return _merge(DEFAULTS, json.loads(row['value'])) if row else json.loads(json.dumps(DEFAULTS))


def current_user():
    uid = session.get('uid')
    if not uid:
        return None
    u = db().execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
    if not u or not u['active']:
        session.clear()
        return None
    return u


def user_json(u):
    return {'id': u['id'], 'name': u['name'], 'email': u['email'], 'phone': u['phone'], 'role': u['role'],
            'active': bool(u['active']), 'created': u['created'], 'logins': u['logins'], 'lastLogin': u['last_login']}


def inv_json(r):
    return {'id': r['id'], 'userId': r['user_id'], 'templateId': r['template_id'], 'slug': r['slug'] or '',
            'status': r['status'], 'tier': r['tier'], 'data': json.loads(r['data']), 'views': r['views'],
            'created': r['created'], 'updated': r['updated']}


def pay_json(r):
    p = json.loads(r['extra'] or '{}')
    p.update({'id': r['id'], 'no': r['no'], 'userId': r['user_id'], 'invId': r['inv_id'], 'pkg': r['pkg'], 'tier': r['tier'],
              'pkgName': r['pkg_name'], 'amount': r['amount'], 'base': r['base'], 'disc': r['disc'], 'coupon': r['coupon'],
              'method': r['method'], 'status': r['status'], 'ref': r['ref'], 'test': bool(r['test']), 't': r['t']})
    return p


def login_required(f):
    @wraps(f)
    def w(*a, **k):
        if not current_user():
            return jsonify(error='Please log in'), 401
        return f(*a, **k)
    return w


def admin_required(f):
    @wraps(f)
    def w(*a, **k):
        u = current_user()
        if not u or u['role'] != 'admin':
            return jsonify(error='Not found'), 404
        return f(*a, **k)
    return w


# ------------------------------------------------------------------ auth api
@app.post('/api/register')
def api_register():
    d = request.get_json(force=True, silent=True) or {}
    name, email, pw = (d.get('name') or '').strip(), (d.get('email') or '').strip().lower(), d.get('pw') or ''
    if not name or not re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', email) or len(pw) < 6:
        return jsonify(error='Please enter your name, a valid email and a password of at least 6 characters.'), 400
    if db().execute('SELECT 1 FROM users WHERE email=?', (email,)).fetchone():
        return jsonify(error='That email is already registered.'), 409
    uid = 'u' + secrets.token_hex(6)
    db().execute('INSERT INTO users(id,name,email,phone,pw_hash,role,active,created,logins,last_login) VALUES(?,?,?,?,?,?,?,?,?,?)',
                 (uid, name, email, (d.get('phone') or '').strip(), generate_password_hash(pw), 'customer', 1, now(), 1, now()))
    session.permanent = True
    session['uid'] = uid
    log('register', uid, uid)
    db().commit()
    return jsonify(ok=True)


@app.post('/api/login')
def api_login():
    d = request.get_json(force=True, silent=True) or {}
    u = db().execute('SELECT * FROM users WHERE email=?', ((d.get('email') or '').strip().lower(),)).fetchone()
    if not u or u['role'] == 'admin' or not check_password_hash(u['pw_hash'], d.get('pw') or ''):
        time.sleep(0.4)
        return jsonify(error='Wrong email or password.'), 401
    if not u['active']:
        return jsonify(error='This account has been disabled. Please contact support.'), 403
    session.permanent = True
    session['uid'] = u['id']
    db().execute('UPDATE users SET logins=logins+1,last_login=? WHERE id=?', (now(), u['id']))
    log('login', u['id'], u['id'])
    db().commit()
    return jsonify(ok=True)


@app.post('/api/admin-login')
def api_admin_login():
    d = request.get_json(force=True, silent=True) or {}
    u = db().execute('SELECT * FROM users WHERE email=? AND role=?', ((d.get('email') or '').strip().lower(), 'admin')).fetchone()
    if not u or not check_password_hash(u['pw_hash'], d.get('pw') or ''):
        time.sleep(0.8)
        return jsonify(error='Wrong admin email or password.'), 401
    session.permanent = True
    session['uid'] = u['id']
    db().execute('UPDATE users SET logins=logins+1,last_login=? WHERE id=?', (now(), u['id']))
    log('login', u['id'], u['id'])
    db().commit()
    return jsonify(ok=True)


def _send_mail(to, subject, body):
    host = os.environ.get('SMTP_HOST')
    if not host:
        return False
    import smtplib
    from email.message import EmailMessage
    m = EmailMessage()
    m['From'] = os.environ.get('SMTP_FROM') or os.environ.get('SMTP_USER', '')
    m['To'], m['Subject'] = to, subject
    m.set_content(body)
    try:
        with smtplib.SMTP(host, int(os.environ.get('SMTP_PORT', 587)), timeout=15) as sm:
            sm.starttls()
            if os.environ.get('SMTP_USER'):
                sm.login(os.environ['SMTP_USER'], os.environ.get('SMTP_PASS', ''))
            sm.send_message(m)
        return True
    except Exception as e:  # noqa
        print('Mail error:', e)
        return False


def _make_reset(uid):
    tok = secrets.token_urlsafe(24)
    db().execute('DELETE FROM resets WHERE user_id=?', (uid,))
    db().execute('INSERT INTO resets(token_hash,user_id,expires) VALUES(?,?,?)',
                 (hashlib.sha256(tok.encode()).hexdigest(), uid, now() + 3600 * 1000))
    return tok


@app.post('/api/forgot')
def api_forgot():
    d = request.get_json(force=True, silent=True) or {}
    email = (d.get('email') or '').strip().lower()
    u = db().execute("SELECT * FROM users WHERE email=? AND role='customer' AND active=1", (email,)).fetchone()
    mailed = False
    if u:
        link = request.host_url.rstrip('/') + '/reset/' + _make_reset(u['id'])
        mailed = _send_mail(u['email'], 'Reset your OM Designs password',
                            'Hello %s,\n\nOpen this link within 1 hour to set a new password:\n%s\n\nIf you did not ask for this, ignore this email.' % (u['name'], link))
        log('reset-request', u['email'], u['id'])
        db().commit()
        if not mailed:
            print('[password reset] %s -> %s' % (email, link))
    return jsonify(ok=True, mailed=mailed, smtp=bool(os.environ.get('SMTP_HOST')))


@app.post('/api/reset')
def api_reset():
    d = request.get_json(force=True, silent=True) or {}
    pw = d.get('pw') or ''
    if len(pw) < 6:
        return jsonify(error='Password must be at least 6 characters.'), 400
    h = hashlib.sha256((d.get('token') or '').encode()).hexdigest()
    r = db().execute('SELECT * FROM resets WHERE token_hash=? AND expires>?', (h, now())).fetchone()
    if not r:
        return jsonify(error='This reset link is invalid or has expired. Please request a new one.'), 400
    db().execute('UPDATE users SET pw_hash=? WHERE id=?', (generate_password_hash(pw), r['user_id']))
    db().execute('DELETE FROM resets WHERE user_id=?', (r['user_id'],))
    log('password-reset', r['user_id'], r['user_id'])
    db().commit()
    return jsonify(ok=True)


@app.post('/api/admin/reset-link')
@admin_required
def api_admin_reset_link():
    d = request.get_json(force=True, silent=True) or {}
    u = db().execute("SELECT * FROM users WHERE id=? AND role='customer'", (d.get('userId'),)).fetchone()
    if not u:
        return jsonify(error='Customer not found'), 404
    link = request.host_url.rstrip('/') + '/reset/' + _make_reset(u['id'])
    log('reset-link', u['email'])
    db().commit()
    return jsonify(ok=True, link=link)


_contact_hits = {}


@app.post('/api/contact')
def api_contact():
    d = request.get_json(force=True, silent=True) or {}
    name, email, msg = (d.get('name') or '').strip()[:80], (d.get('email') or '').strip()[:120], (d.get('message') or '').strip()[:3000]
    phone = (d.get('phone') or '').strip()[:30]
    if not name or not re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', email) or len(msg) < 5:
        return jsonify(error='Please enter your name, a valid email and a message.'), 400
    ip = request.remote_addr or ''
    hits = [t for t in _contact_hits.get(ip, []) if t > time.time() - 600]
    if len(hits) >= 5:
        return jsonify(error='Too many messages. Please try again later.'), 429
    _contact_hits[ip] = hits + [time.time()]
    db().execute('INSERT INTO messages(name,email,phone,message,t,done) VALUES(?,?,?,?,?,0)', (name, email, phone, msg, now()))
    db().commit()
    notify_admin('OM Designs contact: %s' % name, 'Name : %s\nEmail: %s\nPhone: %s\n\n%s' % (name, email, phone, msg))
    return jsonify(ok=True)


@app.route('/logout')
def logout():
    session.clear()
    return redirect('/')


# ------------------------------------------------------------------ state + save
@app.get('/api/state')
def api_state():
    d = db()
    u = current_user()
    s = get_settings()
    out = {'user': user_json(u) if u else None, 'settings': s,
           'customTemplates': [json.loads(r['config']) for r in d.execute('SELECT config FROM templates')],
           'tplOverrides': {r['id']: json.loads(r['data']) for r in d.execute('SELECT * FROM tpl_overrides')},
           'flags': {'razorpay': bool(RZP_KEY_SECRET and RZP_KEY_ID)},
           'users': [], 'invitations': [], 'payments': [], 'log': [], 'uploads': []}
    if u:
        adm = u['role'] == 'admin'
        out['users'] = [user_json(x) for x in d.execute('SELECT * FROM users' + ('' if adm else ' WHERE id=?'), () if adm else (u['id'],))]
        q, a = ('SELECT * FROM invitations', ()) if adm else ('SELECT * FROM invitations WHERE user_id=?', (u['id'],))
        out['invitations'] = [inv_json(r) for r in d.execute(q + ' ORDER BY updated DESC', a)]
        q, a = ('SELECT * FROM payments', ()) if adm else ('SELECT * FROM payments WHERE user_id=?', (u['id'],))
        out['payments'] = [pay_json(r) for r in d.execute(q + ' ORDER BY t', a)]
        if adm:
            out['messages'] = [dict(r) for r in d.execute('SELECT * FROM messages ORDER BY t DESC LIMIT 300')]
            out['log'] = [{'t': r['t'], 'type': r['type'], 'ref': r['ref'], 'ip': r['ip']} for r in
                          d.execute('SELECT * FROM logs ORDER BY id DESC LIMIT 600')][::-1]
            out['uploads'] = [{'id': r['id'], 'userId': r['user_id'], 'url': r['url'], 'size': r['size'], 't': r['t']}
                              for r in d.execute('SELECT * FROM uploads ORDER BY t DESC LIMIT 500')]
    resp = jsonify(out)
    resp.headers['Cache-Control'] = 'no-store'
    return resp


def valid_slug(s):
    return bool(re.match(r'^[a-z0-9][a-z0-9-]{1,47}$', s or ''))


def pkg_price(settings, pkg_id, coupon):
    pk = next((p for p in settings.get('packages', []) if p['id'] == pkg_id), None)
    if not pk:
        return None
    disc = 0
    c = next((c for c in settings.get('coupons', []) if c.get('on') and c['code'].lower() == (coupon or '').strip().lower()), None)
    if c:
        disc = round(pk['price'] * c['pct'] / 100)
    return pk, pk['price'], disc


TIERS_MAP = json.load(open(os.path.join(BASE, 'tiers.json'), encoding='utf-8'))
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'omcore411@gmail.com')


def user_rank(uid):
    """Highest package the customer has PAID for (status 'paid' = accepted by admin / gateway)."""
    best = 0
    for r in db().execute("SELECT tier FROM payments WHERE user_id=? AND status='paid'", (uid,)):
        best = max(best, TIER_RANK.get(r['tier'], 0))
    return best


def tpl_rank(tid):
    row = db().execute('SELECT config FROM templates WHERE id=?', (tid,)).fetchone()
    t = json.loads(row['config']).get('t') if row else None
    ov = db().execute('SELECT data FROM tpl_overrides WHERE id=?', (tid,)).fetchone()
    if ov and json.loads(ov['data']).get('tier'):
        t = json.loads(ov['data'])['tier']
    t = t or TIERS_MAP.get(tid)
    return TIER_RANK.get(t, 3)


def notify_admin(subject, body):
    """Email the owner. Needs SMTP_* in .env; otherwise it is printed on the server console (and the admin panel shows it anyway)."""
    def run():
        if not _send_mail(ADMIN_EMAIL, subject, body):
            print('[admin notification — SMTP not configured] %s\n%s' % (subject, body))
    threading.Thread(target=run, daemon=True).start()


def enforce_user_invitations(uid):
    """Disable/restore published invitations after a payment is accepted/refunded."""
    rk = user_rank(uid)
    for r in db().execute("SELECT id,template_id,status FROM invitations WHERE user_id=?", (uid,)).fetchall():
        ok = rk >= tpl_rank(r['template_id'])
        if r['status'] == 'published' and not ok:
            db().execute("UPDATE invitations SET status='disabled' WHERE id=?", (r['id'],))
        elif r['status'] == 'disabled' and ok:
            db().execute("UPDATE invitations SET status='published' WHERE id=?", (r['id'],))
        db().execute('UPDATE invitations SET tier=? WHERE id=?', (RANK_TIER.get(rk), r['id']))


def covered_rank(inv_id, settings):
    allow_pending = settings.get('allowPendingPublish', True)
    best = 0
    for r in db().execute('SELECT tier,status FROM payments WHERE inv_id=?', (inv_id,)):
        if r['status'] == 'paid' or (r['status'] == 'pending' and allow_pending):
            best = max(best, TIER_RANK.get(r['tier'], 0))
    return best


def refresh_tier(inv_id):
    best = covered_rank(inv_id, {'allowPendingPublish': True})
    db().execute('UPDATE invitations SET tier=? WHERE id=?', (RANK_TIER.get(best), inv_id))


@app.post('/api/save')
@login_required
def api_save():
    u = current_user()
    adm = u['role'] == 'admin'
    d = db()
    body = request.get_json(force=True, silent=True) or {}
    up, de = body.get('upserts', {}), body.get('deletes', {})
    s = get_settings()
    errors = []

    # --- payments
    for p in up.get('payments', []):
        pid = str(p.get('id', ''))[:40]
        if not re.match(r'^[A-Za-z0-9_-]+$', pid):
            continue
        row = d.execute('SELECT * FROM payments WHERE id=?', (pid,)).fetchone()
        if row:
            if adm and p.get('status') in ('paid', 'pending', 'failed', 'refunded') and p['status'] != row['status']:
                d.execute('UPDATE payments SET status=? WHERE id=?', (p['status'], pid))
                log('payment-' + p['status'], pid)
                enforce_user_invitations(row['user_id'])
                cu = d.execute('SELECT name,email FROM users WHERE id=?', (row['user_id'],)).fetchone()
                if cu and p['status'] == 'paid':
                    _send_mail(cu['email'], 'Your OM Designs payment is accepted',
                               'Hello %s,\n\nYour payment %s for the %s package has been accepted. You can now choose a design and create your invitation: %s/dashboard\n\nThank you,\nOM Designs' % (cu['name'], row['no'], row['pkg_name'], request.host_url.rstrip('/')))
            continue
        inv = d.execute('SELECT * FROM invitations WHERE id=?', (p.get('invId'),)).fetchone() if p.get('invId') else None
        if p.get('invId') and (not inv or (inv['user_id'] != u['id'] and not adm)):
            continue
        pay_uid = inv['user_id'] if inv else u['id']
        calc = pkg_price(s, p.get('pkg'), p.get('coupon'))
        if not calc:
            continue
        pk, base_, disc = calc
        method = p.get('method')
        if method not in ('demo', 'upi', 'bank', 'link', 'whatsapp'):
            continue
        if method == 'demo' and not s.get('pay', {}).get('demo', {}).get('on'):
            continue
        status = 'paid' if method == 'demo' else 'pending'
        n = d.execute('SELECT COUNT(*) c FROM payments').fetchone()['c'] + 1001
        extra = {k: p[k] for k in ('rzp',) if k in p}
        d.execute('INSERT INTO payments(id,no,user_id,inv_id,pkg,tier,pkg_name,amount,base,disc,coupon,method,status,ref,test,t,extra) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                  (pid, 'OM-%d' % n, pay_uid, inv['id'] if inv else None, pk['id'], pk['tier'], pk['name'], base_ - disc, base_, disc,
                   (p.get('coupon') or '')[:30] if disc else '', method, status, str(p.get('ref', ''))[:80],
                   1 if method == 'demo' else 0, now(), json.dumps(extra)))
        log('payment', pid)
        enforce_user_invitations(pay_uid)
        pu = d.execute('SELECT name,email,phone FROM users WHERE id=?', (pay_uid,)).fetchone()
        notify_admin('New payment %s — %s ₹%s (%s)' % ('OM-%d' % n, pk['name'], base_ - disc, status.upper()),
                     'A customer submitted a payment on OM Designs.\n\nCustomer : %s\nEmail    : %s\nPhone    : %s\nPackage  : %s\nAmount   : ₹%s\nMethod   : %s\nReference: %s\nStatus   : %s\n\n%s\nOpen your admin panel → Payments and mark it PAID to unlock their account.'
                     % (pu['name'], pu['email'], pu['phone'], pk['name'], base_ - disc, method, p.get('ref', ''), status,
                        'This is a TEST payment (demo mode).' if method == 'demo' else 'Check your bank/UPI app for this amount and the reference above.'))

    # --- invitations
    for inv in up.get('invitations', []):
        iid = str(inv.get('id', ''))[:40]
        if not re.match(r'^[A-Za-z0-9_-]+$', iid):
            continue
        row = d.execute('SELECT * FROM invitations WHERE id=?', (iid,)).fetchone()
        if row and row['user_id'] != u['id'] and not adm:
            continue
        slug = (inv.get('slug') or '').strip().lower() or None
        if slug and not valid_slug(slug):
            errors.append('Link name "%s" is not valid (use letters, numbers and hyphens).' % slug)
            slug = row['slug'] if row else None
        elif slug and d.execute('SELECT 1 FROM invitations WHERE slug=? AND id<>?', (slug, iid)).fetchone():
            errors.append('The link name "%s" is already taken.' % slug)
            slug = row['slug'] if row else None
        data = json.dumps(inv.get('data') or {}, ensure_ascii=False)
        if len(data) > 400000:
            errors.append('Invitation is too large.')
            continue
        owner = row['user_id'] if row else u['id']
        tid_ = inv.get('templateId') or (row['template_id'] if row else '')
        if not adm and user_rank(owner) < tpl_rank(tid_):
            errors.append('Please choose and pay for a package that includes this design before using it.')
            continue
        owner_admin = (d.execute('SELECT role FROM users WHERE id=?', (owner,)).fetchone() or {'role': ''})['role'] == 'admin'
        want = inv.get('status', 'draft')
        cur = row['status'] if row else 'draft'
        status = cur
        if cur == 'disabled' and not adm:
            status = 'disabled'
        elif want in ('draft', 'published'):
            status = want
        elif want == 'disabled' and adm:
            status = 'disabled'
        if status == 'published' and cur != 'published' and not owner_admin and user_rank(owner) < tpl_rank(tid_):
            status = 'draft'
            errors.append('Payment is required before publishing.')
        if row:
            d.execute('UPDATE invitations SET template_id=?,slug=?,status=?,data=?,updated=? WHERE id=?',
                      (inv.get('templateId') or row['template_id'], slug, status, data, now(), iid))
        else:
            status = 'draft' if not owner_admin else status
            d.execute('INSERT INTO invitations(id,user_id,template_id,slug,status,tier,data,views,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?)',
                      (iid, u['id'], inv.get('templateId'), slug, status, None, data, 0, now(), now()))
        if owner_admin:
            d.execute("UPDATE invitations SET tier='signature' WHERE id=?", (iid,))
        else:
            d.execute('UPDATE invitations SET tier=? WHERE id=?', (RANK_TIER.get(user_rank(owner)), iid))
        if status == 'published' and cur != 'published':
            log('publish', iid)

    # --- admin-only
    if adm:
        for usr in up.get('users', []):
            if usr.get('id') != u['id'] and 'active' in usr:
                d.execute('UPDATE users SET active=? WHERE id=? AND role<>?', (1 if usr['active'] else 0, usr['id'], 'admin'))
                if not usr['active']:
                    d.execute("UPDATE invitations SET status='disabled' WHERE user_id=? AND status='published'", (usr['id'],))
                log('user-' + ('enabled' if usr['active'] else 'disabled'), usr['id'])
        if body.get('settings') is not None:
            d.execute("INSERT INTO settings(key,value) VALUES('settings',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                      (json.dumps(body['settings'], ensure_ascii=False),))
        if body.get('tplOverrides') is not None:
            d.execute('DELETE FROM tpl_overrides')
            for k, v in body['tplOverrides'].items():
                d.execute('INSERT INTO tpl_overrides(id,data) VALUES(?,?)', (k, json.dumps(v, ensure_ascii=False)))
        for t in up.get('customTemplates', []):
            if re.match(r'^[A-Za-z0-9_-]+$', str(t.get('id', ''))):
                d.execute('INSERT INTO templates(id,config) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET config=excluded.config',
                          (t['id'], json.dumps(t, ensure_ascii=False)))
        for tid in de.get('customTemplates', []):
            d.execute('DELETE FROM templates WHERE id=?', (tid,))
        for uid in de.get('users', []):
            if uid != u['id']:
                d.execute('DELETE FROM users WHERE id=? AND role<>?', (uid, 'admin'))
    for iid in de.get('invitations', []):
        row = d.execute('SELECT user_id FROM invitations WHERE id=?', (iid,)).fetchone()
        if row and (row['user_id'] == u['id'] or adm):
            d.execute('DELETE FROM invitations WHERE id=?', (iid,))
    d.commit()
    touched = [str(x.get('id')) for x in up.get('invitations', [])]
    fresh = []
    for tid in touched:
        r = d.execute('SELECT * FROM invitations WHERE id=?', (tid,)).fetchone()
        if r and (r['user_id'] == u['id'] or adm):
            fresh.append({'id': r['id'], 'status': r['status'], 'tier': r['tier'], 'slug': r['slug'] or '', 'views': r['views']})
    return jsonify(ok=True, errors=errors, invitations=fresh)


# ------------------------------------------------------------------ uploads
@app.post('/api/upload')
@login_required
def api_upload():
    u = current_user()
    d = request.get_json(force=True, silent=True) or {}
    m = re.match(r'^data:image/(jpeg|png|webp);base64,(.+)$', d.get('data', ''), re.S)
    if not m:
        return jsonify(error='Unsupported image'), 400
    raw = base64.b64decode(m.group(2))
    if len(raw) > 4 * 1024 * 1024:
        return jsonify(error='Image too large (max 4 MB)'), 413
    ext = {'jpeg': 'jpg', 'png': 'png', 'webp': 'webp'}[m.group(1)]
    name = '%s.%s' % (secrets.token_hex(10), ext)
    open(os.path.join(UPLOAD_DIR, name), 'wb').write(raw)
    url = '/uploads/' + name
    db().execute('INSERT INTO uploads(id,user_id,url,size,t) VALUES(?,?,?,?,?)', (name, u['id'], url, len(raw), now()))
    db().commit()
    return jsonify(url=url)


@app.route('/uploads/<path:name>')
def uploads(name):
    return send_from_directory(UPLOAD_DIR, name, max_age=3600 * 24 * 30)


# ------------------------------------------------------------------ razorpay (server-side verified)
def rzp_call(path, payload):
    req = urllib.request.Request('https://api.razorpay.com/v1/' + path, data=json.dumps(payload).encode(),
                                 headers={'Content-Type': 'application/json',
                                          'Authorization': 'Basic ' + base64.b64encode(f'{RZP_KEY_ID}:{RZP_KEY_SECRET}'.encode()).decode()})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read())


@app.post('/api/razorpay/order')
@login_required
def rzp_order():
    if not (RZP_KEY_ID and RZP_KEY_SECRET):
        return jsonify(error='Razorpay is not configured on the server'), 400
    d = request.get_json(force=True, silent=True) or {}
    calc = pkg_price(get_settings(), d.get('pkg'), d.get('coupon'))
    if not calc:
        return jsonify(error='Unknown package'), 400
    pk, base_, disc = calc
    o = rzp_call('orders', {'amount': (base_ - disc) * 100, 'currency': 'INR', 'receipt': 'omd-' + secrets.token_hex(4)})
    return jsonify(orderId=o['id'], amount=o['amount'], key=RZP_KEY_ID)


@app.post('/api/razorpay/verify')
@login_required
def rzp_verify():
    u = current_user()
    d = request.get_json(force=True, silent=True) or {}
    msg = f"{d.get('order_id')}|{d.get('payment_id')}".encode()
    good = hmac.new(RZP_KEY_SECRET.encode(), msg, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(good, d.get('signature') or ''):
        return jsonify(error='Signature mismatch'), 400
    inv = db().execute('SELECT * FROM invitations WHERE id=?', (d.get('invId'),)).fetchone() if d.get('invId') else None
    calc = pkg_price(get_settings(), d.get('pkg'), d.get('coupon'))
    if (d.get('invId') and (not inv or inv['user_id'] != u['id'])) or not calc:
        return jsonify(error='Invalid order'), 400
    pk, base_, disc = calc
    pid = 'pay' + secrets.token_hex(6)
    n = db().execute('SELECT COUNT(*) c FROM payments').fetchone()['c'] + 1001
    db().execute('INSERT INTO payments(id,no,user_id,inv_id,pkg,tier,pkg_name,amount,base,disc,coupon,method,status,ref,test,t,extra) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                 (pid, 'OM-%d' % n, u['id'], inv['id'] if inv else None, pk['id'], pk['tier'], pk['name'], base_ - disc, base_, disc,
                  (d.get('coupon') or '')[:30] if disc else '', 'razorpay', 'paid', d.get('payment_id'), 0, now(), '{}'))
    enforce_user_invitations(u['id'])
    log('payment', pid)
    db().commit()
    notify_admin('Razorpay payment OM-%d — %s ₹%s (PAID)' % (n, pk['name'], base_ - disc), 'Customer %s <%s> paid ₹%s for %s via Razorpay.' % (u['name'], u['email'], base_ - disc, pk['name']))
    return jsonify(ok=True, id=pid)


# ------------------------------------------------------------------ standalone export (single HTML file)
EXPORT_JS = ['art.js', 'i18n.js', 'i18n2.js', 'designs.js', 'inv.js', 'standalone.js']


def build_export(inv, custom, overrides):
    css = ''.join(open(os.path.join(BASE, 'static/css/inv.css'), encoding='utf-8').read() for _ in [0])
    fonts = open(os.path.join(BASE, 'templates', '_fonts.html'), encoding='utf-8').read().strip()
    imgs = {}
    for f in os.listdir(os.path.join(BASE, 'static/img')):
        if f.endswith('.webp') and f != 'logo.webp':
            imgs[f[:-5]] = 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(BASE, 'static/img', f), 'rb').read()).decode()
    payload = json.dumps({'inv': inv, 'custom': custom, 'overrides': overrides}, ensure_ascii=False)

    def inline_upload(m):
        p = os.path.join(UPLOAD_DIR, os.path.basename(m.group(1)))
        if os.path.exists(p):
            ext = p.rsplit('.', 1)[-1].replace('jpg', 'jpeg')
            return 'data:image/%s;base64,%s' % (ext, base64.b64encode(open(p, 'rb').read()).decode())
        return m.group(0)
    payload = re.sub(r'/uploads/([A-Za-z0-9._-]+)', inline_upload, payload).replace('</', '<\\/')
    js = 'const IMGDATA=' + json.dumps(imgs) + ';\n' + '\n'.join(
        open(os.path.join(BASE, 'static/js', f), encoding='utf-8').read() for f in EXPORT_JS)
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>Wedding Invitation</title>%s<style>html,body{margin:0}%s</style></head><body><div id="kdefs"></div><div id="root"></div>'
            '<script>window.__EXPORT__=%s;</script><script>%s</script></body></html>') % (fonts, css, payload, js)


@app.post('/api/export')
@login_required
def api_export():
    u = current_user()
    d = request.get_json(force=True, silent=True) or {}
    customs = [json.loads(r['config']) for r in db().execute('SELECT config FROM templates')]
    over = {r['id']: json.loads(r['data']) for r in db().execute('SELECT * FROM tpl_overrides')}
    if u['role'] == 'admin' and d.get('template'):  # export a sample of a design
        inv = {'id': 'tpl-' + d['template']['templateId'], 'templateId': d['template']['templateId'],
               'data': d['template']['data'], 'tier': 'signature', 'slug': ''}
        name = d['template']['templateId']
    else:
        r = db().execute('SELECT * FROM invitations WHERE id=?', (d.get('invId'),)).fetchone()
        if not r or (r['user_id'] != u['id'] and u['role'] != 'admin'):
            return jsonify(error='Not found'), 404
        if u['role'] != 'admin' and r['status'] != 'published':
            return jsonify(error='Publish your invitation first.'), 403
        inv = inv_json(r)
        name = r['slug'] or r['id']
    html = build_export(inv, customs, over)
    resp = make_response(html)
    resp.headers['Content-Type'] = 'text/html; charset=utf-8'
    resp.headers['Content-Disposition'] = 'attachment; filename="%s.html"' % re.sub(r'[^a-z0-9-]+', '-', name.lower())
    return resp


# ------------------------------------------------------------------ pages
def page(tpl, **kw):
    resp = make_response(render_template(tpl, noindex=tpl.startswith('admin/'), **kw))
    resp.headers['Cache-Control'] = 'no-store'
    return resp


@app.route('/')
def p_home(): return page('home.html')
@app.route('/templates')
def p_templates(): return page('templates.html')
@app.route('/pricing')
def p_pricing(): return page('pricing.html')
@app.route('/login')
def p_login(): return page('login.html')
@app.route('/forgot')
def p_forgot(): return page('forgot.html')
@app.route('/reset/<token>')
def p_reset(token): return page('reset.html', token=token)
@app.route('/contact')
def p_contact(): return page('contact.html')
@app.route('/my-plan')
def p_myplan(): return page('myplan.html')
@app.route('/register')
def p_register(): return page('register.html')
@app.route('/dashboard')
@app.route('/dashboard/<sub>')
def p_dashboard(sub=''): return page('dashboard.html') if current_user() else redirect('/login?next=/dashboard')
@app.route('/new/<tid>')
def p_new(tid): return page('new.html', tid=tid) if current_user() else redirect('/register?next=/new/' + tid)
@app.route('/edit/<iid>')
def p_edit(iid): return page('editor.html') if current_user() else redirect('/login?next=/edit/' + iid)
@app.route('/checkout/<iid>')
def p_checkout(iid): return page('checkout.html') if current_user() else redirect('/login?next=/checkout/' + iid)
@app.route('/receipt/<pid>')
def p_receipt(pid): return page('receipt.html') if current_user() else redirect('/login')
@app.route('/t/<tid>')
def p_design(tid): return page('design.html', tid=tid)
@app.route('/preview/<tid>')
def p_preview(tid): return redirect('/templates?preview=' + tid)


@app.route('/i/<slug>')
def p_invitation(slug):
    r = db().execute('SELECT * FROM invitations WHERE slug=?', (slug,)).fetchone()
    if not r or r['status'] == 'draft':
        return page('404.html', msg='This invitation could not be found.'), 404
    if r['status'] == 'disabled':
        return page('404.html', msg='This invitation is currently unavailable.'), 404
    k = 'v' + r['id']
    if not session.get(k):
        db().execute('UPDATE invitations SET views=views+1 WHERE id=?', (r['id'],))
        log('view', r['id'])
        db().commit()
        session[k] = 1
    return page('invitation.html', inv=inv_json(r))


@app.route('/p/<iid>')
def p_owner_preview(iid):
    u = current_user()
    r = db().execute('SELECT * FROM invitations WHERE id=?', (iid,)).fetchone()
    if not u or not r or (r['user_id'] != u['id'] and u['role'] != 'admin'):
        abort(404)
    return page('invitation.html', inv=inv_json(r))


# admin lives ONLY at a secret address from .env (ADMIN_PATH). /admin does not exist.
if ADMIN_PATH:
    @app.route('/%s' % ADMIN_PATH)
    @app.route('/%s/<tab>' % ADMIN_PATH)
    def p_admin(tab='overview'):
        u = current_user()
        if not u or u['role'] != 'admin':
            return page('admin/login.html', admin_path=ADMIN_PATH)
        return page('admin/panel.html', admin_path=ADMIN_PATH)


@app.errorhandler(404)
def e404(_):
    return page('404.html', msg='Page not found.'), 404


@app.after_request
def headers(resp):
    resp.headers['X-Content-Type-Options'] = 'nosniff'
    resp.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    return resp


with app.app_context():
    init_db()   # safe to repeat: every table uses IF NOT EXISTS

if __name__ == '__main__':
    app.run(host=os.environ.get('HOST', '127.0.0.1'), port=int(os.environ.get('PORT', 5000)), debug=os.environ.get('DEBUG') == '1')
