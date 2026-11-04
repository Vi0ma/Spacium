import {furnitureErrors} from './furniture/model';
import {spaceErrorsCached,spacePlacementErrors} from './spaces/model';
import type { Box, Size, Space, Orientation } from './types';
import {definitionFor,isBox,shapeBounds,shapeErrors} from './shapes/geometry';
import {footprintOverlap,insideEnvelope} from './shapes/footprints';
/** Only this conversion crosses from millimeters to Three.js meters. */
export const toWorld=(mm:number)=>mm/1000;
export const fromWorld=(meters:number)=>Math.round(meters*1000);
export function oriented(s:Size,o:Orientation):Size {
  const axes={X:s.width,Y:s.height,Z:s.depth};
  return {width:axes[o[0] as 'X'|'Y'|'Z'],height:axes[o[1] as 'X'|'Y'|'Z'],depth:axes[o[2] as 'X'|'Y'|'Z']};
}
export function overlap(a:Box,b:Box):boolean {
  const x=oriented(a.size,a.orientation),y=oriented(b.size,b.orientation),p=a.position,q=b.position;
  if(a.rotationYDegrees!==undefined||b.rotationYDegrees!==undefined)return p.y<q.y+y.height&&q.y<p.y+x.height&&footprintOverlap(a,b);
  const broad=p.x<q.x+y.width && q.x<p.x+x.width && p.y<q.y+y.height && q.y<p.y+x.height && p.z<q.z+y.depth && q.z<p.z+x.depth;
  if(!broad)return false;
  if(shapeErrors(definitionFor(a)).length||shapeErrors(definitionFor(b)).length)return true;
  return isBox(a)&&isBox(b)||footprintOverlap(a,b);
}
export function validate(space:Space,boxes:Box[],options:{skipSupport?:boolean;skipBounds?:boolean;skipPairs?:boolean}={}):string[] {
  const errors:string[]=[...spaceErrorsCached(space)];
  if(Object.values(space.size).some(n=>!Number.isInteger(n)||n<1||n>1000000)) errors.push('Space dimensions must be whole millimeters between 1 and 1,000,000.');
  if(!Number.isSafeInteger(space.maxWeightGrams)||space.maxWeightGrams<1||space.maxWeightGrams>1e12) errors.push('Capacity must be positive whole grams (maximum 1 trillion).');
  if(boxes.length>500) errors.push('A project supports up to 500 objects.');
  if(new Set(boxes.map(b=>b.id)).size!==boxes.length) errors.push('Object IDs must be unique.');
  for(const b of boxes) {
    const s=oriented(b.size,b.orientation), p=b.position;
    if(b.rotationYDegrees!==undefined&&(!b.furniture||!Number.isFinite(b.rotationYDegrees)))errors.push(b.name+': invalid furniture rotation');
    const source=definitionFor(b),sourceErrors=shapeErrors(source);
    if(b.furniture&&!b.geometry)errors.push(b.name+': furniture requires an explicit collision proxy');
    errors.push(...furnitureErrors(b.furniture,b.size).map(e=>b.name+': '+e));
    if(b.furniture&&(b.stackable||b.allowedOrientations.some(o=>o!=='XYZ'&&o!=='ZYX')||!['XYZ','ZYX'].includes(b.orientation)))errors.push(b.name+': furniture is upright, floor-only and non-stackable');
    errors.push(...sourceErrors.map(e=>`${b.name}: ${e}`));
    if(!sourceErrors.length&&JSON.stringify(shapeBounds(source))!==JSON.stringify({width:b.size.width,height:b.size.height,depth:b.size.depth}))errors.push(`${b.name}: dimensions must match derived geometry bounds`);
    if(!isBox(b)&&(b.stackable||b.allowedOrientations.some(o=>o!=='XYZ'&&o!=='ZYX')||!['XYZ','ZYX'].includes(b.orientation)))errors.push(`${b.name}: custom shapes are upright, non-stackable and floor-only`);
    if(Object.values(b.size).some(n=>!Number.isInteger(n)||n<1||n>(b.furniture?2147483647:1000000))) errors.push(`${b.name}: invalid dimensions`);
    if(!Number.isInteger(b.weightGrams)||b.weightGrams<1||b.weightGrams>1e9) errors.push(`${b.name}: invalid weight`);
    if(!b.name.trim()||!b.sku.trim()) errors.push('Each object needs a name and reference');
    if((b.instanceReference?.length||0)>80||(b.description?.length||0)>2000)errors.push(`${b.name}: reference must be at most 80 characters and description at most 2000 characters`);
    if(b.unplaced) {if(b.locked) errors.push(`${b.name}: unplaced objects cannot be locked`);continue;}
    if(!options.skipBounds&&!spaceErrorsCached(space).length&&!sourceErrors.length)errors.push(...spacePlacementErrors(space,b).map(e=>b.name+': '+e));
    if(!b.allowedOrientations.includes(b.orientation)) errors.push(`${b.name}: orientation is not allowed`);
    if(!options.skipBounds&&(Object.values(p).some(n=>!Number.isInteger(n)||n<0)||(!sourceErrors.length&&!insideEnvelope(b,space.size.width,space.size.depth))||p.y+s.height>space.size.height)) errors.push(`${b.name}: outside the space`);
  }
  const placed=boxes.filter(b=>!b.unplaced);
  if(!options.skipPairs)placed.forEach((a,i)=>placed.slice(i+1).forEach(b=>{if(overlap(a,b)) errors.push(`${a.name} overlaps ${b.name}`);}));
  if(!options.skipSupport)for(const b of placed) if(!supported(b,placed)) errors.push(`${b.name}: requires full support by the floor or one stackable, non-fragile object; fragile objects must stay on the floor`);
  if(placed.reduce((sum,b)=>sum+b.weightGrams,0)>space.maxWeightGrams) errors.push('Total weight exceeds capacity');
  return errors;
}
export function supported(box:Box,placed:Box[]):boolean {
  if(box.position.y===0)return true;
  if(box.furniture||!isBox(box))return false;
  if(box.position.y<0||box.fragile)return false;
  return !!supportingObject(box,placed);
}
/** Same exact top-face/full-footprint rule as Geometry.supported on the server. */
export function supportingObject(box:Box,placed:Box[]):Box|undefined {
  if(box.furniture||box.unplaced||box.position.y<=0||box.fragile)return undefined;
  const size=oriented(box.size,box.orientation),p=box.position;
  return placed.find(b=>{
    if(b.furniture||b.id===box.id||b.unplaced||!b.stackable||b.fragile||!isBox(b)||!isBox(box))return false;
    const s=oriented(b.size,b.orientation),q=b.position;
    // Positive heights ensure support edges ascend strictly: no hierarchy cycles.
    if(s.height<=0||size.height<=0)return false;
    return q.y+s.height===p.y&&p.x>=q.x&&p.z>=q.z&&p.x+size.width<=q.x+s.width&&p.z+size.depth<=q.z+s.depth;
  });
}
