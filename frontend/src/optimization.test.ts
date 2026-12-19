import { describe,it,expect } from 'vitest';
import { supported,validate } from './geometry';
import { beforeMetrics,previewProject } from './optimization';
import type { Box,Project,OptimizationResult } from './types';
const b:Box={id:'a',name:'A',sku:'A',size:{width:100,height:100,depth:100},weightGrams:100,allowedOrientations:['XYZ'],orientation:'XYZ',position:{x:0,y:0,z:0},stackable:true,fragile:false};
const p:Project={id:'p',name:'P',scenario:'PALLET',space:{size:{width:100,height:200,depth:100},maxWeightGrams:1000},objects:[b],version:0,createdAt:'',updatedAt:''};
describe('optimization boundary',()=>{
  it('accepts full support but rejects floating, non-stackable and fragile supports',()=>{
    const top={...b,id:'top',position:{x:0,y:100,z:0}};
    expect(supported(top,[b,top])).toBe(true);
    expect(supported(top,[top])).toBe(false);
    expect(supported(top,[{...b,stackable:false},top])).toBe(false);
    expect(supported(top,[{...b,fragile:true},top])).toBe(false);
  });
  it('retains unplaced inventory without counting its geometry or weight',()=>{
    const objects=[b,{...b,id:'u',unplaced:true}];
    expect(validate(p.space,objects)).toEqual([]);
    expect(beforeMetrics({...p,objects})).toMatchObject({placedCount:1,unplacedCount:1,loadedWeightGrams:100,utilizationPercent:50});
  });
  it('does not invent before metrics for an invalid arrangement',()=>expect(beforeMetrics({...p,objects:[b,{...b,id:'collision'}]})).toBeNull());
  it('preserves inventory order and rejects missing result IDs',()=>{
    const original={...p,objects:[b,{...b,id:'unplaced'}]};
    const result={placements:[{...b,position:{x:0,y:0,z:0}}],unplaced:[{object:{...b,id:'unplaced',unplaced:true},reason:'NO_VALID_CANDIDATE',explanation:'No candidate'}],validation:{valid:true,errors:[],constraints:[],limitations:[]}} as unknown as OptimizationResult;
    expect(previewProject(original,result).objects.map(x=>x.id)).toEqual(['a','unplaced']);
    expect(previewProject(original,result).version).toBe(original.version);
    expect(original.objects[1].unplaced).toBeUndefined();
    expect(()=>previewProject(p,result)).toThrow('complete inventory');
  });
  it('keeps the locked pose, mixed shapes, imported furniture calibration and manual rotation',()=>{
    const locked={...b,locked:true};
    const cylinder:Box={...b,id:'c',stackable:false,geometry:{type:'CYLINDER',radius:50,height:100,segments:16}};
    const chair:Box={...b,id:'f',name:'Imported',instanceReference:'SEAT-1',description:'Keep the tag',rotationYDegrees:37.5,
      furniture:{assetId:'chair',dimensions:{width:80,height:80,depth:80}},stackable:false};
    const original={...p,objects:[locked,cylinder,chair]};
    const result={placements:[{...chair,position:{x:80,y:0,z:120}},locked],unplaced:[{object:{...cylinder,unplaced:true},
      reason:'NO_VALID_CANDIDATE',explanation:'No candidate'}],validation:{valid:true}} as OptimizationResult;
    expect(previewProject(original,result).objects).toEqual([locked,{...cylinder,unplaced:true},result.placements[0]]);
    expect(original.objects[2].position).toEqual(b.position);
    expect(()=>previewProject(original,{...result,placements:[result.placements[0],{...locked,position:{x:1,y:0,z:0}}]})).toThrow('locked placement');
    expect(()=>previewProject(original,{...result,placements:[{...chair,rotationYDegrees:90},locked]})).toThrow('manual rotation');
  });
});
