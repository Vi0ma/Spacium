# Run from the release directory. Never re-provision an existing instance.
import argparse
import json
import os
from pathlib import Path
import re
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('config', type=Path)
parser.add_argument('--check', action='store_true', help='Preflight only. Never starts a service.')
args = parser.parse_args()
project = 'spacium-production'
cfg = args.config.resolve(strict=True)
if os.name == 'posix' and cfg.stat().st_mode & 0o077:
    parser.error('Set the configuration permissions to 600')
if not args.check and cfg.is_relative_to(Path.cwd().resolve()):
    parser.error('Keep production configuration outside the source directory')
keys = {'PUBLIC_HOST','RELEASE','DEMO_HASH','OPERATOR_SECRET','MIGRATOR_SECRET',
        'RUNTIME_SECRET','HTTP_PORT','HTTPS_PORT','BIND_IP'}
if keys.intersection(os.environ):
    parser.error('Unset shell overrides of the deployment variables before the first installation')
dc = ['docker','compose','--env-file',str(cfg),'-p',project,'-f','compose.production.yml']

def output(*cmd):
    return subprocess.run(cmd, check=True, stdout=subprocess.PIPE, text=True).stdout

# Do not print the expanded configuration or put credentials in command arguments.
services = json.loads(output(*dc,'--profile','ops','config','--format','json'))['services']
web = services['web']
host = web['environment']['PUBLIC_HOST']
if not re.fullmatch(r'[a-z0-9][a-z0-9.-]*[.][a-z]{2,63}', host) or host.endswith(('.example','.invalid','.test','.localhost')):
    parser.error('Specify a real DNS hostname')
if not re.fullmatch(r'\$2[aby]\$[0-9]{2}\$[./0-9A-Za-z]{53}', web['environment']['DEMO_HASH'].replace('$$','$')):
    parser.error('Invalid demo gate hash')
roles = {services['db']['environment']['POSTGRES_PASSWORD'],
         services['api']['environment']['DB_PASSWORD'],
         services['migrate']['environment']['MIGRATION_DB_PASSWORD']}
if len(roles)!=3 or not all(re.fullmatch('[a-f0-9]{64}',s) for s in roles):
    parser.error('Generate three distinct secrets with create-config.py')
if any(s.get('ports') for name,s in services.items() if name!='web'):
    parser.error('Only the web service may publish ports')
if {(p.get('host_ip'),str(p['published']),p['target']) for p in web['ports']} != {('0.0.0.0','80',80),('0.0.0.0','443',443)}:
    parser.error('Expected public HTTP and HTTPS on 80 and 443')
if output(*dc,'ps','-a','-q').strip() or any(
        name.startswith(project+'_') for name in output('docker','volume','ls','-q').splitlines()):
    parser.error('Existing project or volumes detected. Follow the update or recovery procedure.')
print('Preflight passed. Check DNS, VM firewall and free-tier quotas separately.')
if not args.check:
    for command in [('build','api','web'),('up','-d','--wait','db'),
                    ('run','--rm','provision'),('run','--rm','migrate'),('run','--rm','verify'),
                    ('up','-d','--no-build','--wait','api','web'),('ps',)]:
        subprocess.run([*dc,*command],check=True)
    print('Local services started. Verify public TLS and logins independently at https://'+host)
