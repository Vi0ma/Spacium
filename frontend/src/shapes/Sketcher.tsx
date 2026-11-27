import {useId,useLayoutEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react';
import {NumberField} from '../components';
import {MAX_VERTICES,normalizeVertices,type Vertex,type GeometryDefinition} from './geometry';
import {fitSketchViewport,type SketchViewport} from './sketchViewport';
type Polygon=Extract<GeometryDefinition,{type:'PRISM'|'EXTRUDED_POLYGON'}>;
type Snapshot={vertices:Vertex[];closed:boolean};
type Reference={width:number;height:number;content:ReactNode;points?:Vertex[];onPick?:(point:Vertex)=>void};
export function Sketcher({value,onChange,readOnly=false,normalizeOnClose=true,reference}:{reference?:Reference;normalizeOnClose?:boolean;value:Polygon;onChange:(v:Polygon)=>void;readOnly?:boolean}){
  const svg=useRef<SVGSVGElement>(null),current=useRef(value);current.current=value;
  const [past,setPast]=useState<Snapshot[]>([]),[future,setFuture]=useState<Snapshot[]>([]),[selected,setSelected]=useState<number|null>(null);
  const [snap,setSnap]=useState(!reference),[step,setStep]=useState(100),[extent,setExtent]=useState(2000),[limit,setLimit]=useState(reference?MAX_VERTICES:64);
  const drag=useRef<{index:number;before:Snapshot}|null>(null),pattern=useId().replaceAll(':','');
  const [viewportSize,setViewportSize]=useState({width:400,height:350}),[gestureView,setGestureView]=useState<SketchViewport|null>(null);
  useLayoutEffect(()=>{
    const element=svg.current;if(!element)return;
    const measure=()=>setViewportSize({width:element.clientWidth||400,height:element.clientHeight||350});
    measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
  },[]);
  const [navigation,setNavigation]=useState({zoom:1,x:0,z:0}),[panning,setPanning]=useState(false);
  const pan=useRef<{x:number;y:number;start:typeof navigation;scale:number}|null>(null);
  const fit=reference
    ?fitSketchViewport([{x:0,z:0},{x:reference.width,z:reference.height}],extent,viewportSize.width,viewportSize.height,true)
    :fitSketchViewport(value.vertices,extent,viewportSize.width,viewportSize.height,value.closed);
  const width=fit.width/navigation.zoom,height=fit.height/navigation.zoom;
  const view=gestureView||{x:fit.x+(fit.width-width)/2+navigation.x,z:fit.z+(fit.height-height)/2+navigation.z,
    width,height,unitsPerPixel:fit.unitsPerPixel/navigation.zoom},pixel=view.unitsPerPixel;
  const resetView=()=>setNavigation({zoom:1,x:0,z:0});
  const zoom=(factor:number)=>setNavigation(v=>({...v,zoom:Math.max(0.5,Math.min(16,v.zoom*factor))}));
  const snapshot=():Snapshot=>structuredClone({vertices:current.current.vertices,closed:current.current.closed});
  function update(next:Snapshot){const v={...current.current,...next};current.current=v;onChange(v);}
  function commit(next:Snapshot){if(readOnly)return;const before=snapshot();setPast(p=>[...p.slice(-49),before]);setFuture([]);update(next);}
  function close(){if(current.current.vertices.length>=3)commit({vertices:normalizeOnClose?normalizeVertices(current.current.vertices):current.current.vertices,closed:true});}
  function undo(){const previous=past.at(-1);if(!previous||readOnly)return;const before=snapshot();setFuture(f=>[...f,before]);setPast(p=>p.slice(0,-1));update(previous);setSelected(null);}
  function redo(){const next=future.at(-1);if(!next||readOnly)return;const before=snapshot();setPast(p=>[...p,before]);setFuture(f=>f.slice(0,-1));update(next);setSelected(null);}
  function position(e:PointerEvent){const point=svg.current!.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(svg.current!.getScreenCTM()!.inverse());if(reference)return {x:Math.max(0,Math.min(reference.width,p.x)),z:Math.max(0,Math.min(reference.height,p.y))};const bounds=drag.current?.before.vertices||[];const maxX=Math.max(extent,...bounds.map(v=>v.x)),maxZ=Math.max(extent,...bounds.map(v=>v.z));return {x:Math.max(0,Math.min(maxX,Math.round(snap?Math.round(p.x/step)*step:p.x))),z:Math.max(0,Math.min(maxZ,Math.round(snap?Math.round(p.y/step)*step:p.y)))};}
  function remove(){if(selected===null||readOnly)return;commit({vertices:value.vertices.filter((_,i)=>i!==selected),closed:value.closed});setSelected(null);}
  return <section className="sketcher" aria-label="Polygon sketcher">{reference&&<div className="sketch-actions">
    <button type="button" onClick={()=>zoom(1.5)}>Zoom in</button>
    <button type="button" onClick={()=>zoom(1/1.5)}>Zoom out</button>
    <button type="button" aria-pressed={panning} onClick={()=>setPanning(v=>!v)}>Pan</button>
    <button type="button" onClick={resetView}>Fit plan</button>
  </div>}
  {(!reference||!readOnly)&&<div className="sketch-actions">{!reference&&<button type="button" onClick={()=>{setExtent(Math.max(100,...value.vertices.flatMap(v=>[v.x,v.z])));setGestureView(null);}}>Fit contour</button>}<button type="button" disabled={readOnly} onClick={()=>{commit({vertices:[],closed:false});setSelected(null);}}>New contour</button><button type="button" disabled={readOnly||value.closed||value.vertices.length<3} onClick={close}>Close polygon</button><button type="button" disabled={readOnly||!value.closed} onClick={()=>commit({...snapshot(),closed:false})}>Reopen contour</button><button type="button" disabled={readOnly||!past.length} onClick={undo}>Undo sketch</button><button type="button" disabled={readOnly||!future.length} onClick={redo}>Redo sketch</button><button type="button" disabled={readOnly||selected===null} onClick={remove}>Delete vertex</button></div>}
    {!reference&&<div className="sketch-options"><label><input aria-label="Snap to grid" type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Snap to grid</label><NumberField label="Grid step" value={step} min={1} max={100000} onChange={n=>setStep(Math.max(1,n))}/><NumberField label="Grid extent" value={extent} min={100} max={1000000} onChange={n=>setExtent(Math.max(100,n))}/><NumberField label="Vertex limit" unit="vertices" value={limit} min={3} max={MAX_VERTICES} onChange={n=>setLimit(Math.max(3,Math.min(MAX_VERTICES,n)))}/></div>}
    <svg ref={svg} className={panning?"sketch-grid plan-panning":"sketch-grid"} role="img" aria-label="Polygon sketch grid" tabIndex={0} viewBox={`${view.x} ${view.z} ${view.width} ${view.height}`} onKeyDown={e=>{if(e.key==='Delete'){e.preventDefault();remove();}}}
      onPointerDown={e=>{
        if(e.button!==0)return;
        if(panning){pan.current={x:e.clientX,y:e.clientY,start:navigation,scale:pixel};e.currentTarget.setPointerCapture(e.pointerId);return;}
        if(reference?.onPick){reference.onPick(position(e));return;}
        if(readOnly||value.closed||value.vertices.length>=limit)return;commit({vertices:[...value.vertices,position(e)],closed:false});setSelected(value.vertices.length);}}
      onPointerMove={e=>{const panned=pan.current;if(panned){
        setNavigation({...panned.start,x:panned.start.x-(e.clientX-panned.x)*panned.scale,z:panned.start.z-(e.clientY-panned.y)*panned.scale});return;
      }if(!drag.current||readOnly)return;const p=position(e),vertices=current.current.vertices.map((v,i)=>i===drag.current!.index?p:v);update({vertices,closed:current.current.closed});}}
      onPointerUp={()=>{pan.current=null;if(!drag.current)return;const before=drag.current.before;drag.current=null;setGestureView(null);setPast(p=>[...p.slice(-49),before]);setFuture([]);if(current.current.closed)update({vertices:normalizeOnClose?normalizeVertices(current.current.vertices):current.current.vertices,closed:true});}}
      onLostPointerCapture={()=>{pan.current=null;}}
      onPointerCancel={()=>{pan.current=null;if(drag.current){update(drag.current.before);drag.current=null;setGestureView(null);}}}>
      {reference?<g pointerEvents="none">{reference.content}</g>:<><defs><pattern id={pattern} x={0} y={0} width={step} height={step} patternUnits="userSpaceOnUse"><path d={`M ${step} 0 L 0 0 0 ${step}`} fill="none" stroke="#cbdedf" strokeWidth={pixel}/></pattern></defs><rect x={view.x} y={view.z} width={view.width} height={view.height} fill={`url(#${pattern})`}/></>}
      {value.closed?<polygon points={value.vertices.map(p=>`${p.x},${p.z}`).join(' ')} fill="#18a69b22" stroke="#12897f" strokeWidth={pixel*1.5}/>:<polyline points={value.vertices.map(p=>`${p.x},${p.z}`).join(' ')} fill="none" stroke="#12897f" strokeWidth={pixel*1.5}/>}
      {reference?.points?.length===2&&<polyline points={reference.points.map(p=>`${p.x},${p.z}`).join(' ')} stroke="#a35b19" strokeWidth={pixel*2} pointerEvents="none"/>}
      {reference?.points?.map((p,i)=><circle key={i} cx={p.x} cy={p.z} r={pixel*5} fill="#d48832" stroke="white" strokeWidth={pixel} pointerEvents="none"/>)}
      {(!reference||!readOnly)&&value.vertices.map((p,i)=><g key={i}><circle aria-label={'Vertex '+(i+1)} data-vertex={i} cx={p.x} cy={p.z} r={pixel*6} fill={selected===i?'#055b60':'#25a99e'} stroke="white" strokeWidth={pixel*1.5} onPointerDown={e=>{if(panning||reference?.onPick)return;e.stopPropagation();if(readOnly)return;if(!value.closed&&i===0&&value.vertices.length>=3){close();return;}setSelected(i);setGestureView(view);drag.current={index:i,before:snapshot()};e.currentTarget.setPointerCapture(e.pointerId);}}/><text data-vertex-label={i} x={p.x+pixel*10} y={p.z+pixel*4} fontSize={pixel*11} fill="#355d64" pointerEvents="none">{i+1}</text></g>)}
    </svg>
    {!reference&&<><small>{value.vertices.length} / {limit} vertices · {value.closed?'Closed':'Open'} · X →, Z ↓ · Click to draw, drag vertices to edit. Closing normalizes the footprint to its minimum corner.</small>
    <details><summary>Vertex coordinates ({value.vertices.length})</summary><fieldset disabled={readOnly} className="editor-fieldset">{value.vertices.map((p,i)=><div className="vertex-row" key={i}><button type="button" onClick={()=>setSelected(i)} aria-label={'Select vertex '+(i+1)}>{i+1}</button><NumberField label={`Vertex ${i+1} X`} min={0} value={p.x} onChange={x=>commit({vertices:value.vertices.map((v,j)=>j===i?{...v,x}:v),closed:value.closed})}/><NumberField label={`Vertex ${i+1} Z`} min={0} value={p.z} onChange={z=>commit({vertices:value.vertices.map((v,j)=>j===i?{...v,z}:v),closed:value.closed})}/></div>)}<button type="button" disabled={!value.vertices.length} onClick={()=>commit({vertices:normalizeVertices(value.vertices),closed:value.closed})}>Normalize footprint</button></fieldset></details></>}
  </section>;
}
