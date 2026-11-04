import { describe,it,expect } from 'vitest';
import { validate,oriented,fromWorld,toWorld } from './geometry';
import type { Box } from './types';
const space={size:{width:1000,height:1000,depth:1000},maxWeightGrams:1000};
const box:Box={id:'a',name:'Box',sku:'A',size:{width:200,height:300,depth:400},weightGrams:500,allowedOrientations:['XYZ'],stackable:true,fragile:false,orientation:'XYZ',position:{x:0,y:0,z:0}};
describe('integer geometry',()=>{
  it('allows face contact without overlap',()=>expect(validate(space,[box,{...box,id:'b',position:{x:200,y:0,z:0}}])).toEqual([]));
  it('rejects overlaps',()=>expect(validate(space,[box,{...box,id:'b',position:{x:199,y:0,z:0}}])).toContain('Box overlaps Box'));
  it('rejects out of bounds',()=>expect(validate(space,[{...box,position:{x:801,y:0,z:0}}])).toContain('Box: outside the space'));
  it('rejects excess weight',()=>expect(validate({...space,maxWeightGrams:499},[box])).toContain('Total weight exceeds capacity'));
  it('rejects disallowed orientation',()=>expect(validate(space,[{...box,orientation:'ZYX'}])).toContain('Box: orientation is not allowed'));
  it('permutes non-cubic dimensions consistently',()=>expect(oriented(box.size,'ZXY')).toEqual({width:400,height:200,depth:300}));
  it('round trips millimeter positions',()=>expect(fromWorld(toWorld(12345))).toBe(12345));
});
