import {insideEnvelope} from '../shapes/footprints';
import {furnitureErrors} from '../furniture/model';
import {spacePlacementErrors} from '../spaces/model';
import type {Box,Space} from '../types';
import {oriented,overlap,supported} from '../geometry';
import {definitionFor,shapeErrors} from '../shapes/geometry';
/** Check the changed object's collisions and the support it may remove, rather than revalidating all fixed pairs. */
export function placementIssues(space:Space,box:Box,objects:Box[]):string[]{
  const errors=[...shapeErrors(definitionFor(box)),...furnitureErrors(box.furniture,box.size)];
  if(box.furniture&&!box.geometry)errors.push('Furniture requires an explicit collision proxy');
  if(errors.length)return errors;
  const p=box.position,s=oriented(box.size,box.orientation),placed=objects.filter(b=>b.id!==box.id&&!b.unplaced),all=[...placed,box];
  if(!box.allowedOrientations.includes(box.orientation))errors.push('Orientation is not allowed');
  if(Object.values(p).some(n=>!Number.isInteger(n)||n<0)||!insideEnvelope(box,space.size.width,space.size.depth)||p.y+s.height>space.size.height)errors.push('Outside the space boundaries');
  errors.push(...spacePlacementErrors(space,box));
  for(const other of placed)if(overlap(box,other))errors.push(`Collision: overlaps ${other.name}`);
  for(const other of all)if(!supported(other,all))errors.push(`${other.name}: unsupported vertical position or stacking; custom/fragile objects must stay on the floor`);
  if(all.reduce((sum,b)=>sum+b.weightGrams,0)>space.maxWeightGrams)errors.push('Loaded weight exceeds capacity');
  return errors;
}
