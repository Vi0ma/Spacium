import {it,expect} from 'vitest';
import {Document,WebIO} from '@gltf-transform/core';
import {SphereGeometry} from 'three';
import {processModel} from './processModel';
import {inspectGlbHeader} from './glb';

// Synthetic geometry is a processor test fixture, never a furniture catalog substitute.
it('actually simplifies a dense textured-coordinate sphere while preserving source bytes and validated bounds',async()=>{
 const geometry=new SphereGeometry(1,256,128),doc=new Document(),buffer=doc.createBuffer();
 const attribute=(name:string,type:'VEC2'|'VEC3')=>doc.createAccessor().setType(type).setArray(new Float32Array(geometry.getAttribute(name).array)).setBuffer(buffer);
 const primitive=doc.createPrimitive().setAttribute('POSITION',attribute('position','VEC3')).setAttribute('NORMAL',attribute('normal','VEC3')).setAttribute('TEXCOORD_0',attribute('uv','VEC2')).setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(geometry.index!.array)).setBuffer(buffer));
 const scene=doc.createScene().addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(primitive)));doc.getRoot().setDefaultScene(scene);
 const source=await new WebIO().writeBinary(doc),original=source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength) as ArrayBuffer,snapshot=new Uint8Array(original).slice(),output=await processModel(original,()=>{});
 expect(new Uint8Array(await crypto.subtle.digest('SHA-256',output.original))).toEqual(new Uint8Array(await crypto.subtle.digest('SHA-256',snapshot)));
 expect(output.report.variants.performance.triangles).toBeLessThan(output.report.triangles);
 expect(output.report.variants.performance.triangles).toBeLessThanOrEqual(50000);
 expect(()=>inspectGlbHeader(output.variants.performance)).not.toThrow();
 geometry.dispose();
},15000);
