import {create} from 'zustand';
import {organizationId,useSession} from '../session';
import type {FurnitureAsset,ModelInfo} from './model';
export type RenderMode='performance'|'balanced'|'quality';
export const useRendering=create<{mode:RenderMode;effective:RenderMode;warning:string;admitted:string[];setMode:(mode:RenderMode)=>void;budget:(effective:RenderMode,warning:string,admitted:string[])=>void}>((set)=>({mode:'balanced',effective:'balanced',warning:'',admitted:[],setMode:mode=>set({mode}),budget:(effective,warning,admitted)=>set(s=>s.effective===effective&&s.warning===warning&&s.admitted.join()===admitted.join()?s:{effective,warning,admitted})}));
let scope=organizationId();useSession.subscribe(()=>{if(scope!==organizationId()){scope=organizationId();useRendering.setState({mode:'balanced',effective:'balanced',warning:'',admitted:[]});}});
export const memoryEstimate=(m:ModelInfo)=>m.vertices*48+m.triangles*12+(m.texturePixels||0)*16/3;
export function variantInfo(asset:FurnitureAsset,mode:RenderMode){return asset.processing?.variants[mode]?.model||asset.processing?.variants.balanced?.model||asset.model;}
export function sceneCost(assets:FurnitureAsset[],mode:RenderMode){const unique=new Map<string,FurnitureAsset>();let triangles=0,drawCalls=0;for(const a of assets){triangles+=variantInfo(a,mode).triangles*(mode==='quality'?2:1);drawCalls+=variantInfo(a,mode).meshes*(mode==='quality'?2:1);unique.set(a.id,a);}return {triangles,drawCalls,uniqueModels:unique.size,memoryBytes:[...unique.values()].reduce((n,a)=>n+memoryEstimate(variantInfo(a,mode)),0)};}
/** A detail choice changes presentation only. Distance thresholds scale with the object's visible size. */
export function detailLevel(mode:RenderMode,distance:number,extent:number):RenderMode {if(mode==='performance')return 'performance';if(distance>Math.max(12,extent*10))return 'performance';if(mode==='quality'&&distance<Math.max(5,extent*4))return 'quality';return 'balanced';}
