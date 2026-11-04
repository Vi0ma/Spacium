import {FurnitureVisual} from '../furniture/FurnitureVisual';
import {useEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {Plane,Raycaster,Vector2,Vector3} from 'three';
import {Edges} from '@react-three/drei';
import type {Box,Space} from '../types';
import {useEditor} from '../store';
import {useTools} from './editorTools';
import {useCatalogDrag} from './catalogDrag';
import {placementIssues} from './placement';
import {definitionFor} from '../shapes/geometry';
import {useShapeGeometry} from '../shapes/ShapeMesh';
import {oriented} from '../geometry';
import {snapPosition} from './snapping';
export function CatalogDrop({space,boxes,enabled}:{space:Space;boxes:Box[];enabled:boolean}){
  const {camera,gl}=useThree();
  useEffect(()=>{
    const canvas=gl.domElement,ray=new Raycaster(),pointer=new Vector2(),plane=new Plane(new Vector3(0,1,0),0),point=new Vector3();
    const calculate=(event:DragEvent)=>{
      const original=useCatalogDrag.getState().object;if(!enabled||!original)return null;
      const rect=canvas.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);if(!ray.ray.intersectPlane(plane,point))return null;
      const size=oriented(original.size,original.orientation);
      const snapped=snapPosition(space,original,{x:point.x*1000-size.width/2,y:0,z:point.z*1000-size.depth/2},boxes,useTools.getState().snap,['x','z']);
      useTools.getState().set({guides:snapped.guides});const object={...original,position:snapped.position};
      const errors=placementIssues(space,object,boxes);if((useEditor.getState().project?.objects.length??boxes.length)>=500)errors.push('At most 500 inventory objects are supported');return {object,errors};
    };
    const over=(e:DragEvent)=>{const proposed=calculate(e);if(!proposed)return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='copy';useCatalogDrag.getState().preview(proposed.object,proposed.errors);};
    const leave=()=>{useCatalogDrag.getState().preview(null);useTools.getState().set({guides:[]});};
    const drop=(e:DragEvent)=>{const proposed=calculate(e);if(!proposed)return;e.preventDefault();const current=useEditor.getState().project;if(current&&!proposed.errors.length){useEditor.getState().patch({objects:[...current.objects,proposed.object]});useEditor.getState().select(proposed.object.id);}else useEditor.setState({notice:'Drop cancelled: '+proposed.errors[0]});useCatalogDrag.getState().clear();};
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')useCatalogDrag.getState().clear();};
    canvas.addEventListener('dragover',over);canvas.addEventListener('dragleave',leave);canvas.addEventListener('drop',drop);window.addEventListener('keydown',key);window.addEventListener('blur',leave);
    return()=>{canvas.removeEventListener('dragover',over);canvas.removeEventListener('dragleave',leave);canvas.removeEventListener('drop',drop);window.removeEventListener('keydown',key);window.removeEventListener('blur',leave);};
  },[camera,gl,space,boxes,enabled]);
  const ghost=useCatalogDrag(s=>s.ghost),invalid=useCatalogDrag(s=>s.errors.length>0);
  return ghost?<Ghost box={ghost} invalid={invalid}/>:null;
}
function Ghost({box,invalid}:{box:Box;invalid:boolean}){
  const geometry=useShapeGeometry(definitionFor(box),box.orientation),s=oriented(box.size,box.orientation),p=box.position;
  return <mesh geometry={geometry} position={[(p.x+s.width/2)/1000,(p.y+s.height/2)/1000,(p.z+s.depth/2)/1000]} raycast={()=>{}}><meshStandardMaterial visible={!box.furniture} transparent opacity={.45} depthWrite={false} color={invalid?'#d95959':'#12ae92'}/>{box.furniture&&<FurnitureVisual box={box} invalid={invalid} ghost/>}<Edges color={invalid?'#9d2424':'#087b68'}/></mesh>;
}
