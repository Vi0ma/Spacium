import {oriented,validate} from '../../geometry';
import {beforeMetrics} from '../../optimization';
import {footprint} from '../../shapes/footprints';
import type {Box,Project} from '../../types';
import {selectedProposal,type Preview} from '../optimizationPreviewState';
import {yaw} from '../rotation';
import {comparisonPlans,comparisonRows,resultColumn} from './comparisonModel';

export type InspectionSide='before'|'after';
const tolerance=1e-6;
const close=(a:number,b:number)=>Math.abs(a-b)<=tolerance;
const origin={x:0,y:0,z:0};

function reoriented(before:Box,after:Box) {
  if(before.furniture||after.furniture) {
    const angle=Math.abs(yaw(before)-yaw(after));
    return Math.min(angle,360-angle)>tolerance;
  }
  if(before.orientation===after.orientation)return false;
  if(!close(oriented(before.size,before.orientation).height,oriented(after.size,after.orientation).height))return true;
  const a=footprint({...before,position:origin}),b=footprint({...after,position:origin});
  return a.length!==b.length||!b.some((start,index)=>close(a[0].x,start.x)&&close(a[0].z,start.z)&&
    [1,-1].some(direction=>a.every((point,offset)=>{
      const other=b[(index+direction*offset+b.length)%b.length];
      return close(point.x,other.x)&&close(point.z,other.z);
    })));
}

export function poseChanges(before:Project,after:Project) {
  const initial=new Map(before.objects.map(box=>[box.id,box]));
  const counts={moved:0,reoriented:0,newlyPlaced:0,leftUnplaced:0,added:0};
  for(const current of after.objects) {
    const previous=initial.get(current.id);
    if(!previous){counts.added++;continue;}
    if(previous.unplaced){if(!current.unplaced)counts.newlyPlaced++;continue;}
    if(current.unplaced){counts.leftUnplaced++;continue;}
    const {x,y,z}=previous.position;
    if(!close(x,current.position.x)||!close(y,current.position.y)||!close(z,current.position.z))counts.moved++;
    if(reoriented(previous,current))counts.reoriented++;
  }
  return counts;
}

export function prepareBefore(source:Project) {
  const errors=[...new Set(validate(source.space,source.objects))];
  return {source,errors,metrics:beforeMetrics(source,errors)};
}

export function buildBeforeAfter(preview:Preview,before=prepareBefore(preview.source)) {
  if(before.source!==preview.source)throw new Error('Before snapshot does not belong to this preview');
  const {result,proposed}=selectedProposal(preview);
  const layout=comparisonPlans([
    {id:'before',title:'Before',project:before.source,invalid:before.errors.length>0},
    {id:'after',title:'After',project:proposed},
  ],true);
  const rows=comparisonRows([{
    metrics:before.metrics,spaceMetrics:result.spaceMetrics,validation:before.errors.length?'Invalid (local checks)':'Passed local checks',
    limit:'Not applicable',
  },resultColumn(result)],layout.hasFurniture,layout.custom,true);
  return {comparison:{...layout,rows},changes:poseChanges(before.source,proposed),errors:before.errors};
}

export function inspectionProject(preview:Preview,side:InspectionSide) {
  return side==='before'?preview.source:selectedProposal(preview).proposed;
}
