import {useSpaceUI} from '../spaces/ui';
import {create} from 'zustand';
import {useMeasurement} from './measurement';
export type InteractionMode='select'|'direct'|'xyz'|'measure'|'rotate';
export type ViewMode='perspective'|'top'|'split';
export interface SnapSettings {grid:boolean;step:number;floor:boolean;align:boolean;threshold:number}
export const defaultSnap:SnapSettings={grid:true,step:10,floor:true,align:false,threshold:20};
interface Tools {
  rotationSnap:boolean;rotationStep:number;mode:InteractionMode;view:ViewMode;plane:'horizontal'|'vertical';snap:SnapSettings;
  showFurnitureProxy:boolean;guides:{axis:'x'|'y'|'z';value:number}[];xray:boolean;set:(p:Partial<Omit<Tools,'set'|'reset'>>)=>void;reset:()=>void;
}
const initial=()=>({rotationSnap:true,rotationStep:15,mode:'xyz' as InteractionMode,view:'perspective' as ViewMode,plane:'horizontal' as const,snap:{...defaultSnap},xray:false,showFurnitureProxy:false,guides:[]});
export const useTools=create<Tools>(set=>({...initial(),set:p=>set(p),reset:()=>{useSpaceUI.getState().reset();set(initial());useMeasurement.getState().clear();}}));
