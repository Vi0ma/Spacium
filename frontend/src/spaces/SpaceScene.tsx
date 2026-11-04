import {memo} from 'react';
import {Edges} from '@react-three/drei';
import type {Space} from '../types';
import {useShapeGeometry} from '../shapes/ShapeMesh';
import {shapeErrors,normalizeVertices,twiceArea,type Vertex,type GeometryDefinition} from '../shapes/geometry';
import {useTools} from '../studio/editorTools';
import {useMeasurement} from '../studio/measurement';
import {useSpaceUI} from './ui';
import {obstacleBox,type Obstacle} from './model';
import {oriented} from '../geometry';
const Poly=memo(function Poly({vertices,height=1,y=0,color,opacity=1,select}:{vertices:Vertex[];height?:number;y?:number;color:string;opacity?:number;select?:()=>void}){
 const normalized=normalizeVertices(vertices),g:GeometryDefinition={type:'EXTRUDED_POLYGON',height,closed:true,vertices:normalized};const geometry=useShapeGeometry(g);
 if(shapeErrors(g).length)return null;
 const x=Math.min(...vertices.map(v=>v.x)),z=Math.min(...vertices.map(v=>v.z)),w=Math.max(...normalized.map(v=>v.x)),d=Math.max(...normalized.map(v=>v.z));
 return <mesh geometry={geometry} position={[(x+w/2)/1000,(y+height/2)/1000,(z+d/2)/1000]} onClick={e=>{if(select&&useTools.getState().mode!=='measure'){e.stopPropagation();select();}}} onPointerDown={e=>{if(useTools.getState().mode==='measure'){e.stopPropagation();useMeasurement.getState().mark({x:e.point.x*1000,y:e.point.y*1000,z:e.point.z*1000},'3d');}}} receiveShadow><meshStandardMaterial color={color} transparent={opacity<1} opacity={opacity} depthWrite={opacity===1}/></mesh>;
});
const Structure=memo(function Structure({obstacle:o}:{obstacle:Obstacle}){
 const b=obstacleBox(o),s=oriented(b.size,b.orientation),geometry=useShapeGeometry(o.geometry,o.orientation),xray=useTools(t=>t.xray);
 return <mesh geometry={geometry} position={[(o.position.x+s.width/2)/1000,(o.position.y+s.height/2)/1000,(o.position.z+s.depth/2)/1000]} onClick={e=>{e.stopPropagation();if(useTools.getState().mode!=='measure')useSpaceUI.getState().select(o.id);}} onPointerDown={e=>{if(useTools.getState().mode==='measure'){e.stopPropagation();useMeasurement.getState().mark({x:e.point.x*1000,y:e.point.y*1000,z:e.point.z*1000},'3d');}}} castShadow receiveShadow><meshStandardMaterial color="#73858b" transparent opacity={xray?.22:.85}/><Edges color="#394e57"/></mesh>;
});
export function SpaceScene({space,roomLook=false}:{space:Space;roomLook?:boolean}){
 const d=space.definition!,xray=useTools(s=>s.xray),show=useSpaceUI(s=>s.zones),winding=Math.sign(twiceArea(d.footprint));
 if(shapeErrors({type:'EXTRUDED_POLYGON',height:1,vertices:d.footprint,closed:true}).length)return null;
 return <><Poly vertices={d.footprint} y={-1} color={roomLook?'#e1d5c2':'#c9d8d8'} opacity={xray?.25:1}/>{d.footprint.map((a,i)=>{const b=d.footprint[(i+1)%d.footprint.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),t=d.wallThickness;return <mesh key={i} position={[(a.x+b.x)/2000+winding*dz/len*t/2000,space.size.height/2000,(a.z+b.z)/2000-winding*dx/len*t/2000]} rotation={[0,-Math.atan2(dz,dx),0]} raycast={()=>{}}><boxGeometry args={[len/1000,space.size.height/1000,t/1000]}/><meshStandardMaterial color={roomLook?'#e5dfd4':'#8fabad'} transparent opacity={xray?.06:.16} depthWrite={false}/><Edges color="#9cb5b7"/></mesh>;})}{d.obstacles.map(o=><Structure key={o.id} obstacle={o}/>)}{show&&d.zones.map(z=><Poly key={z.id} vertices={z.footprint} y={2} color={z.color} opacity={.25} select={()=>useSpaceUI.getState().select(z.id)}/>)}</>;
}
