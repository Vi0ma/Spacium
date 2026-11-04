import {useEffect,useRef} from 'react';
import {useThree,type ThreeEvent} from '@react-three/fiber';
import {Plane,Raycaster,Vector2,Vector3} from 'three';
import type {OrbitControls as Controls} from 'three-stdlib';
import type {Box} from '../types';
import {useEditor} from '../store';
import {useTools} from './editorTools';
import {isBox} from '../shapes/geometry';
import {snapPosition} from './snapping';
import {cancelInteraction,registerInteraction} from './interaction';
import {gestureFrame} from './gestureFrame';
/** Native capture handles release outside hit meshes. Every listener is scoped to one gesture. */
export function useDirectDrag(box:Box,enabled:boolean,dragging:{current:boolean}){
  const {camera,gl,controls}=useThree(),cleanup=useRef<null|(()=>void)>(null);
  const mode=useTools(s=>s.mode),active=useEditor(s=>s.drag?.object.id===box.id);
  useEffect(()=>()=>cleanup.current?.(),[]);
  useEffect(()=>{if(!enabled||mode!=='direct'||!active)cleanup.current?.();},[enabled,mode,active]);
  return (event:ThreeEvent<PointerEvent>)=>{
    if(!enabled||box.locked||box.unplaced||event.button!==0||useTools.getState().mode!=='direct')return;
    event.stopPropagation();cancelInteraction();cleanup.current?.();
    const canvas=gl.domElement,orbit=controls as Controls|undefined,previous=orbit?.enabled;
    const vertical=useTools.getState().plane==='vertical'&&isBox(box)&&!box.furniture&&!box.fragile;
    const horizontal=camera.getWorldDirection(new Vector3()).setY(0);
    if(vertical&&horizontal.lengthSq()<.0025){useEditor.setState({notice:'Vertical dragging needs an oblique 3D view. Orbit the camera or use numeric Y / XYZ controls.'});return;}
    const normal=vertical?horizontal.normalize():new Vector3(0,1,0);
    const plane=new Plane().setFromNormalAndCoplanarPoint(normal,new Vector3(event.point.x,box.position.y/1000,event.point.z));
    const anchor=event.ray.intersectPlane(plane,new Vector3());if(!anchor)return;
    const start={x:event.clientX,y:event.clientY},ray=new Raycaster(),pointer=new Vector2(),hit=new Vector3(),id=event.pointerId;
    let moved=false,finished=false,releaseCancel=()=>{};
    const queue=gestureFrame<ReturnType<typeof snapPosition>>(result=>{if(useEditor.getState().drag?.object.id!==box.id)return;useTools.getState().set({guides:result.guides});useEditor.getState().previewPosition(result.position);});
    useEditor.getState().beginDrag(box.id);dragging.current=true;if(orbit){orbit.saveState();orbit.enabled=false;}
    const finish=(cancel:boolean)=>{
      if(finished)return;finished=true;
      releaseCancel();
      if(cancel)queue.cancel();else queue.flush();
      window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancelGesture);window.removeEventListener('blur',cancelGesture);window.removeEventListener('keydown',key);
      canvas.removeEventListener('lostpointercapture',cancelGesture);
      if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
      useEditor.getState().endDrag(cancel||!moved);
      useTools.getState().set({guides:[]});
      if(orbit){if(cancel)orbit.reset();orbit.enabled=previous??true;}
      if(!moved)dragging.current=false;else requestAnimationFrame(()=>{dragging.current=false;});cleanup.current=null;
    };
    const move=(e:PointerEvent)=>{
      if(e.pointerId!==id)return;const rect=canvas.getBoundingClientRect();
      if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom){finish(true);return;}
      if(!moved&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<3)return;moved=true;
      pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);
      if(!ray.ray.intersectPlane(plane,hit))return;
      const project=useEditor.getState().project;if(!project)return;
      const raw=vertical?{...box.position,y:box.position.y+(hit.y-anchor.y)*1000}:{x:box.position.x+(hit.x-anchor.x)*1000,y:box.position.y,z:box.position.z+(hit.z-anchor.z)*1000};
      const snapped=snapPosition(project.space,box,raw,project.objects,useTools.getState().snap,vertical?['y']:['x','z']);
      queue.push(snapped);
    };
    const up=(e:PointerEvent)=>{if(e.pointerId===id)finish(false);},cancelGesture=()=>finish(true),key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();finish(true);}};
    cleanup.current=cancelGesture;releaseCancel=registerInteraction(cancelGesture);canvas.setPointerCapture(id);
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',cancelGesture);window.addEventListener('blur',cancelGesture);window.addEventListener('keydown',key);
    canvas.addEventListener('lostpointercapture',cancelGesture);
  };
}
