import json,urllib.request,hashlib,struct,uuid,concurrent.futures
from pathlib import Path
UA='SPACIUM-Furniture-Acquisition/5.1 (local development; CC0 catalog)'
Path('.local/m51').mkdir(parents=True,exist_ok=True)
Path('backend/assets/bundled').mkdir(parents=True,exist_ok=True)
if not Path('.local/m51/polyhaven-assets.json').exists():
 request=urllib.request.Request('https://api.polyhaven.com/assets?t=models',headers={'User-Agent':UA})
 Path('.local/m51/polyhaven-assets.json').write_bytes(urllib.request.urlopen(request,timeout=60).read())
assets=json.loads(Path('.local/m51/polyhaven-assets.json').read_text())
chosen={'GothicBed_01':'Beds','potted_plant_01':'Plants','Sofa_01':'Sofas','ArmChair_01':'Chairs','SchoolDesk_01':'Desks','wooden_table_02':'Tables','GothicCabinet_01':'Storage','Shelf_01':'Shelves','ClassicNightstand_01':'Nightstands','ceramic_vase_01':'Decor'}
def fetch(url):
 if not url.startswith(('https://api.polyhaven.com/','https://dl.polyhaven.org/')):raise ValueError('Unapproved acquisition host')
 return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=90).read()
def acquire(pair):
 id,category=pair;meta=assets[id];cached=Path('.local/m51/'+id+'-files.json')
 if not cached.exists():cached.write_bytes(fetch('https://api.polyhaven.com/files/'+id))
 files=json.loads(cached.read_text());info=files['gltf']['1k']['gltf'];source=Path('.local/m51/sources')/id;source.mkdir(parents=True,exist_ok=True)
 def get(name,entry):
  path=source/name;path.parent.mkdir(parents=True,exist_ok=True)
  if not path.exists():path.write_bytes(fetch(entry['url']))
  data=path.read_bytes()
  if hashlib.md5(data).hexdigest()!=entry['md5']:raise ValueError('Provider checksum mismatch '+name)
  return data
 gltf=get(id+'.gltf',info);g=json.loads(gltf);deps={name:get(name,entry) for name,entry in info.get('include',{}).items()}
 binary=bytearray();offsets=[]
 for buffer in g['buffers']:
  while len(binary)%4:binary.append(0)
  offsets.append(len(binary));binary.extend(deps[buffer['uri']])
 for view in g.get('bufferViews',[]):view['byteOffset']=view.get('byteOffset',0)+offsets[view['buffer']];view['buffer']=0
 for image in g.get('images',[]):
  if 'uri' not in image:continue
  data=deps[image.pop('uri')]
  while len(binary)%4:binary.append(0)
  image['bufferView']=len(g.setdefault('bufferViews',[]));image['mimeType']='image/png' if data.startswith(b'\x89PNG') else 'image/jpeg';g['bufferViews'].append({'buffer':0,'byteOffset':len(binary),'byteLength':len(data)});binary.extend(data)
 g['buffers']=[{'byteLength':len(binary)}]
 j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);binary+=b'\0'*((-len(binary))%4)
 glb=struct.pack('<III',0x46546c67,2,28+len(j)+len(binary))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(binary),0x004e4942)+binary
 asset_id=str(uuid.uuid5(uuid.NAMESPACE_URL,'https://polyhaven.com/a/'+id));out=Path('backend/assets/bundled')/asset_id;out.mkdir(exist_ok=True);(out/'model.glb').write_bytes(glb)
 row={'id':asset_id,'providerAssetId':id,'name':meta['name'],'category':category,'provider':'Poly Haven','collection':'Realistic','sourceUrl':'https://polyhaven.com/a/'+id,'license':'CC0-1.0','licenseUrl':'https://polyhaven.com/license','modelFile':asset_id+'/model.glb','thumbnailFile':asset_id+'/thumbnail.png','bytes':len(glb),'sha256':hashlib.sha256(glb).hexdigest(),'sourceDimensionsMm':meta.get('dimensions'),'sourceGltfUrl':info['url'],'sourceMd5':info['md5'],'textureResolution':'1K','downloadedAt':'2026-10-30','conversion':'Lossless glTF JSON/BIN/image embedding into GLB; no mesh/material/UV/transform changes','files':info}
 print(id,len(glb), 'bytes',len(g.get('meshes',[])),'meshes',len(g.get('images',[])),'images',flush=True);return row
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:rows=list(pool.map(acquire,chosen.items()))
Path('backend/assets/bundled/manifest.json').write_text(json.dumps(rows,indent=2));Path('backend/assets/bundled/LICENSE.md').write_text('Bundled models: Poly Haven, CC0-1.0. Original asset URLs and provider checksums in manifest.json. License verified 2026-10-30: https://polyhaven.com/license . Acquisition used the official API and SPACIUM identifying User-Agent. Thumbnails are SPACIUM renders of the CC0 meshes, not provider preview images.\n')
