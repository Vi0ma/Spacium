"""Reproduce the real CC0 multi-file fixture without changing the bundled catalog."""
import hashlib
import json
import urllib.request
import zipfile
from pathlib import Path

manifest = json.loads(Path('backend/assets/bundled/manifest.json').read_text(encoding='utf-8'))
asset = next(a for a in manifest if a['providerAssetId'] == 'ArmChair_01')
source = Path('.local/m51/sources/ArmChair_01')
output = Path('.local/gltf-import')
output.mkdir(parents=True, exist_ok=True)
source.mkdir(parents=True, exist_ok=True)

def acquire(name, url, checksum):
    if not url.startswith('https://dl.polyhaven.org/'):
        raise ValueError('Unapproved fixture host')
    target = source / name
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists():
        request = urllib.request.Request(url, headers={
            'User-Agent': 'SPACIUM-Import-Verification/1.0 (local development; Poly Haven CC0 fixture)'})
        target.write_bytes(urllib.request.urlopen(request, timeout=90).read())
    if hashlib.md5(target.read_bytes()).hexdigest() != checksum:
        raise ValueError('Provider checksum mismatch: ' + name)

acquire('ArmChair_01.gltf', asset['sourceGltfUrl'], asset['sourceMd5'])
for name, metadata in asset['files']['include'].items():
    acquire(name, metadata['url'], metadata['md5'])

files = [source / 'ArmChair_01.gltf'] + [source / name for name in asset['files']['include']]
for filename, prefix, omit in [('real-polyhaven-chair.zip', 'download/', False),
                                ('missing-texture.zip', '', True),
                                ('multiple-models.zip', 'download/', False)]:
    with zipfile.ZipFile(output / filename, 'w', zipfile.ZIP_DEFLATED) as archive:
        for file in files:
            if not (omit and 'diff' in file.name):
                archive.write(file, prefix + file.relative_to(source).as_posix())
        if filename == 'multiple-models.zip':
            archive.writestr('download/second-chair.gltf', files[0].read_bytes())
with zipfile.ZipFile(output / 'unsafe-path.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
    archive.writestr('../model.gltf', '{}')
with zipfile.ZipFile(output / 'external-url.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
    root = json.loads(files[0].read_text(encoding='utf-8'))
    root['buffers'][0]['uri'] = 'https://example.invalid/never-fetch.bin'
    archive.writestr('model.gltf', json.dumps(root))
(output / 'broken.zip').write_bytes(b'PK\x03\x04broken archive')
(output / 'provenance.json').write_text(json.dumps({
    'asset': asset['providerAssetId'], 'sourceUrl': asset['sourceUrl'],
    'sourceGltfUrl': asset['sourceGltfUrl'], 'license': asset['license'],
    'providerMd5Verified': True,
    'files': [{'path': file.relative_to(source).as_posix(), 'bytes': file.stat().st_size,
               'sha256': hashlib.sha256(file.read_bytes()).hexdigest()} for file in files]
}, indent=2), encoding='utf-8')
print('Verified original Poly Haven glTF/BIN/three textures; prepared real and negative ZIP fixtures.')
