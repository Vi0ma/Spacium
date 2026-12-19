# Run on the target host. Only a bcrypt digest goes to the edge.
import argparse
import os
from pathlib import Path
import re
import secrets
import subprocess

parser = argparse.ArgumentParser(description='Generate new SPACIUM secrets once')
parser.add_argument('host', help='DNS hostname, or localhost for isolated rehearsal')
parser.add_argument('release', help='Unique image tag for this build')
parser.add_argument('file', type=Path, help='New private configuration outside the checkout')
args = parser.parse_args()
if not re.fullmatch(r'[a-z0-9]+(?:[.-][a-z0-9]+)*', args.host):
    parser.error('Use a plain lower-case hostname')
if not re.fullmatch(r'[a-z0-9][a-z0-9._-]{0,100}', args.release):
    parser.error('Invalid release tag')
if args.host != 'localhost' and (args.file.resolve().is_relative_to(Path(__file__).resolve().parents[1])
                                 or args.file.resolve().is_relative_to(Path.cwd().resolve())):
    parser.error('Store public deployment credentials outside the release directory')
if args.file.exists():
    parser.error('Refusing to replace existing secrets')
os.umask(0o077)
password = secrets.token_urlsafe(24)
image = 'caddy:2-alpine@sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0'
digest = subprocess.run(['docker','run','--rm','-i','--network','none',image,'caddy','hash-password'],
                        input=password+'\n', text=True, capture_output=True, check=True).stdout.strip()
if not re.fullmatch(r'\$2[aby]\$[0-9]{2}\$[./0-9A-Za-z]{53}', digest):
    raise RuntimeError('Unexpected bcrypt format')
with args.file.open('x', encoding='utf-8',newline='\n') as config:
    config.write(f"PUBLIC_HOST={args.host}\nRELEASE={args.release}\nDEMO_HASH='{digest}'\n")
    for role in ('OPERATOR','MIGRATOR','RUNTIME'):
        config.write(role+'_SECRET='+secrets.token_hex(32)+'\n')
    if args.host!='localhost':
        config.write('BIND_IP=0.0.0.0\nHTTP_PORT=80\nHTTPS_PORT=443\n')
print('Store this demo gate password in your password manager. Username demo.')
print(password)
