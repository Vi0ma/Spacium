import {floorVolume} from './spaces/model';
import type { Box, Project, OptimizationResult, OptimizationMetrics, OptimizationBatch } from './types';
import { validate } from './geometry';
import {definitionFor,shapeVolume} from './shapes/geometry';

function sameSize(a:Box['size'],b:Box['size']) {
  return a.width===b.width && a.height===b.height && a.depth===b.depth;
}

function mergePose(box:Box,proposed:Box):Box {
  if ((proposed.rotationYDegrees??null)!==(box.rotationYDegrees??null)
      || (box.rotationYDegrees!=null && proposed.orientation!==box.orientation)) {
    throw new Error('Optimization changed manual rotation.');
  }
  if (box.furniture?.assetId!==proposed.furniture?.assetId
      || (box.furniture && proposed.furniture && !sameSize(box.furniture.dimensions,proposed.furniture.dimensions))) {
    throw new Error('Optimization changed the furniture model reference or calibration.');
  }
  if (proposed.name!==box.name || proposed.sku!==box.sku || (proposed.instanceReference||'')!==(box.instanceReference||'')
      || (proposed.description||'')!==(box.description||'')) {
    throw new Error('Optimization changed object identity. Reload the current server before retrying.');
  }
  const {x,y,z}=proposed.position;
  if (!!proposed.locked!==!!box.locked || (box.locked &&
      (proposed.unplaced || proposed.orientation!==box.orientation || x!==box.position.x || y!==box.position.y || z!==box.position.z))) {
    throw new Error('Optimization changed a locked placement.');
  }
  if (!proposed.unplaced && !box.allowedOrientations.includes(proposed.orientation)) {
    throw new Error('Optimization returned a disallowed orientation.');
  }
  return {...proposed,...box,position:proposed.position,orientation:proposed.orientation,unplaced:proposed.unplaced};
}

/** Merge submitted definitions by UUID and append server-expanded batch instances in stable order. */
export function previewProject(original:Project,result:OptimizationResult,batches:OptimizationBatch[]=[]):Project {
  if(!result.validation?.valid)throw new Error('The server rejected this solution.');
  if (!Array.isArray(result.placements) || !Array.isArray(result.unplaced)
      || result.placements.some(box=>box.unplaced) || result.unplaced.some(({object})=>!object.unplaced || object.locked)) {
    throw new Error('Optimization returned an invalid placed/unplaced inventory.');
  }
  const known=[...original.objects,...batches.map(batch=>batch.object)];
  const expected=original.objects.length+batches.reduce((count,batch)=>count+batch.quantity,0);
  const all=[...result.placements,...result.unplaced.map(u=>u.object)];
  const byId=new Map(all.map(b=>[b.id,b]));
  if(all.length!==expected||byId.size!==all.length||known.some(b=>!byId.has(b.id)))throw new Error('Optimization response does not account for the complete inventory.');
  const objects=known.map(box=>{const proposed=byId.get(box.id)!;byId.delete(box.id);return mergePose(box,proposed);});
  return {...original,objects:[...objects,...[...byId.values()].sort((a,b)=>a.id.localeCompare(b.id))]};
}
export function beforeMetrics(project:Project,errors=validate(project.space,project.objects)):OptimizationMetrics|null {
  if(errors.length)return null;
  const placed=project.objects.filter(b=>!b.unplaced);
  const available=floorVolume(project.space),used=placed.reduce((sum,b)=>sum+shapeVolume(definitionFor(b)),0);
  const weight=placed.reduce((sum,b)=>sum+b.weightGrams,0);
  return {placedCount:placed.length,unplacedCount:project.objects.length-placed.length,usedVolumeMm3:Number(used),availableVolumeMm3:Number(available),remainingVolumeMm3:Number(available-used),utilizationPercent:Number(used)*100/Number(available),loadedWeightGrams:weight,remainingWeightGrams:project.space.maxWeightGrams-weight};
}
