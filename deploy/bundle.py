# Assemble only application build inputs from the working tree, including new files.
from pathlib import Path
import hashlib
import argparse
import subprocess
import re
import tarfile

parser = argparse.ArgumentParser()
parser.add_argument('--name',default='spacium-release')
name = parser.parse_args().name
if not re.fullmatch('[A-Za-z0-9_-]+',name):
    parser.error('Expected a simple archive name')
out = Path('.local')/(name+'.tar.gz')
out.parent.mkdir(exist_ok=True)
files = [Path(name) for name in (
    'Dockerfile','.dockerignore','compose.production.yml','deploy/Caddyfile','deploy/theme-bootstrap.mjs',
    'deploy/first-start.py','deploy/production.env.example','deploy/verify.sql','deploy/backup.py','deploy/create-config.py','docs/production-deployment.md',
    'scripts/db/provision-roles.sql','backend/pom.xml','frontend/index.html',
    'frontend/package.json','frontend/package-lock.json','frontend/tsconfig.json',
    'frontend/vite.config.ts','samples/plan-import-l-room.dxf',
    'samples/bulk-import/container-additions.xlsx')]
files += list(Path('samples/optimization').glob('previews-*.json'))
for directory in ['frontend/src','backend/src/main','backend/assets/bundled']:
    for p in Path(directory).rglob('*'):
        if p.is_file():
            if p.suffix.lower() not in {'.ts','.tsx','.css','.svg','.java','.sql','.yml',
                                         '.json','.png','.jpg','.webp','.glb','.md','.txt'}:
                raise ValueError(f'Unexpected build input, inspect before packaging: {p}')
            files.append(p)
known = set(subprocess.check_output(['git','ls-files','-z']).decode().strip('\0').split('\0'))
# This release also contains reviewed files that have not yet been committed.
known.update({
    'backend/src/main/java/com/spacium/chat/ChatController.java',
    'backend/src/main/java/com/spacium/deployment/Migrate.java',
    'backend/src/main/java/com/spacium/deployment/ProductionFilter.java',
    'backend/src/main/resources/db/migration/V10__organization_chat.sql',
    'frontend/src/pages/DemoPicker.tsx','frontend/src/pages/TeamChat.tsx',
    'frontend/src/pages/chat.css','frontend/src/pages/chat.test.ts','frontend/src/pages/demo.test.ts',
    'frontend/src/ui/Feedback.tsx','frontend/src/ui/Guide.tsx','frontend/src/ui/polish.css',
})
for p in files:
    if not p.is_file() or p.is_symlink() or not p.resolve().is_relative_to(Path.cwd().resolve()):
        raise ValueError(f'Invalid source: {p}')
    if p.parts[0] in {'frontend','backend','samples'} and p.as_posix() not in known:
        raise ValueError(f'Unreviewed build input: {p}')
    if p.suffix not in {'.glb','.xlsx','.png'} and re.search(
            rb'-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|(?:github_pat_|ghp_|AKIA)[A-Za-z0-9_]{16,}|(?:OPERATOR|MIGRATOR|RUNTIME)_SECRET=[a-f0-9]{64}',
            p.read_bytes()):
        raise ValueError(f'Possible secret in {p}')
with tarfile.open(out,'x:gz') as archive:
    for p in sorted(files):
        archive.add(p,arcname=p.as_posix(),recursive=False)
print(len(files),'build inputs',out,hashlib.sha256(out.read_bytes()).hexdigest())
