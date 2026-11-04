import {it,expect} from 'vitest';
import type {Box,Space} from '../types';
import {validate} from '../geometry';
import {fixedPlacementChecks,movingPlacementChecks} from './placementModel';
const space:Space={size:{width:1000,height:1000,depth:1000},maxWeightGrams:10000};
const b:Box={id:'a',name:'A',sku:'A',size:{width:200,height:100,depth:200},weightGrams:100,allowedOrientations:['XYZ'],orientation:'XYZ',position:{x:0,y:0,z:0},stackable:true,fragile:false};
it('matches full validation when movement creates/resolves collisions or leaves bounds',()=>{const objects=[b,{...b,id:'other',position:{x:400,y:0,z:0}}],cache=fixedPlacementChecks(space,objects,'a');for(const x of [-10,0,200,210,400,600,900]){const moving={...b,position:{x,y:0,z:0}},all=objects.map(o=>o.id==='a'?moving:o);expect(movingPlacementChecks(cache,moving).errors.length===0).toBe(validate(space,all).length===0);}});
it('does not hide existing fixed collisions or definition errors during a drag',()=>{const fixed=[{...b,id:'b'}, {...b,id:'c'}],moving={...b,id:'a',position:{x:500,y:0,z:500}},cache=fixedPlacementChecks(space,[...fixed,moving],'a');expect(movingPlacementChecks(cache,moving).errors.length).toBeGreaterThan(0);const bad={...moving,weightGrams:0};expect(movingPlacementChecks(fixedPlacementChecks(space,[bad],'a'),bad).errors.length).toBeGreaterThan(0);});
it('rechecks the support removed or restored by moving a base',()=>{const upper={...b,id:'top',position:{x:0,y:100,z:0}},objects=[b,upper],cache=fixedPlacementChecks(space,objects,'a');expect(movingPlacementChecks(cache,b).errors).toEqual([]);expect(movingPlacementChecks(cache,{...b,position:{x:100,y:0,z:0}}).invalidIds.has('top')).toBe(true);});
