import {footprint} from '../../shapes/footprints';
import type {Vertex} from '../../shapes/geometry';
import {obstacleBox} from '../../spaces/model';
import type {OptimizationMetrics,OptimizationResult,Project,Space} from '../../types';
import type {ReconstructedProposal} from '../optimizationPreviewState';

interface Outline { id:string; label:string; points:string }
export interface ComparedFootprint extends Outline { color:string; locked:boolean }
export interface ComparisonCard {
  id:string;
  title:string;
  layers:ReadonlyMap<number,readonly ComparedFootprint[]>;
  invalid?:boolean;
}
export interface ComparisonPlanFrame {
  viewBox:string;
  floor:string;
  obstacles:Outline[];
  zones:Outline[];
}
export interface ComparisonRow { label:string; values:string[] }
export interface ComparisonSnapshot {id:string;title:string;project:Project;invalid?:boolean}
export interface ComparisonColumn {
  metrics?:OptimizationMetrics|null;
  spaceMetrics?:OptimizationResult['spaceMetrics'];
  validation:string;
  limit:string;
}
export interface Comparison {
  frame:ComparisonPlanFrame;
  cards:ComparisonCard[];
  levels:number[];
  rows:ComparisonRow[];
  hasFurniture:boolean;
  custom:boolean;
}

const points=(vertices:readonly Vertex[])=>vertices.map(({x,z})=>`${x},${z}`).join(' ');

function frameFor(space:Space,bounds:readonly Vertex[]):ComparisonPlanFrame {
  const {width,depth}=space.size;
  let minX=0,minZ=0,maxX=width,maxZ=depth;
  for(const point of bounds) {
    minX=Math.min(minX,point.x);
    minZ=Math.min(minZ,point.z);
    maxX=Math.max(maxX,point.x);
    maxZ=Math.max(maxZ,point.z);
  }
  const spanX=maxX-minX, spanZ=maxZ-minZ;
  const padding=Math.max(spanX,spanZ)*0.06;
  const definition=space.definition;
  return {
    viewBox:`${minX-padding} ${minZ-padding} ${spanX+2*padding} ${spanZ+2*padding}`,
    floor:definition?points(definition.footprint):`0,0 ${width},0 ${width},${depth} 0,${depth}`,
    obstacles:definition?.obstacles.map(obstacle=>({
      id:obstacle.id,label:obstacle.name,points:points(footprint(obstacleBox(obstacle))),
    }))??[],
    zones:definition?.zones.filter(zone=>zone.type==='NO_PLACEMENT').map(zone=>({
      id:zone.id,label:zone.name,points:points(zone.footprint),
    }))??[],
  };
}

const unavailable='Unavailable';
const format=(value:number|undefined,scale=1,unit='',digits=0,signed=false)=>
  typeof value==='number'&&Number.isFinite(value)
    ? new Intl.NumberFormat('en',{maximumFractionDigits:digits,signDisplay:signed?'exceptZero':'auto'}).format(value/scale)+unit
    : unavailable;
const status=(value:boolean|undefined,onTrue:string,onFalse:string)=>value===undefined?unavailable:value?onTrue:onFalse;

export function resultColumn(result:OptimizationResult):ComparisonColumn {
  return {metrics:result.metrics,spaceMetrics:result.spaceMetrics,validation:status(result.validation?.valid,'Passed','Failed'),
    limit:status(result.searchLimited,'Reached','Not reached')};
}

export function comparisonRows(columns:readonly ComparisonColumn[],hasFurniture:boolean,custom:boolean,showChange=false):ComparisonRow[] {
  function row(label:string,value:(r:ComparisonColumn)=>number|undefined,scale=1,unit='',digits=0,changeUnit=unit) {
    const numbers=columns.map(value);
    const values=numbers.map(number=>format(number,scale,unit,digits));
    if(showChange) {
      const [before,after]=numbers;
      values.push(format(before!==undefined&&after!==undefined?after-before:undefined,scale,changeUnit,digits,true));
    }
    return {label,values};
  }
  const textRow=(label:string,field:'validation'|'limit')=>({label,
    values:[...columns.map(column=>column[field]),...(showChange?['—']:[])]});
  const volume=(label:string,value:(r:ComparisonColumn)=>number|undefined)=>row(label,value,1e9,' m³',9);
  const weight=(label:string,value:(r:ComparisonColumn)=>number|undefined)=>row(label,value,1000,' kg',3);
  return [
    row('Gross volume utilization',r=>r.metrics?.utilizationPercent,1,'%',2,' pp'),
    row('Objects placed',r=>r.metrics?.placedCount),
    row('Objects unplaced',r=>r.metrics?.unplacedCount),
    volume(hasFurniture?'Placed volume (includes furniture proxies)':'Placed volume',r=>r.metrics?.usedVolumeMm3),
    volume('Remaining gross volume',r=>r.metrics?.remainingVolumeMm3),
    weight('Load used',r=>r.metrics?.loadedWeightGrams),
    weight('Load remaining',r=>r.metrics?.remainingWeightGrams),
    ...(custom?[
      volume('Gross room volume',r=>r.spaceMetrics?.grossVolumeMm3),
      volume('Estimated usable room volume',r=>r.spaceMetrics?.usableVolumeApproxMm3),
    ]:[]),
    textRow(showChange?'Validation':'Server validation','validation'),
    textRow('Placement search limit','limit'),
  ];
}

export function comparisonPlans(snapshots:readonly ComparisonSnapshot[],includeSourceBounds=false):Omit<Comparison,'rows'> {
  const sourceBounds:Vertex[]=[];
  const ids=[...new Set(snapshots.flatMap(p=>p.project.objects.map(box=>box.id)))].sort();
  const colors=new Map(ids.map((id,index)=>[id,`hsl(${(index*137.508)%360} 58% 57%)`]));
  const levels=new Set([0]);
  const cards=snapshots.map(({id,title,project,invalid},index)=>{
    const layers=new Map<number,ComparedFootprint[]>();
    for (const box of project.objects) {
      if (box.unplaced) continue;
      const level=box.position.y;
      levels.add(level);
      const vertices=footprint(box);
      if(includeSourceBounds&&index===0)sourceBounds.push(...vertices);
      const outline={
        id:box.id,label:box.instanceReference?`${box.name} · ${box.instanceReference}`:box.name,
        points:points(vertices),color:colors.get(box.id)!,locked:!!box.locked,
      };
      const layer=layers.get(level);
      if (layer) layer.push(outline);
      else layers.set(level,[outline]);
    }
    return {id,title,layers,invalid};
  });
  const space=snapshots[0].project.space;
  return {frame:frameFor(space,sourceBounds),cards,levels:[...levels].sort((a,b)=>a-b),custom:!!space.definition,
    hasFurniture:snapshots.some(({project})=>project.objects.some(box=>box.furniture))};
}

/** Build geometry once per collection. The editor owns selection and persists the selected proposal. */
export function buildComparison(proposals:readonly ReconstructedProposal[]):Comparison {
  const layout=comparisonPlans(proposals.map(({id,proposed},index)=>({
    id,project:proposed,title:`Proposal ${index+1}${index===0?' (reference)':''}`,
  })));
  return {...layout,rows:comparisonRows(proposals.map(({result})=>resultColumn(result)),layout.hasFurniture,layout.custom)};
}
