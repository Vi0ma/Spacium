import {describe,it,expect} from 'vitest';
import {overlap,validate} from '../geometry';
import {footprint} from './footprints';
import {shapeBounds,type GeometryDefinition} from './geometry';
import type {Box} from '../types';
const l:GeometryDefinition={type:'EXTRUDED_POLYGON',height:100,closed:true,vertices:[{x:0,z:0},{x:600,z:0},{x:600,z:200},{x:200,z:200},{x:200,z:600},{x:0,z:600}]};
const object=(id:string,g:GeometryDefinition,x=0,y=0,z=0):Box=>({id,name:id,sku:id,geometry:g,size:shapeBounds(g),weightGrams:100,stackable:g.type==='BOX',fragile:false,orientation:'XYZ',allowedOrientations:['XYZ','ZYX'],position:{x,y,z}});
const box=(x:number,y:number,z:number)=>object('box',{type:'BOX',width:150,height:100,depth:150},x,y,z);
describe('actual upright footprint policy',()=>{
  it('accepts the L recess and rejects one millimeter of arm penetration',()=>{const a=object('L',l);expect(overlap(a,box(200,0,200))).toBe(false);expect(overlap(a,box(199,0,200))).toBe(true);expect(validate({size:{width:600,height:100,depth:600},maxWeightGrams:1000},[a,box(200,0,200)])).toEqual([]);});
  it('preserves face contact and vertical separation',()=>{const a=object('L',l);expect(overlap(a,box(0,100,0))).toBe(false);expect(overlap(a,box(0,99,0))).toBe(true);expect(overlap(a,box(600,0,0))).toBe(false);});
  it('uses true prism occupied area',()=>{const a=object('triangle',{type:'PRISM',vertices:[{x:0,z:0},{x:600,z:0},{x:0,z:600}],height:100,closed:true});expect(overlap(a,box(400,0,400))).toBe(false);expect(overlap(a,box(100,0,100))).toBe(true);});
  it('uses matching conservative cylinders independently of display segments',()=>{const a=object('circle',{type:'CYLINDER',radius:100,height:100,segments:8}),b=object('other',{type:'CYLINDER',radius:100,height:100,segments:128},150,0,150);expect(overlap(a,b)).toBe(false);b.position={x:140,y:0,z:140};expect(overlap(a,b)).toBe(true);expect(footprint(a)).toEqual(footprint({...a,geometry:{type:'CYLINDER',radius:100,height:100,segments:128}}));});
  it('allows space outside a circular footprint within its envelope',()=>{const c=object('circle',{type:'CYLINDER',radius:100,height:100,segments:16});expect(overlap(c,object('tiny',{type:'BOX',width:20,height:100,depth:20}))).toBe(false);expect(overlap(c,box(90,0,90))).toBe(true);});
  it('matches proper positive Y yaw, preserving empty recess',()=>{const a={...object('L',l),orientation:'ZYX' as const};expect(overlap(a,box(200,0,0))).toBe(false);expect(overlap(a,box(200,0,500))).toBe(true);});
  it('handles reverse winding and large translations without cancellation',()=>{const a=object('L',{...l,vertices:[...l.vertices].reverse()},999000,0,999000);expect(overlap(a,box(999200,0,999200))).toBe(false);expect(overlap(a,box(999199,0,999200))).toBe(true);});
  it('fails closed for invalid source geometry during live editing',()=>{const a=object('invalid',{type:'CYLINDER',radius:0,height:100,segments:8});a.size={width:200,height:100,depth:200};expect(overlap(a,box(0,0,0))).toBe(true);expect(validate({size:{width:600,height:100,depth:600},maxWeightGrams:1000},[a,box(0,0,0)]).length).toBeGreaterThan(0);});
});
