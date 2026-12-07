"""One-time setup: creates the database, your admin account and the .env file.
Usage:  python setup.py
"""
import getpass, os, secrets, sqlite3, sys, time
from werkzeug.security import generate_password_hash

BASE = os.path.dirname(os.path.abspath(__file__))
ENV = os.path.join(BASE, '.env')
env = {}
if os.path.exists(ENV):
    for l in open(ENV, encoding='utf-8'):
        if '=' in l and not l.startswith('#'):
            k, v = l.strip().split('=', 1); env[k] = v

env.setdefault('SECRET_KEY', secrets.token_hex(32))
env.setdefault('ADMIN_PATH', 'om-' + secrets.token_urlsafe(14).replace('_', 'x').replace('-', 'y'))
env.setdefault('DATABASE', os.path.join(BASE, 'instance', 'omdesigns.db'))
for k in ('RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'):
    env.setdefault(k, '')
env.setdefault('HTTPS', '0')

db = env['DATABASE']
os.makedirs(os.path.dirname(db), exist_ok=True)
con = sqlite3.connect(db)
con.executescript(open(os.path.join(BASE, 'schema.sql'), encoding='utf-8').read())

print('\n== OM Designs admin account ==')
email = (os.environ.get('OM_ADMIN_EMAIL') or input('Admin email: ')).strip().lower()
pw = os.environ.get('OM_ADMIN_PASSWORD') or getpass.getpass('Admin password (min 8 chars): ')
if len(pw) < 8:
    sys.exit('Password too short.')
row = con.execute('SELECT id FROM users WHERE email=?', (email,)).fetchone()
if row:
    con.execute("UPDATE users SET pw_hash=?, role='admin', active=1 WHERE id=?", (generate_password_hash(pw), row[0]))
else:
    con.execute("INSERT INTO users(id,name,email,pw_hash,role,active,created) VALUES(?,?,?,?,?,?,?)",
                ('u' + secrets.token_hex(6), 'Admin', email, generate_password_hash(pw), 'admin', 1, int(time.time() * 1000)))
con.commit(); con.close()

with open(ENV, 'w', encoding='utf-8') as f:
    f.write('# OM Designs configuration — keep this file private, never share or commit it\n')
    for k, v in env.items():
        f.write('%s=%s\n' % (k, v))
print('\nDone.\n  Database : %s\n  Admin URL: /%s   (keep this address secret; there is no /admin)\n' % (db, env['ADMIN_PATH']))
print('Start the site:  python app.py   then open http://127.0.0.1:5000')
