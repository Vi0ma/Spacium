# Run from the repository root for a maintenance window. No shell redirection.
import argparse
import hashlib
import os
from pathlib import Path
import subprocess
import tarfile

parser = argparse.ArgumentParser()
parser.add_argument('config', type=Path)
parser.add_argument('destination', type=Path, help='New private backup directory')
parser.add_argument('--project', default='spacium-production')
args = parser.parse_args()
os.umask(0o077)
out = args.destination.resolve()
if out.is_relative_to(Path.cwd().resolve()) and not out.is_relative_to(Path('.local').resolve()):
    parser.error('Choose private storage outside your source tree')
dc = ['docker','compose','--env-file',str(args.config),'-p',args.project,'-f','compose.production.yml']

def run(*cmd, **kwargs):
    return subprocess.run([*dc,*cmd], check=True, **kwargs)

if run('ps','--status','running','--services','api',capture_output=True,text=True).stdout.strip()!='api':
    raise SystemExit('Expected a running API. Check the project name before maintenance.')
out.mkdir(mode=0o700, parents=True, exist_ok=False)
dump = out/'db.dump'
models = out/'furniture.tar.gz'
run('stop','api')
try:
    with dump.open('xb') as f:
        run('exec','-T','db','pg_dump','-U','spacium_operator','-d','spacium_public',
            '-Fc','--exclude-table-data=public.spring_session*',stdout=f)
    with dump.open('rb') as f:
        run('exec','-T','db','pg_restore','--file=/dev/null',stdin=f)
    with models.open('xb') as f:
        run('run','--rm','-T','--no-deps','--entrypoint','tar','api',
            '-C','/var/lib/spacium','-czf','-','.',stdout=f)
    with tarfile.open(models,'r:gz') as archive:
        for member in archive:
            if not (member.isfile() or member.isdir()) or Path(member.name).is_absolute() or '..' in Path(member.name).parts:
                raise RuntimeError('Unexpected archive entry')
    with (out/'SHA256SUMS').open('x',encoding='ascii',newline='\n') as sums:
        for path in (dump,models):
            digest = hashlib.sha256()
            with path.open('rb') as f:
                for block in iter(lambda:f.read(1024*1024),b''):
                    digest.update(block)
            sums.write(f'{digest.hexdigest()}  {path.name}\n')
finally:
    run('start','api')
print('Verified archive structure and wrote checksums. Perform a restore drill before relying on this backup.')
