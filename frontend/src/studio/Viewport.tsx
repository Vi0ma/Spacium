import {RotationGizmo} from './RotationGizmo';
import {FurnitureVisual,FurnitureEnvironment} from '../furniture/FurnitureVisual';
import {SpaceScene} from '../spaces/SpaceScene';
import { Component, Suspense, useEffect, useRef, useMemo, memo, type ReactNode, type MutableRefObject } from 'react';
import {useRendering} from '../furniture/performance';
import { Canvas, useThree } from '@react-three/fiber';
import { Edges, Line, OrbitControls, TransformControls } from '@react-three/drei';
import { Vector3, PerspectiveCamera, type Mesh } from 'three';
import type { OrbitControls as OrbitControlsImpl,TransformControls as TransformControlsImpl } from 'three-stdlib';
import { objectCenter } from './scene';
import { definitionFor } from '../shapes/geometry';
import { useShapeGeometry } from '../shapes/ShapeMesh';
import { ObjectLabelOverlay, ObjectLabelProjector } from './ObjectLabels';
import type { Box, Space } from '../types';
import { fromWorld, oriented, toWorld } from '../geometry';
import { useEditor } from '../store';
import {useTools} from './editorTools';
import {cancelInteraction,registerInteraction} from './interaction';
import {Measurement3D} from './MeasurementOverlay';
import {useMeasurement} from './measurement';
import {CatalogDrop} from './CatalogDrop';
import {snapPosition} from './snapping';
import {useDirectDrag} from './useDirectDrag';

class CanvasBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false}; static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<div className="notice error">The 3D view could not initialize. Enable WebGL in your browser. Numeric editing and saving are still available.</div>:this.props.children;}
}
const Cargo=memo(function Cargo({box,invalid,selected,move,dragging}:{box:Box;invalid:boolean;selected:boolean;move:boolean;dragging:MutableRefObject<boolean>}) {
  const mesh=useRef<Mesh>(null!),select=useEditor(s=>s.select),inspect=useEditor(s=>s.inspect);
  const mode=useTools(s=>s.mode),direct=useDirectDrag(box,move,dragging);
  const showProxy=useTools(s=>s.showFurnitureProxy);
  const snap=useTools(s=>s.snap),xray=useTools(s=>s.xray);
  const cancelGizmo=useRef<null|(()=>void)>(null),active=useEditor(s=>s.drag?.object.id===box.id),gizmo=useRef<TransformControlsImpl>(null),controls=useThree(s=>s.controls) as OrbitControlsImpl|undefined;
  useEffect(()=>{if(!selected||mode!=='xyz')return;const cancel=()=>{if(!useEditor.getState().drag)return;gizmo.current?.reset();useEditor.getState().endDrag(true);useTools.getState().set({mode:'select'});if(controls){controls.reset();controls.enabled=true;}dragging.current=false;};const key=(e:KeyboardEvent)=>{if(e.key==='Escape')cancel();};window.addEventListener('keydown',key);window.addEventListener('blur',cancel);window.addEventListener('pointercancel',cancel);return()=>{window.removeEventListener('keydown',key);window.removeEventListener('blur',cancel);window.removeEventListener('pointercancel',cancel);};},[selected,mode,controls,dragging]);
  const size=oriented(box.size,box.orientation),geometry=useShapeGeometry(definitionFor(box),box.orientation);
  const dimensions=[toWorld(size.width),toWorld(size.height),toWorld(size.depth)] as [number,number,number];
  const position=[toWorld(box.position.x)+dimensions[0]/2,toWorld(box.position.y)+dimensions[1]/2,toWorld(box.position.z)+dimensions[2]/2] as [number,number,number];
  const content=<mesh ref={mesh} visible={!!geometry.getAttribute('position')} geometry={geometry} rotation={[0,(box.rotationYDegrees||0)*Math.PI/180,0]} raycast={box.furniture?()=>{}:undefined} position={position} onPointerDown={e=>{if(mode==='measure'){e.stopPropagation();useMeasurement.getState().mark({x:e.point.x*1000,y:e.point.y*1000,z:e.point.z*1000},'3d');return;}direct(e);}} onClick={e=>{e.stopPropagation();if(!dragging.current&&mode!=='measure')select(box.id);}} onDoubleClick={e=>{e.stopPropagation();if(!dragging.current&&mode!=='measure')inspect(box.id);}} castShadow receiveShadow><meshStandardMaterial visible={!box.furniture} transparent={xray||active} opacity={active?.65:xray?(selected?.8:.24):1} depthWrite={!xray&&!active} color={invalid?'#d95959':selected?'#22bab2':box.appearance?.color||'#dba968'} roughness={box.appearance?.finish==='GLOSS'?.18:.65}/>{box.furniture&&<FurnitureVisual box={box} selected={selected} invalid={invalid} xray={xray} ghost={active}/>}
    {(!box.furniture||selected&&showProxy)&&geometry.getAttribute('position')&&<Edges color={invalid?'#9d2424':selected?'#096f70':'#a17442'}/>}</mesh>;
  // objectChange fires during the drag, so fields and validation share the live position.
  // Drei disables the makeDefault OrbitControls while TransformControls is dragging.
  const commitPosition = () => {
    if (!mesh.current) return;
    const p = mesh.current.position;
    if(!useEditor.getState().drag)return;
    const raw={
      x: fromWorld(p.x - dimensions[0] / 2),
      y: fromWorld(p.y - dimensions[1] / 2),
      z: fromWorld(p.z - dimensions[2] / 2),
    };
    const state=useEditor.getState();if(!state.drag||!state.project)return;
    const axes=(['x','y','z'] as const).filter(a=>raw[a]!==state.drag!.object.position[a]);
    const result=snapPosition(state.project.space,state.drag.object,raw,state.project.objects,useTools.getState().snap,axes);
    useTools.getState().set({guides:result.guides});state.previewPosition(result.position);
  };
  return <>{content}{selected&&move&&mode==='rotate'&&box.furniture&&!box.locked&&!box.unplaced&&<RotationGizmo box={box}/>} {selected&&move&&mode==='xyz'&&!box.locked&&!box.unplaced&&<TransformControls ref={gizmo} object={mesh} mode="translate" translationSnap={snap.grid?snap.step/1000:undefined} onObjectChange={commitPosition} onMouseDown={()=>{cancelInteraction();controls?.saveState();dragging.current=true;useEditor.getState().beginDrag(box.id);cancelGizmo.current=registerInteraction(()=>{gizmo.current?.reset();useEditor.getState().endDrag(true);useTools.getState().set({mode:'select',guides:[]});if(controls){controls.reset();controls.enabled=true;}dragging.current=false;cancelGizmo.current=null;});}} onMouseUp={()=>{cancelGizmo.current?.();cancelGizmo.current=null;useEditor.getState().endDrag(false,true);useTools.getState().set({guides:[]});requestAnimationFrame(()=>{dragging.current=false;});}} size={1.15}/>}</>;
});
function Envelope({space,roomLook=false}:{space:Space;roomLook?:boolean}){
  const xray=useTools(s=>s.xray),mode=useTools(s=>s.mode);
  const w=toWorld(space.size.width),h=toWorld(space.size.height),d=toWorld(space.size.depth);
  if(space.definition)return <SpaceScene space={space} roomLook={roomLook}/>;
  return <><mesh position={[w/2,-0.025,d/2]} receiveShadow onPointerDown={e=>{if(mode==='measure'){e.stopPropagation();useMeasurement.getState().mark({x:e.point.x*1000,y:e.point.y*1000,z:e.point.z*1000},'3d');}}}><boxGeometry args={[w,0.05,d]}/><meshStandardMaterial color="#cad5d8" transparent={xray} opacity={xray?.25:1} depthWrite={!xray}/></mesh><mesh position={[w/2,h/2,d/2]} raycast={()=>{}}><boxGeometry args={[w,h,d]}/><meshBasicMaterial color="#63a8af" transparent opacity={xray?.035:0} depthWrite={false}/><Edges color="#78999e"/></mesh><Line points={[[0,0,0],[w,0,0]]} color="#db6c6c" lineWidth={2}/><Line points={[[0,0,0],[0,h,0]]} color="#63a483" lineWidth={2}/><Line points={[[0,0,0],[0,0,d]]} color="#6d95c5" lineWidth={2}/></>;
}
function AlignmentGuides({space}:{space:Space}){
  const guides=useTools(s=>s.guides),w=space.size.width/1000,d=space.size.depth/1000;
  return <>{guides.map(g=>{const v=g.value/1000;const points:[number,number,number][]=g.axis==='x'?[[v,.005,0],[v,.005,d]]:g.axis==='z'?[[0,.005,v],[w,.005,v]]:[[0,v,0],[w,v,0],[w,v,d],[0,v,d],[0,v,0]];return <Line key={g.axis} points={points} color="#0b9f89" dashed dashSize={.05} gapSize={.03} lineWidth={2} raycast={()=>{}}/>;})}</>;
}
function CameraFocus({boxes}:{boxes:Box[]}){
  const request=useEditor(s=>s.focusRequest),camera=useThree(s=>s.camera),controls=useThree(s=>s.controls) as OrbitControlsImpl|undefined;
  const current=useRef(boxes);current.current=boxes;
  useEffect(()=>{
    const box=current.current.find(b=>b.id===request?.id);if(!box||!controls||!(camera instanceof PerspectiveCamera))return;
    const center=new Vector3(...objectCenter(box)),size=oriented(box.size,box.orientation);
    const radius=Math.hypot(size.width,size.height,size.depth)/2000;
    const halfAngle=Math.min(camera.fov*Math.PI/360,Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect));
    const distance=Math.max(.15,radius/Math.sin(halfAngle)*1.5);
    const direction=camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(center).addScaledVector(direction,distance);controls.target.copy(center);controls.update();
  },[request,camera,controls]);
  return null;
}
export function Viewport({space,boxes,invalidIds,grid,axes,move,reset,labels=false,clean=false,renderActive=true}:{space:Space;boxes:Box[];invalidIds:Set<string>;grid:boolean;axes:boolean;move:boolean;reset:number;labels?:boolean;clean?:boolean;renderActive?:boolean}){
  const renderMode=useRendering(s=>s.effective),dragging=useRef(false),hiddenIds=useEditor(s=>s.hiddenIds),labelNodes=useRef(new Map<string,HTMLDivElement>());
  const roomLook=!!space.definition&&boxes.some(b=>!!b.furniture);
  const labelBoxes=boxes.filter(b=>!b.unplaced&&!hiddenIds.includes(b.id));
  const selected=useEditor(s=>s.selected),select=useEditor(s=>s.select),extent=Math.max(...Object.values(space.size).map(toWorld));
  const cameraTarget=useMemo(()=>[toWorld(space.size.width)/2,toWorld(space.size.height)/2,toWorld(space.size.depth)/2] as [number,number,number],[space.size.width,space.size.height,space.size.depth]);
  const cameraOptions=useMemo(()=>({position:[extent*1.4,extent*1.1,extent*1.6] as [number,number,number],near:Math.max(.000001,extent/10000),far:Math.max(.01,extent*10),fov:42}),[extent]);
  return <CanvasBoundary><div className="viewport-scene"><Canvas key={reset} frameloop={renderActive?'always':'never'} dpr={renderMode==='performance'?1:renderMode==='balanced'?[1,1.5]:[1,2]} shadows={renderMode!=='performance'} camera={cameraOptions} onPointerMissed={()=>{if(!dragging.current&&!useEditor.getState().drag&&useTools.getState().mode!=='rotate')select(null);}} gl={{antialias:true}}><color attach="background" args={['#edf2f3']}/><ambientLight intensity={1.2}/><directionalLight position={[6,12,5]} intensity={2} castShadow={renderMode!=='performance'} shadow-mapSize={[1024,1024]}/><Suspense fallback={null}><Envelope space={space} roomLook={roomLook}/>{roomLook&&<><FurnitureEnvironment/><hemisphereLight args={['#fff7e7','#b4a18b',1.1]}/></>}{!clean&&<AlignmentGuides space={space}/>}<CatalogDrop space={space} boxes={boxes} enabled={move}/>{boxes.filter(b=>!hiddenIds.includes(b.id)).map(b=><Cargo key={b.id} box={b} dragging={dragging} selected={selected===b.id} move={move} invalid={invalidIds.has(b.id)}/>)}{grid&&<gridHelper args={[extent*2,40,'#c3ced1','#dbe3e5']} position={[0,-0.06,0]}/>} {axes&&<axesHelper args={[extent*0.3]}/>}<OrbitControls makeDefault target={cameraTarget} minDistance={0.1} maxDistance={extent*5}/><CameraFocus boxes={boxes}/>{!clean&&<Measurement3D extent={extent}/>}{labels&&<ObjectLabelProjector boxes={labelBoxes} selected={selected} nodes={labelNodes}/>}</Suspense></Canvas>{labels&&<ObjectLabelOverlay boxes={labelBoxes} selected={selected} nodes={labelNodes}/>}</div></CanvasBoundary>;
}


