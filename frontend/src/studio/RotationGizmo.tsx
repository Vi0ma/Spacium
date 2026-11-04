import {useEffect,useRef} from 'react';
import {TransformControls,Html} from '@react-three/drei';
import {useThree} from '@react-three/fiber';
import type {Group} from 'three';
import type {OrbitControls as Orbit,TransformControls as Transform} from 'three-stdlib';
import type {Box} from '../types';
import {oriented} from '../geometry';
import {useEditor} from '../store';
import {useTools} from './editorTools';
import {cancelInteraction,registerInteraction} from './interaction';
import {gestureFrame} from './gestureFrame';
import {radians,yaw,snappedAngle} from './rotation';
export function RotationGizmo({box}:{box:Box}){
 const target=useRef<Group>(null!),gizmo=useRef<Transform>(null!),release=useRef<null|(()=>void)>(null),active=useRef(false),orbit=useThree(s=>s.controls) as Orbit|undefined,t=useTools(),s=oriented(box.size,box.orientation),previous=useRef(orbit?.enabled??true);
 const queue=useRef<ReturnType<typeof gestureFrame<number>>|null>(null);
 const finish=(cancel=false)=>{if(!active.current)return;active.current=false;if(cancel)queue.current?.cancel();else queue.current?.flush();queue.current=null;release.current?.();release.current=null;useEditor.getState().endDrag(cancel);if(orbit)orbit.enabled=previous.current;};
 useEffect(()=>{const cancel=()=>finish(true),key=(e:KeyboardEvent)=>{if(e.key==='Escape')cancel();};window.addEventListener('blur',cancel);window.addEventListener('pointercancel',cancel);window.addEventListener('keydown',key);return()=>{cancel();window.removeEventListener('blur',cancel);window.removeEventListener('pointercancel',cancel);window.removeEventListener('keydown',key);};},[box.id,orbit]);
 return <><group ref={target} position={[(box.position.x+s.width/2)/1000,box.position.y/1000+.025,(box.position.z+s.depth/2)/1000]} rotation={[0,radians(yaw(box)),0]}/>
 <TransformControls ref={gizmo} object={target} mode="rotate" space="world" showX={false} showY showZ={false} size={1.35} rotationSnap={t.rotationSnap?radians(t.rotationStep):null} onMouseDown={()=>{cancelInteraction();active.current=true;useEditor.getState().beginDrag(box.id);queue.current=gestureFrame<number>(angle=>useEditor.getState().previewRotation(angle));if(orbit)orbit.enabled=false;release.current=registerInteraction(()=>finish(true));}} onObjectChange={()=>{if(active.current&&target.current)queue.current?.push(snappedAngle(Math.atan2(2*(target.current.quaternion.w*target.current.quaternion.y+target.current.quaternion.x*target.current.quaternion.z),1-2*(target.current.quaternion.y**2+target.current.quaternion.z**2))*180/Math.PI,t.rotationSnap,t.rotationStep));}} onMouseUp={()=>finish()}/>
 <Html position={[(box.position.x+s.width/2)/1000,(box.position.y+s.height)/1000+.15,(box.position.z+s.depth/2)/1000]} center style={{pointerEvents:'none'}}><span style={{background:'#086d70',color:'white',padding:'4px 8px',borderRadius:6,whiteSpace:'nowrap'}}>{Number(yaw(box).toFixed(2))}° · Rotate Y</span></Html></>;
}
