import {ShapeUtils,Vector2} from 'three';
import type {Box} from '../types';
import {definitionFor,shapeErrors,type Vertex} from './geometry';
const cross=(a:Vertex,b:Vertex,c:Vertex)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
/** Same circumscribed 64-gon and positive intersection area tolerance as Java Footprints. */
export function footprint(b:Box):Vertex[]{
  const g=definitionFor(b);
  if(shapeErrors(g).length)throw new Error('Invalid footprint definition');
  let points:Vertex[];
  if(g.type==='BOX'){
    const axes={X:g.width,Y:g.height,Z:g.depth},w=axes[b.orientation[0] as 'X'|'Y'|'Z'],d=axes[b.orientation[2] as 'X'|'Y'|'Z'];
    points=[{x:0,z:0},{x:w,z:0},{x:w,z:d},{x:0,z:d}];
  }else if(g.type==='CYLINDER'){
    const r=g.radius/Math.cos(Math.PI/64);
    points=Array.from({length:64},(_,i)=>({x:g.radius+r*Math.cos(2*Math.PI*(i+.5)/64),z:g.radius+r*Math.sin(2*Math.PI*(i+.5)/64)}));
  }else points=g.vertices.map(p=>b.orientation==='ZYX'?{x:p.z,z:b.size.width-p.x}:{...p});
  const axes={X:b.size.width,Y:b.size.height,Z:b.size.depth},cx=axes[b.orientation[0] as 'X'|'Y'|'Z']/2,cz=axes[b.orientation[2] as 'X'|'Y'|'Z']/2,a=(b.rotationYDegrees||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return points.map(p=>({x:cx+(p.x-cx)*c+(p.z-cz)*s+b.position.x,z:cz-(p.x-cx)*s+(p.z-cz)*c+b.position.z}));
}
export function insideEnvelope(b:Box,width:number,depth:number){if(b.rotationYDegrees==null){const axes={X:b.size.width,Y:b.size.height,Z:b.size.depth};return b.position.x>=0&&b.position.z>=0&&b.position.x+axes[b.orientation[0] as 'X'|'Y'|'Z']<=width&&b.position.z+axes[b.orientation[2] as 'X'|'Y'|'Z']<=depth;}return footprint(b).every(p=>p.x>=-1e-7&&p.z>=-1e-7&&p.x<=width+1e-7&&p.z<=depth+1e-7);}
const triangleCache=new WeakMap<Vertex[],Vertex[][]>();
export function triangles(p:Vertex[]):Vertex[][]{
  const cached=triangleCache.get(p);if(cached)return cached;
  const result= ShapeUtils.triangulateShape(p.map(v=>new Vector2(v.x,v.z)),[]).map(t=>{
    const points=t.map(i=>p[i]);return cross(...points as [Vertex,Vertex,Vertex])<0?points.reverse():points;
  });triangleCache.set(p,result);return result;
}
export function intersectionArea(subject:Vertex[],clip:Vertex[]):number{
  let output=subject;
  for(let i=0;i<clip.length;i++){
    const a=clip[i],b=clip[(i+1)%clip.length],input=output;output=[];
    for(let j=0;j<input.length;j++){
      const p=input[j],q=input[(j+1)%input.length],cp=cross(a,b,p),cq=cross(a,b,q);
      if(cp>=0)output.push(p);
      if((cp>=0)!==(cq>=0)){const t=cp/(cp-cq);output.push({x:p.x+t*(q.x-p.x),z:p.z+t*(q.z-p.z)});}
    }
  }
  // Translate to avoid cancellation for small intersections at large world coordinates.
  const o=output[0];if(!o)return 0;
  return Math.abs(output.reduce((sum,p,i)=>{const q=output[(i+1)%output.length];return sum+(p.x-o.x)*(q.z-o.z)-(q.x-o.x)*(p.z-o.z);},0))/2;
}
export function footprintOverlap(a:Box,b:Box):boolean{
  const ap=footprint(a),bp=footprint(b),ae=envelope(ap),be=envelope(bp);
  if(ae.x>=be.w||be.x>=ae.w||ae.z>=be.d||be.z>=ae.d)return false;
  const x=triangles(ap),y=triangles(bp);let area=0;
  for(const p of x)for(const q of y){area+=intersectionArea(p,q);if(area>1e-6)return true;}
  return false;
}

const envelopeCache=new WeakMap<Vertex[],{x:number;z:number;w:number;d:number}>();
function envelope(p:Vertex[]){let e=envelopeCache.get(p);if(!e){e={x:Math.min(...p.map(v=>v.x)),z:Math.min(...p.map(v=>v.z)),w:Math.max(...p.map(v=>v.x)),d:Math.max(...p.map(v=>v.z))};envelopeCache.set(p,e);}return e;}
export function polygonIntersectionArea(a:Vertex[],b:Vertex[]){const x=envelope(a),y=envelope(b);if(x.x>=y.w||y.x>=x.w||x.z>=y.d||y.z>=x.d)return 0;let area=0;for(const p of triangles(a))for(const q of triangles(b))area+=intersectionArea(p,q);return area;}
