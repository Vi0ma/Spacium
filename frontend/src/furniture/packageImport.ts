import {inspectGlbHeader} from './glb';

/** Local-only packaging. No dependency URI is ever given to fetch or GLTFLoader. */
export const PACKAGE_LIMITS={files:256,sourceBytes:64*1048576,jsonBytes:2000000};
export interface PackageEntry {path:string;size:number;read:()=>Promise<ArrayBuffer>}
export interface ImportPackage {entries:Map<string,PackageEntry>;models:string[]}
const fail=(message:string):never=>{throw new Error(message);};
function path(value:string){
 if(!value||value.includes('\\')||/[\x00-\x1f\x7f:?#]/.test(value)||value.startsWith('/')||value.split('/').some(p=>!p||p==='.'||p==='..'))fail('Unsafe package path: '+value);
 return value.normalize('NFC');
}
export function packageEntries(entries:PackageEntry[]):ImportPackage{
 if(entries.length>PACKAGE_LIMITS.files)fail('Package contains more than 256 files');
 const files=new Map<string,PackageEntry>(),names=new Set<string>();let total=0;
 for(const entry of entries){const name=path(entry.path),key=name.toLowerCase();if(names.has(key))fail('Duplicate or ambiguous package path: '+name);names.add(key);if(!Number.isSafeInteger(entry.size)||entry.size<0||(total+=entry.size)>PACKAGE_LIMITS.sourceBytes)fail('Package exceeds 64 MiB expanded size');files.set(name,{...entry,path:name});}
 const models=[...files.keys()].filter(n=>/\.(gltf|glb)$/i.test(n)&&!n.startsWith('__MACOSX/')).sort();
 if(!models.length)fail('No .gltf or .glb model found in this package');
 return {entries:files,models};
}
export function folderPackage(files:File[]){return packageEntries(files.map(file=>({path:file.webkitRelativePath||file.name,size:file.size,read:()=>file.arrayBuffer()})));}
function dependency(main:string,uri:unknown){
 if(typeof uri!=='string'||!uri||/[\\\x00-\x1f\x7f:?#]/.test(uri)||uri.startsWith('/'))fail('External URLs, data URIs and absolute dependency paths are not supported');
 let decoded:string;try{decoded=decodeURIComponent(uri as string);}catch{fail('Malformed dependency URI: '+uri);}
 if(/[\\\x00-\x1f\x7f:?#]/.test(decoded!)||decoded!.startsWith('/'))fail('Unsafe dependency URI: '+uri);
 const parts=main.split('/').slice(0,-1);for(const part of decoded!.split('/')){if(part==='..'){if(!parts.length)fail('Dependency escapes the selected package: '+uri);parts.pop();}else if(part&&part!=='.')parts.push(part);}
 return path(parts.join('/'));
}
async function read(entry:PackageEntry,signal?:AbortSignal){signal?.throwIfAborted();const data=await entry.read();signal?.throwIfAborted();if(data.byteLength!==entry.size)fail('File size changed or archive entry is corrupt: '+entry.path);return data;}
function mime(bytes:Uint8Array){if(bytes.length>=8&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10)return 'image/png';if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';return fail('Textures must be valid PNG or JPEG images');}
export async function packModel(source:ImportPackage,main:string,maximum:number,signal?:AbortSignal):Promise<File>{
 const selected=source.entries.get(main);if(!selected)fail('Selected model is missing');
 if(/\.glb$/i.test(main)){if(selected!.size>maximum)fail('Model exceeds the configured GLB size limit');const data=await read(selected!,signal);inspectGlbHeader(data,true,maximum,false);return new File([data],main.split('/').pop()!,{type:'model/gltf-binary'});}
 if(selected!.size>PACKAGE_LIMITS.jsonBytes)fail('glTF JSON exceeds 2 MB');
 let root;try{root=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await read(selected!,signal)));}catch(e){if(signal?.aborted)throw e;return fail('Invalid glTF JSON: '+(e as Error).message);}
 if(!root||root.asset?.version!=='2.0'||!Array.isArray(root.buffers)||!root.buffers.length||root.buffers.length>16||!Array.isArray(root.bufferViews))fail('Expected a glTF 2.0 model with external buffers');
 const chunks:Uint8Array[]=[],offsets:number[]=[],lengths:number[]=[];let length=0;
 const append=(data:Uint8Array)=>{const start=length;length+=Math.ceil(data.byteLength/4)*4;if(length>maximum)fail('Packaged GLB exceeds the configured size limit');chunks.push(data);return start;};
 const resolve=async(uri:unknown)=>{const name=dependency(main,uri),entry=source.entries.get(name);if(!entry)fail('Missing dependency: '+name);return new Uint8Array(await read(entry!,signal));};
 for(const buffer of root.buffers){if(!Number.isSafeInteger(buffer.byteLength)||buffer.byteLength<1)fail('Invalid glTF buffer length');const data=await resolve(buffer.uri);if(data.length<buffer.byteLength||data.length>buffer.byteLength+3)fail('Buffer length does not match glTF: '+buffer.uri);lengths.push(buffer.byteLength);offsets.push(append(data.subarray(0,buffer.byteLength)));}
 if(root.bufferViews.length>2048)fail('Too many glTF buffer views');
 for(const view of root.bufferViews){const b=view.buffer,offset=view.byteOffset??0;if(!Number.isInteger(b)||b<0||b>=offsets.length||!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(view.byteLength)||view.byteLength<1||offset+view.byteLength>lengths[b])fail('glTF buffer view exceeds its source buffer');view.byteOffset=offset+offsets[b];view.buffer=0;}
 if(root.images&&!Array.isArray(root.images)||root.images?.length>32)fail('Invalid or excessive glTF images');
 for(const image of root.images||[]){if(image.uri!==undefined){if(image.bufferView!==undefined)fail('Image cannot have both URI and bufferView');const data=await resolve(image.uri),type=mime(data);if(image.mimeType&&image.mimeType!==type)fail('Texture MIME type does not match file contents');image.mimeType=type;image.bufferView=root.bufferViews.length;root.bufferViews.push({buffer:0,byteOffset:append(data),byteLength:data.length});delete image.uri;}}
 root.buffers=[{byteLength:length}];
 const json=new TextEncoder().encode(JSON.stringify(root)),jsonSize=Math.ceil(json.length/4)*4,total=28+jsonSize+length;
 if(jsonSize>PACKAGE_LIMITS.jsonBytes||total>maximum)fail('Packaged GLB exceeds the configured size limit');
 const output=new ArrayBuffer(total),view=new DataView(output),bytes=new Uint8Array(output);view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,total,true);view.setUint32(12,jsonSize,true);view.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+jsonSize);bytes.set(json,20);view.setUint32(20+jsonSize,length,true);view.setUint32(24+jsonSize,0x004e4942,true);let position=28+jsonSize;for(const chunk of chunks){bytes.set(chunk,position);position+=Math.ceil(chunk.length/4)*4;}
 inspectGlbHeader(output,true,maximum,false);signal?.throwIfAborted();return new File([output],main.split('/').pop()!.replace(/\.gltf$/i,'.glb'),{type:'model/gltf-binary'});
}

const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function crc32(data:Uint8Array){let crc=0xffffffff;for(const value of data)crc=crcTable[(crc^value)&255]^(crc>>>8);return (crc^0xffffffff)>>>0;}
/** ZIP32 stored/deflate only. Central/local paths and bounds checked before bounded streaming inflate. */
export async function zipPackage(file:File,signal?:AbortSignal):Promise<ImportPackage>{
 if(file.size>PACKAGE_LIMITS.sourceBytes)fail('ZIP exceeds 64 MiB compressed size');
 const data=await file.arrayBuffer();signal?.throwIfAborted();const v=new DataView(data),bytes=new Uint8Array(data),size=data.byteLength;
 const u16=(p:number)=>v.getUint16(p,true),u32=(p:number)=>v.getUint32(p,true);
 let end=-1;for(let p=size-22;p>=Math.max(0,size-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===size){end=p;break;}
 if(end<0)fail('Corrupt ZIP: end directory is missing');
 const count=u16(end+10),central=u32(end+16),centralSize=u32(end+12);if(u16(end+4)||u16(end+6)||count!==u16(end+8)||count===65535||count>PACKAGE_LIMITS.files||central+centralSize!==end)fail('Unsupported ZIP: use a single-disk ZIP32 package with at most 256 entries');
 const entries:PackageEntry[]=[],ranges:Array<[number,number]>=[];let at=central,expanded=0;const decoder=new TextDecoder('utf-8',{fatal:true});
 for(let i=0;i<count;i++){
  if(at+46>end||u32(at)!==0x02014b50)fail('Corrupt ZIP central directory');
  const flags=u16(at+8),method=u16(at+10),crc=u32(at+16),compressed=u32(at+20),length=u32(at+24),nameSize=u16(at+28),extra=u16(at+30),comment=u16(at+32),local=u32(at+42),attributes=u32(at+38);
  if(flags&~0x080e||flags&1||![0,8].includes(method)||u16(at+34)||compressed===0xffffffff||length===0xffffffff||local===0xffffffff||(attributes>>>16&0xf000)===0xa000)fail('Encrypted, linked, ZIP64 or unsupported ZIP entries are not accepted');
  if(at+46+nameSize+extra+comment>end)fail('Corrupt ZIP entry bounds');
  let name:string;try{name=decoder.decode(bytes.subarray(at+46,at+46+nameSize));}catch{return fail('ZIP filenames must use UTF-8 or ASCII');}
  const directory=name.endsWith('/');path(directory?name.slice(0,-1):name);
  if(local+30>central||u32(local)!==0x04034b50||u16(local+6)!==flags||u16(local+8)!==method)fail('Corrupt ZIP local header');
  const localName=u16(local+26),localExtra=u16(local+28),start=local+30+localName+localExtra;
  if(localName!==nameSize||decoder.decode(bytes.subarray(local+30,local+30+localName))!==name||start+compressed>central)fail('ZIP local path or data bounds mismatch');
  if(!(flags&8)&&(u32(local+14)!==crc||u32(local+18)!==compressed||u32(local+22)!==length))fail('ZIP local sizes or checksum mismatch');
  if(ranges.some(([a,b])=>local<b&&start+compressed>a))fail('Overlapping ZIP entries');ranges.push([local,start+compressed]);
  if((expanded+=length)>PACKAGE_LIMITS.sourceBytes||length>PACKAGE_LIMITS.sourceBytes||length>Math.max(1048576,compressed*200))fail('ZIP expanded size or compression ratio exceeds safe limits');
  if(directory){if(length)fail('Corrupt ZIP directory');}else entries.push({path:name,size:length,read:async()=>{
   signal?.throwIfAborted();const input=bytes.slice(start,start+compressed);let result:Uint8Array;
   if(method===0){if(compressed!==length)fail('Stored ZIP size mismatch');result=input;}else{
    let stream:ReadableStream<Uint8Array>;try{stream=new Blob([input]).stream().pipeThrough(new DecompressionStream('deflate-raw'));}catch{return fail('This browser cannot inflate ZIP packages; use Select Folder instead');}
    const reader=stream.getReader(),chunks:Uint8Array[]=[];let used=0;try{while(true){signal?.throwIfAborted();const next=await reader.read();if(next.done)break;if((used+=next.value.length)>length)fail('ZIP entry expands beyond its declared safe size');chunks.push(next.value);}}catch(e){await reader.cancel().catch(()=>{});throw new Error('Corrupt or cancelled ZIP entry '+name+': '+(e as Error).message);}finally{reader.releaseLock();}
    if(used!==length)fail('Truncated ZIP entry: '+name);result=new Uint8Array(length);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}
   }
   if(crc32(result)!==crc)fail('ZIP checksum failed: '+name);return result.buffer as ArrayBuffer;
  }});
  at+=46+nameSize+extra+comment;
 }
 if(at!==end)fail('Corrupt ZIP directory length');const result=packageEntries(entries);
 // Verify every member, including unused files, before accepting an archive. Total retained bytes are bounded above.
 for(const entry of result.entries.values()){const contents=await read(entry,signal);entry.read=async()=>contents;}
 return result;
}
