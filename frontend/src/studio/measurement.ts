import {create} from 'zustand';
export type MeasurePoint={x:number;y:number;z:number};
export type MeasureUnit='mm'|'cm'|'m';
export const measuredDistance=(points:MeasurePoint[],kind:'3d'|'2d')=>points.length===2?Math.hypot(points[1].x-points[0].x,kind==='2d'?0:points[1].y-points[0].y,points[1].z-points[0].z):null;
export const displayDistance=(mm:number,unit:MeasureUnit)=>(mm/(unit==='mm'?1:unit==='cm'?10:1000)).toFixed(2)+' '+unit;
interface Measurement {points:MeasurePoint[];kind:'3d'|'2d';unit:MeasureUnit;mark:(p:MeasurePoint,kind:'3d'|'2d')=>void;setUnit:(unit:MeasureUnit)=>void;clear:()=>void}
export const useMeasurement=create<Measurement>(set=>({points:[],kind:'3d',unit:'mm',mark:(p,kind)=>{if(Object.values(p).some(n=>!Number.isFinite(n)))return;set(s=>({kind,points:s.kind!==kind||s.points.length===2?[kind==='2d'?{...p,y:0}:p]:[...s.points,kind==='2d'?{...p,y:0}:p]}));},setUnit:unit=>set({unit}),clear:()=>set({points:[],kind:'3d',unit:'mm'})}));
