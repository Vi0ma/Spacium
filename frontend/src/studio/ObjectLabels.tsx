import {useRef,type RefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Vector3} from 'three';
import {oriented,toWorld} from '../geometry';
import type {Box} from '../types';
import {layoutLabels,type LabelCandidate} from './labels';

/** One projected DOM overlay; no per-label canvas, texture, font fetch or raycast. */
export function ObjectLabelProjector({boxes,selected,nodes}:{boxes:Box[];selected:string|null;nodes:RefObject<Map<string,HTMLDivElement>>}){
  const {camera,size}=useThree(),elapsed=useRef(0),point=useRef(new Vector3());
  useFrame((_,delta)=>{
    elapsed.current+=delta;if(elapsed.current<1/30)return;elapsed.current=0;
    const candidates:LabelCandidate[]=[];
    for(const box of boxes){
      const s=oriented(box.size,box.orientation);
      const anchor=point.current.set(toWorld(box.position.x+s.width/2),toWorld(box.position.y+s.height),toWorld(box.position.z+s.depth/2));
      const distance=anchor.distanceTo(camera.position);anchor.project(camera);
      if(anchor.z< -1||anchor.z>1)continue;
      candidates.push({id:box.id,x:(anchor.x+1)*size.width/2,y:(1-anchor.y)*size.height/2,distance,compact:distance>Math.max(s.width,s.height,s.depth)/1000*18});
    }
    const placements=layoutLabels(candidates,size.width,size.height,selected),shown=new Set(placements.map(p=>p.id));
    for(const [id,node] of nodes.current)if(!shown.has(id))node.style.visibility='hidden';
    for(const p of placements){const node=nodes.current.get(p.id);if(!node)continue;
      node.style.visibility='visible';node.style.transform=`translate(${p.left}px, ${p.top}px)`;node.style.width=`${p.width}px`;node.classList.toggle('compact',p.compact);
      const x=Math.max(p.left,Math.min(p.left+p.width,p.x)),y=Math.max(p.top,Math.min(p.top+p.height,p.y));
      node.style.setProperty('--leader-x',`${x-p.left}px`);node.style.setProperty('--leader-y',`${y-p.top}px`);
      node.style.setProperty('--leader-length',`${Math.hypot(p.x-x,p.y-y)}px`);node.style.setProperty('--leader-angle',`${Math.atan2(p.y-y,p.x-x)}rad`);
    }
  });
  return null;
}

export function ObjectLabelOverlay({boxes,selected,nodes}:{boxes:Box[];selected:string|null;nodes:RefObject<Map<string,HTMLDivElement>>}){
  return <div className="object-label-layer" role="group" aria-label="Object labels">{boxes.map(box=><div key={box.id} ref={node=>{if(node)nodes.current.set(box.id,node);else nodes.current.delete(box.id);}} className={'object-label '+(selected===box.id?'selected':'')} data-label-id={box.id} style={{visibility:'hidden'}}><i className="object-label-leader" aria-hidden="true"/><strong>{box.name}</strong>{box.instanceReference&&<small>Ref. {box.instanceReference}</small>}</div>)}</div>;
}
