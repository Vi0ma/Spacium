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
});
