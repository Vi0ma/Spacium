import {floorVolume} from './spaces/model';
import type { Project, OptimizationResult, OptimizationMetrics } from './types';
import { validate } from './geometry';
import {definitionFor,shapeVolume} from './shapes/geometry';

/** Merge by stable IDs, preserving inventory order and retaining every unplaced definition. */
export function previewProject(original:Project,result:OptimizationResult):Project {
  if(!result.validation.valid)throw new Error('The server rejected this solution.');
  const all=[...result.placements,...result.unplaced.map(u=>u.object)];
  const byId=new Map(all.map(b=>[b.id,b]));
  if(all.length!==original.objects.length||byId.size!==all.length||original.objects.some(b=>!byId.has(b.id)))throw new Error('Optimization response does not account for the complete inventory.');
  for(const box of original.objects){
    const proposed=byId.get(box.id)!;
    if(proposed.rotationYDegrees!==box.rotationYDegrees)throw new Error('Optimization changed manual rotation.');
    if(JSON.stringify(proposed.furniture)!==JSON.stringify(box.furniture))throw new Error('Optimization changed the furniture model reference or calibration.');
    if(proposed.name!==box.name||proposed.sku!==box.sku||(proposed.instanceReference||'')!==(box.instanceReference||'')||(proposed.description||'')!==(box.description||''))throw new Error('Optimization changed object identity. Reload the current server before retrying.');
  }
  return {...original,objects:original.objects.map(b=>byId.get(b.id)!)};
}
export function beforeMetrics(project:Project):OptimizationMetrics|null {
  if(validate(project.space,project.objects).length)return null;
  const placed=project.objects.filter(b=>!b.unplaced);
  const available=floorVolume(project.space),used=placed.reduce((sum,b)=>sum+shapeVolume(definitionFor(b)),0);
  const weight=placed.reduce((sum,b)=>sum+b.weightGrams,0);
  return {placedCount:placed.length,unplacedCount:project.objects.length-placed.length,usedVolumeMm3:Number(used),availableVolumeMm3:Number(available),remainingVolumeMm3:Number(available-used),utilizationPercent:Number(used)*100/Number(available),loadedWeightGrams:weight,remainingWeightGrams:project.space.maxWeightGrams-weight};
}
