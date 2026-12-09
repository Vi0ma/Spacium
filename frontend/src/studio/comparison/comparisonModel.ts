import {footprint} from '../../shapes/footprints';
import type {Vertex} from '../../shapes/geometry';
import {obstacleBox} from '../../spaces/model';
import type {OptimizationResult,Space} from '../../types';
import type {ReconstructedProposal} from '../optimizationPreviewState';

interface Outline { id:string; label:string; points:string }
export interface ComparedFootprint extends Outline { color:string; locked:boolean }
export interface ComparisonCard {
  id:string;
  title:string;
  layers:ReadonlyMap<number,readonly ComparedFootprint[]>;
}
export interface ComparisonPlanFrame {
  viewBox:string;
  floor:string;
  obstacles:Outline[];
  zones:Outline[];
}
export interface ComparisonRow { label:string; values:string[] }
export interface Comparison {
  frame:ComparisonPlanFrame;
  cards:ComparisonCard[];
  levels:number[];
  rows:ComparisonRow[];
  hasFurniture:boolean;
  custom:boolean;
}

const points=(vertices:readonly Vertex[])=>vertices.map(({x,z})=>`${x},${z}`).join(' ');

function frameFor(space:Space):ComparisonPlanFrame {
  const {width,depth}=space.size, padding=Math.max(width,depth)*0.06;
  const definition=space.definition;
  return {
    viewBox:`${-padding} ${-padding} ${width+2*padding} ${depth+2*padding}`,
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
const format=(value:number|undefined,scale=1,unit='',digits=0)=>
  typeof value==='number'&&Number.isFinite(value)
    ? new Intl.NumberFormat('en',{maximumFractionDigits:digits}).format(value/scale)+unit
    : unavailable;
const volume=(value?:number)=>format(value,1e9,' m³',9);
const weight=(value?:number)=>format(value,1000,' kg',3);
const status=(value:boolean|undefined,onTrue:string,onFalse:string)=>value===undefined?unavailable:value?onTrue:onFalse;

function rowsFor(proposals:readonly ReconstructedProposal[],hasFurniture:boolean,custom:boolean):ComparisonRow[] {
  const row=(label:string,value:(r:OptimizationResult)=>string)=>({label,values:proposals.map(({result})=>value(result))});
  return [
    row('Gross volume utilization',r=>format(r.metrics?.utilizationPercent,1,'%',2)),
    row('Objects placed',r=>format(r.metrics?.placedCount)),
    row('Objects unplaced',r=>format(r.metrics?.unplacedCount)),
    row(hasFurniture?'Placed volume (includes furniture proxies)':'Placed volume',r=>volume(r.metrics?.usedVolumeMm3)),
    row('Remaining gross volume',r=>volume(r.metrics?.remainingVolumeMm3)),
    row('Load used',r=>weight(r.metrics?.loadedWeightGrams)),
    row('Load remaining',r=>weight(r.metrics?.remainingWeightGrams)),
    ...(custom?[
      row('Gross room volume',r=>volume(r.spaceMetrics?.grossVolumeMm3)),
      row('Estimated usable room volume',r=>volume(r.spaceMetrics?.usableVolumeApproxMm3)),
    ]:[]),
    row('Server validation',r=>status(r.validation?.valid,'Passed','Failed')),
    row('Placement search limit',r=>status(r.searchLimited,'Reached','Not reached')),
  ];
}

/** Build geometry once per collection. The editor owns selection and persists the selected proposal. */
export function buildComparison(proposals:readonly ReconstructedProposal[]):Comparison {
  const frame=frameFor(proposals[0].proposed.space);
  const ids=[...new Set(proposals.flatMap(p=>p.proposed.objects.map(box=>box.id)))].sort();
  const colors=new Map(ids.map((id,index)=>[id,`hsl(${(index*137.508)%360} 58% 57%)`]));
  const levels=new Set([0]);
  const cards=proposals.map(({id,proposed},index)=>{
    const layers=new Map<number,ComparedFootprint[]>();
    for (const box of proposed.objects) {
      if (box.unplaced) continue;
      const level=box.position.y;
      levels.add(level);
      const outline={
        id:box.id,label:box.instanceReference?`${box.name} · ${box.instanceReference}`:box.name,
        points:points(footprint(box)),color:colors.get(box.id)!,locked:!!box.locked,
      };
      const layer=layers.get(level);
      if (layer) layer.push(outline);
      else layers.set(level,[outline]);
    }
    return {id,title:`Proposal ${index+1}${index===0?' (reference)':''}`,layers};
  });
  const custom=!!proposals[0].proposed.space.definition;
  const hasFurniture=proposals.some(({proposed})=>proposed.objects.some(box=>box.furniture));
  return {frame,cards,levels:[...levels].sort((a,b)=>a-b),rows:rowsFor(proposals,hasFurniture,custom),hasFurniture,custom};
}
