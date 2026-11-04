import {useMemo} from 'react';
import type {Box,Project,Space} from '../types';
import type {DragPreview} from '../store';
import {validate,overlap,supported} from '../geometry';
import {placementIssues} from './placement';
/** Cache only fixed-pair/definition checks. Support is dynamic because moving a base can invalidate another object. */
export function fixedPlacementChecks(space:Space,objects:Box[],movingId?:string){
 const fixed=objects.filter(b=>b.id!==movingId),placed=fixed.filter(b=>!b.unplaced),invalid=new Set<string>();
 const errors=validate(space,fixed,{skipSupport:true});
 for(const b of placed)if(validate(space,[b],{skipSupport:true,skipPairs:true}).length)invalid.add(b.id);
 for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++)if(overlap(placed[i],placed[j])){invalid.add(placed[i].id);invalid.add(placed[j].id);}
 const moving=objects.find(b=>b.id===movingId),definitionErrors=moving?validate(space,[moving],{skipSupport:true,skipBounds:true,skipPairs:true}):[];
 return {space,objects,placed,invalid,errors,definitionErrors};
}
export function movingPlacementChecks(cache:ReturnType<typeof fixedPlacementChecks>,moving?:Box){
 const invalidIds=new Set(cache.invalid),all=moving?[...cache.placed,moving]:cache.placed;
 const errors=[...cache.errors,...cache.definitionErrors];
 if(moving){
  const issues=placementIssues(cache.space,moving,cache.objects);errors.push(...issues.map(e=>moving.name+': '+e));if(issues.length||cache.definitionErrors.length)invalidIds.add(moving.id);
  for(const other of cache.placed)if(overlap(moving,other)){invalidIds.add(other.id);invalidIds.add(moving.id);}
 }
 for(const b of all)if(!supported(b,all)){invalidIds.add(b.id);if(!moving)errors.push(b.name+': requires full support by the floor or one stackable, non-fragile object; fragile objects must stay on the floor');}
 if(all.reduce((n,b)=>n+b.weightGrams,0)>cache.space.maxWeightGrams)for(const b of all)invalidIds.add(b.id);
 return {errors:[...new Set(errors)],invalidIds};
}
export function usePlacementModel(source:Project|null,drag:DragPreview|null){
 const cache=useMemo(()=>source?fixedPlacementChecks(source.space,source.objects,drag?.object.id):null,[source,drag?.object.id]);
 const project=useMemo(()=>source&&drag?{...source,objects:source.objects.map(b=>b.id===drag.object.id?{...b,position:drag.position,rotationYDegrees:drag.rotationYDegrees}:b)}:source,[source,drag]);
 const result=useMemo(()=>cache?movingPlacementChecks(cache,drag?{...drag.object,position:drag.position,rotationYDegrees:drag.rotationYDegrees}:undefined):{errors:[],invalidIds:new Set<string>()},[cache,drag]);
 const visible=useMemo(()=>project?.objects.filter(b=>!b.unplaced)||[],[project]);
 return {project,visible,...result};
}
