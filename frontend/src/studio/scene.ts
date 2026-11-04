import { oriented, supportingObject, validate } from '../geometry';
import type { Box, Space } from '../types';
import {definitionFor,shapeNames,shapeVolume} from '../shapes/geometry';

/** Only implemented geometry types are registered. No placeholder shape support. */
export const geometryTypes = Object.fromEntries(Object.entries(shapeNames).map(([type,label])=>[type,{label,volume:(box:Box)=>shapeVolume(definitionFor(box))}]));
export const geometryType = (box:Box) => box.furniture?{label:'Furniture / '+(definitionFor(box).type==='BOX'?'rectangular proxy':definitionFor(box).type==='CYLINDER'?'circular proxy':'polygon proxy'),volume:(b:Box)=>shapeVolume(definitionFor(b))}:geometryTypes[definitionFor(box).type];
export type PlacementFilter='all'|'placed'|'unplaced'|'stacked'|'unsupported'|'locked'|'fragile';
export function placementStatus(box:Box, boxes:Box[]) {
  if(box.unplaced)return 'Unplaced';
  if(box.position.y===0)return 'On floor';
  return supportingObject(box,boxes)?'Stacked':'Unsupported';
}
export function filterObjects(boxes:Box[],search:string,filter:PlacementFilter) {
  const term=search.trim().toLocaleLowerCase();
  return boxes.filter(b=>(b.name.toLocaleLowerCase().includes(term)||b.sku.toLocaleLowerCase().includes(term)||(b.instanceReference||'').toLocaleLowerCase().includes(term))&&(
    filter==='all'||filter==='placed'&&!b.unplaced||filter==='unplaced'&&b.unplaced||
    filter==='stacked'&&placementStatus(b,boxes)==='Stacked'||filter==='unsupported'&&placementStatus(b,boxes)==='Unsupported'||
    filter==='locked'&&b.locked||filter==='fragile'&&b.fragile));
}
export function supportHierarchy(boxes:Box[]) {
  const parents=new Map<string,string>(),children=new Map<string,Box[]>();
  for(const box of boxes){const parent=supportingObject(box,boxes);if(parent){parents.set(box.id,parent.id);children.set(parent.id,[...(children.get(parent.id)||[]),box]);}}
  return {parents,children,roots:boxes.filter(b=>!parents.has(b.id))};
}
/** Substitute stable IDs before validation so duplicate names never misattribute errors. */
export function objectErrors(box:Box,space:Space,boxes:Box[]) {
  const errors=validate(space,boxes.map(b=>({...b,name:b.id})));
  return errors.filter(e=>e.includes(box.id)).map(e=>boxes.reduce((s,b)=>s.replaceAll(b.id,b.name),e));
}
export function objectCenter(box:Box):[number,number,number] {
  const s=oriented(box.size,box.orientation);
  return [(box.position.x+s.width/2)/1000,(box.position.y+s.height/2)/1000,(box.position.z+s.depth/2)/1000];
}
