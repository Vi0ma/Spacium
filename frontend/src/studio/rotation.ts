import type {Box} from '../types';
export const normalizeAngle=(n:number)=>{const a=n%360;return a<0?a+360:a===0?0:a;};
export const radians=(n:number)=>n*Math.PI/180;
export const yaw=(b:Box)=>normalizeAngle((b.orientation==='ZYX'?90:0)+(b.rotationYDegrees||0));
/** Yaw offset preserves the legacy dimension permutation and its stable center. */
export const rotationPatch=(b:Box,degrees:number)=>({rotationYDegrees:normalizeAngle(degrees-(b.orientation==='ZYX'?90:0))});
export const snappedAngle=(n:number,snap:boolean,step:number)=>normalizeAngle(snap?Math.round(n/step)*step:n);
