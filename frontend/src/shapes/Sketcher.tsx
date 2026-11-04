import {useId,useLayoutEffect,useRef,useState,type PointerEvent} from 'react';
import {NumberField} from '../components';
import {MAX_VERTICES,normalizeVertices,type Vertex,type GeometryDefinition} from './geometry';
import {fitSketchViewport,type SketchViewport} from './sketchViewport';
type Polygon=Extract<GeometryDefinition,{type:'PRISM'|'EXTRUDED_POLYGON'}>;
type Snapshot={vertices:Vertex[];closed:boolean};
export function Sketcher({value,onChange,readOnly=false,normalizeOnClose=true}:{normalizeOnClose?:boolean;value:Polygon;onChange:(v:Polygon)=>void;readOnly?:boolean}){
  const svg=useRef<SVGSVGElement>(null),current=useRef(value);current.current=value;
  const [past,setPast]=useState<Snapshot[]>([]),[future,setFuture]=useState<Snapshot[]>([]),[selected,setSelected]=useState<number|null>(null);
  const [snap,setSnap]=useState(true),[step,setStep]=useState(100),[extent,setExtent]=useState(2000),[limit,setLimit]=useState(64);
  const drag=useRef<{index:number;before:Snapshot}|null>(null),pattern=useId().replaceAll(':','');
  const [viewportSize,setViewportSize]=useState({width:400,height:350}),[gestureView,setGestureView]=useState<SketchViewport|null>(null);
  useLayoutEffect(()=>{
    const element=svg.current;if(!element)return;
    const measure=()=>setViewportSize({width:element.clientWidth||400,height:element.clientHeight||350});
    measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();
  },[]);
  const view=gestureView||fitSketchViewport(value.vertices,extent,viewportSize.width,viewportSize.height,value.closed),pixel=view.unitsPerPixel;
  const snapshot=():Snapshot=>structuredClone({vertices:current.current.vertices,closed:current.current.closed});
  function update(next:Snapshot){const v={...current.current,...next};current.current=v;onChange(v);}
  function commit(next:Snapshot){if(readOnly)return;const before=snapshot();setPast(p=>[...p.slice(-49),before]);setFuture([]);update(next);}
  function close(){if(current.current.vertices.length>=3)commit({vertices:normalizeOnClose?normalizeVertices(current.current.vertices):current.current.vertices,closed:true});}
  function undo(){const previous=past.at(-1);if(!previous||readOnly)return;const before=snapshot();setFuture(f=>[...f,before]);setPast(p=>p.slice(0,-1));update(previous);setSelected(null);}
  function redo(){const next=future.at(-1);if(!next||readOnly)return;const before=snapshot();setPast(p=>[...p,before]);setFuture(f=>f.slice(0,-1));update(next);setSelected(null);}
  function position(e:PointerEvent){const point=svg.current!.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(svg.current!.getScreenCTM()!.inverse());const bounds=drag.current?.before.vertices||[];const maxX=Math.max(extent,...bounds.map(v=>v.x)),maxZ=Math.max(extent,...bounds.map(v=>v.z));return {x:Math.max(0,Math.min(maxX,Math.round(snap?Math.round(p.x/step)*step:p.x))),z:Math.max(0,Math.min(maxZ,Math.round(snap?Math.round(p.y/step)*step:p.y)))};}
  function remove(){if(selected===null||readOnly)return;commit({vertices:value.vertices.filter((_,i)=>i!==selected),closed:value.closed});setSelected(null);}
  return <section className="sketcher" aria-label="Polygon sketcher"><div className="sketch-actions"><button type="button" onClick={()=>{setExtent(Math.max(100,...value.vertices.flatMap(v=>[v.x,v.z])));setGestureView(null);}}>Fit contour</button><button type="button" disabled={readOnly} onClick={()=>{commit({vertices:[],closed:false});setSelected(null);}}>New contour</button><button type="button" disabled={readOnly||value.closed||value.vertices.length<3} onClick={close}>Close polygon</button><button type="button" disabled={readOnly||!value.closed} onClick={()=>commit({...snapshot(),closed:false})}>Reopen contour</button><button type="button" disabled={readOnly||!past.length} onClick={undo}>Undo sketch</button><button type="button" disabled={readOnly||!future.length} onClick={redo}>Redo sketch</button><button type="button" disabled={readOnly||selected===null} onClick={remove}>Delete vertex</button></div>
    <div className="sketch-options"><label><input aria-label="Snap to grid" type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Snap to grid</label><NumberField label="Grid step" value={step} min={1} max={100000} onChange={n=>setStep(Math.max(1,n))}/><NumberField label="Grid extent" value={extent} min={100} max={1000000} onChange={n=>setExtent(Math.max(100,n))}/><NumberField label="Vertex limit" unit="vertices" value={limit} min={3} max={MAX_VERTICES} onChange={n=>setLimit(Math.max(3,Math.min(MAX_VERTICES,n)))}/></div>
    <svg ref={svg} className="sketch-grid" role="img" aria-label="Polygon sketch grid" tabIndex={0} viewBox={`${view.x} ${view.z} ${view.width} ${view.height}`} onKeyDown={e=>{if(e.key==='Delete'){e.preventDefault();remove();}}}
      onPointerDown={e=>{if(readOnly||value.closed||value.vertices.length>=limit)return;commit({vertices:[...value.vertices,position(e)],closed:false});setSelected(value.vertices.length);}}
      onPointerMove={e=>{if(!drag.current||readOnly)return;const p=position(e),vertices=current.current.vertices.map((v,i)=>i===drag.current!.index?p:v);update({vertices,closed:current.current.closed});}}
      onPointerUp={()=>{if(!drag.current)return;const before=drag.current.before;drag.current=null;setGestureView(null);setPast(p=>[...p.slice(-49),before]);setFuture([]);if(current.current.closed)update({vertices:normalizeOnClose?normalizeVertices(current.current.vertices):current.current.vertices,closed:true});}}
      onPointerCancel={()=>{if(drag.current){update(drag.current.before);drag.current=null;setGestureView(null);}}}>
      <defs><pattern id={pattern} x={0} y={0} width={step} height={step} patternUnits="userSpaceOnUse"><path d={`M ${step} 0 L 0 0 0 ${step}`} fill="none" stroke="#cbdedf" strokeWidth={pixel}/></pattern></defs><rect x={view.x} y={view.z} width={view.width} height={view.height} fill={`url(#${pattern})`}/>
      {value.closed?<polygon points={value.vertices.map(p=>`${p.x},${p.z}`).join(' ')} fill="#18a69b22" stroke="#12897f" strokeWidth={pixel*1.5}/>:<polyline points={value.vertices.map(p=>`${p.x},${p.z}`).join(' ')} fill="none" stroke="#12897f" strokeWidth={pixel*1.5}/>}
      {value.vertices.map((p,i)=><g key={i}><circle aria-label={'Vertex '+(i+1)} data-vertex={i} cx={p.x} cy={p.z} r={pixel*6} fill={selected===i?'#055b60':'#25a99e'} stroke="white" strokeWidth={pixel*1.5} onPointerDown={e=>{e.stopPropagation();if(readOnly)return;if(!value.closed&&i===0&&value.vertices.length>=3){close();return;}setSelected(i);setGestureView(view);drag.current={index:i,before:snapshot()};e.currentTarget.setPointerCapture(e.pointerId);}}/><text data-vertex-label={i} x={p.x+pixel*10} y={p.z+pixel*4} fontSize={pixel*11} fill="#355d64" pointerEvents="none">{i+1}</text></g>)}
    </svg>
    <small>{value.vertices.length} / {limit} vertices · {value.closed?'Closed':'Open'} · X →, Z ↓ · Click to draw, drag vertices to edit. Closing normalizes the footprint to its minimum corner.</small>
    <details><summary>Vertex coordinates ({value.vertices.length})</summary><fieldset disabled={readOnly} className="editor-fieldset">{value.vertices.map((p,i)=><div className="vertex-row" key={i}><button type="button" onClick={()=>setSelected(i)} aria-label={'Select vertex '+(i+1)}>{i+1}</button><NumberField label={`Vertex ${i+1} X`} min={0} value={p.x} onChange={x=>commit({vertices:value.vertices.map((v,j)=>j===i?{...v,x}:v),closed:value.closed})}/><NumberField label={`Vertex ${i+1} Z`} min={0} value={p.z} onChange={z=>commit({vertices:value.vertices.map((v,j)=>j===i?{...v,z}:v),closed:value.closed})}/></div>)}<button type="button" disabled={!value.vertices.length} onClick={()=>commit({vertices:normalizeVertices(value.vertices),closed:value.closed})}>Normalize footprint</button></fieldset></details>
  </section>;
}
