import {describe,it,expect,beforeEach} from 'vitest';
import {furnitureErrors,furnitureInstance,modelTransform,type FurnitureAsset} from './model';
import {validate,supported} from '../geometry';
import {inspectGlbHeader} from './glb';
import {useEditor} from '../store';
import {previewProject} from '../optimization';
const id='11111111-1111-4111-8111-111111111111';
const asset={id,template:{name:'Real bed',category:'Beds',description:'Original model',dimensions:{width:1500,height:1000,depth:2000},proxy:{type:'BOX',width:1500,height:1000,depth:2000},weightGrams:50000}} as FurnitureAsset;
const space={size:{width:6000,height:2800,depth:6000},maxWeightGrams:1000000};
function glb(extra:object={}){const text=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0'},scenes:[{nodes:[]}],nodes:[],meshes:[],...extra}));const size=Math.ceil(text.length/4)*4,b=new ArrayBuffer(28+size+4),v=new DataView(b);[0x46546c67,2,b.byteLength,size,0x4e4f534a].forEach((n,i)=>v.setUint32(i*4,n,true));new Uint8Array(b,20,size).fill(32);new Uint8Array(b,20,text.length).set(text);v.setUint32(20+size,4,true);v.setUint32(24+size,0x004e4942,true);return b;}
describe('real furniture integration',()=>{
 beforeEach(()=>useEditor.getState().clear());
 it('creates independent source references, proxy geometry and names',()=>{const a=furnitureInstance(asset),b=furnitureInstance(asset);expect(a.id).not.toBe(b.id);a.furniture!.dimensions.width=100;expect(b.furniture!.dimensions.width).toBe(1500);expect(a.geometry).not.toBe(b.geometry);});
 it('normalizes horizontal center and exact floor while retaining calibrated dimensions',()=>{const t=modelTransform([-2,-1,3],[2,1,7],{width:2000,height:1000,depth:2000});expect(t.scale).toEqual([.5,.5,.5]);expect(t.offset).toEqual([0,1,-5]);});
 it('enforces floor-only proxies and rejects them as supports',()=>{const b=furnitureInstance(asset);expect(validate(space,[{...b,position:{x:0,y:100,z:0}}]).length).toBeGreaterThan(0);const top={...furnitureInstance(asset),furniture:undefined,position:{x:0,y:1000,z:0}};expect(supported(top,[b,top])).toBe(false);});
 it('rejects visual calibration exceeding the proxy envelope',()=>{expect(furnitureErrors({assetId:id,dimensions:{width:2000,height:1000,depth:2000}},{width:1500,height:1000,depth:2000}).join()).toContain('envelope');});
 it('preserves furniture through duplicate, undo/redo and independent tracking identity',()=>{const box=furnitureInstance(asset);useEditor.getState().load({id:'p',name:'Room',scenario:'CUSTOM',space,objects:[box],version:4,createdAt:'',updatedAt:''});useEditor.getState().select(box.id);useEditor.getState().duplicate();const copy=useEditor.getState().project!.objects[1];expect(copy.furniture).toEqual(box.furniture);expect(copy.id).not.toBe(box.id);expect(copy.instanceReference).toBe('');useEditor.getState().undo();expect(useEditor.getState().project!.objects).toHaveLength(1);useEditor.getState().redo();expect(useEditor.getState().project!.objects[1].id).toBe(copy.id);});
 it('accepts a self-contained header and rejects corruption, external resources and compression',()=>{expect(inspectGlbHeader(glb()).asset.version).toBe('2.0');expect(()=>inspectGlbHeader(new ArrayBuffer(50))).toThrow();expect(()=>inspectGlbHeader(glb({extras:{uri:'http://127.0.0.1'}}))).toThrow(/External/);expect(()=>inspectGlbHeader(glb({extensionsRequired:['KHR_draco_mesh_compression']}))).toThrow(/Unsupported/);});
 it('rejects source identity loss in optimizer responses',()=>{const box=furnitureInstance(asset),project={id:'p',name:'Room',scenario:'TRUCK',space,objects:[box],version:0,createdAt:'',updatedAt:''};expect(()=>previewProject(project,{validation:{valid:true},placements:[{...box,furniture:undefined}],unplaced:[]} as never)).toThrow(/reference/);});
});
