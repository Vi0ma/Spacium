import {yaw,snappedAngle} from './rotation';
import {useSpaceUI} from '../spaces/ui';
import {obstacleBox} from '../spaces/model';
import {useEffect,useRef,useState,useCallback,memo,type DragEvent as ReactDragEvent,type PointerEvent as ReactPointerEvent} from 'react';
import type {Box,Space} from '../types';
import {useEditor} from '../store';
import {oriented} from '../geometry';
import {definitionFor,shapeErrors} from '../shapes/geometry';
import {footprint} from '../shapes/footprints';
import {useMeasurement,measuredDistance,displayDistance} from './measurement';
import {useTools} from './editorTools';
import {snapPosition} from './snapping';
import {placementIssues} from './placement';
import {useCatalogDrag} from './catalogDrag';
import {cancelInteraction,registerInteraction} from './interaction';
import {gestureFrame} from './gestureFrame';
type Frame={x:number;z:number;width:number;depth:number};
type Gesture={pointer:number;kind:'pan'|'object'|'rotate';start:{x:number;z:number};client:{x:number;y:number};frame:Frame;scale:number;box?:Box;moved:boolean};
const fit=(space:Space):Frame=>{const p=Math.max(space.size.width,space.size.depth)*.06;return {x:-p,z:-p,width:space.size.width+p*2,depth:space.size.depth+p*2};};
export function TopView({space,boxes,invalidIds,readOnly,labels,grid,reset,clean=false}:{space:Space;boxes:Box[];invalidIds:Set<string>;readOnly:boolean;labels:boolean;grid:boolean;reset:number;clean?:boolean}){
 const spaceUI=useSpaceUI();
 const svg=useRef<SVGSVGElement>(null),gesture=useRef<Gesture|null>(null),[frame,setFrame]=useState(()=>fit(space)),[level,setLevel]=useState('all'),[pan,setPan]=useState(false);
 const [pixels,setPixels]=useState({width:500,height:600});
 const releaseCancel=useRef<null|(()=>void)>(null);
 const rotationQueue=useRef<ReturnType<typeof gestureFrame<number>>|null>(null);
 const poseQueue=useRef<ReturnType<typeof gestureFrame<ReturnType<typeof snapPosition>>>|null>(null);
 useEffect(()=>{const element=svg.current;if(!element)return;const measure=()=>{const r=element.getBoundingClientRect();setPixels({width:r.width,height:r.height});};measure();const observer=new ResizeObserver(measure);observer.observe(element);return()=>observer.disconnect();},[]);
 const measurement=useMeasurement(),tools=useTools(),selected=useEditor(s=>s.selected),hidden=useEditor(s=>s.hiddenIds),focus=useEditor(s=>s.focusRequest),catalog=useCatalogDrag();
 useEffect(()=>{setFrame(fit(space));setLevel('all');},[space.size.width,space.size.depth,reset]);
 useEffect(()=>{const box=boxes.find(b=>b.id===selected);if(box)setLevel(current=>current!=='all'&&current!==String(box.position.y)?String(box.position.y):current);},[selected]);
 useEffect(()=>{const box=boxes.find(b=>b.id===focus?.id);if(!box)return;setLevel(current=>current==='all'?current:String(box.position.y));const s=oriented(box.size,box.orientation),margin=Math.max(s.width,s.depth)*.6;setFrame({x:box.position.x-margin,z:box.position.z-margin,width:s.width+margin*2,depth:s.depth+margin*2});},[focus]);
 const point=(e:{clientX:number;clientY:number})=>{const element=svg.current,matrix=element?.getScreenCTM();if(!element||!matrix)return null;const p=element.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(matrix.inverse());return {x:q.x,z:q.y};};
 const finish=(cancel=false)=>{
  const g=gesture.current;if(!g)return;gesture.current=null;releaseCancel.current?.();releaseCancel.current=null;
  if(cancel){poseQueue.current?.cancel();rotationQueue.current?.cancel();}else{poseQueue.current?.flush();rotationQueue.current?.flush();}poseQueue.current=null;rotationQueue.current=null;
  if(svg.current?.hasPointerCapture(g.pointer))svg.current.releasePointerCapture(g.pointer);
  if(g.kind==='object'||g.kind==='rotate')useEditor.getState().endDrag(cancel||!g.moved);
  else if(cancel)setFrame(g.frame);
  useTools.getState().set({guides:[]});
 };
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')finish(true);},blur=()=>finish(true);window.addEventListener('keydown',key);window.addEventListener('blur',blur);return()=>{finish(true);window.removeEventListener('keydown',key);window.removeEventListener('blur',blur);};},[]);
 useEffect(()=>{const element=svg.current;if(!element)return;const wheel=(e:WheelEvent)=>{e.preventDefault();if(gesture.current)return;const p=point(e);if(!p)return;const factor=e.deltaY>0?1.15:1/1.15;setFrame(old=>{const width=old.width*factor;if(width<10||width>Math.max(space.size.width,space.size.depth)*20)return old;return {x:p.x+(old.x-p.x)*factor,z:p.z+(old.z-p.z)*factor,width,depth:old.depth*factor};});};element.addEventListener('wheel',wheel,{passive:false});return()=>element.removeEventListener('wheel',wheel);},[space.size.width,space.size.depth]);
 const begin=(event:ReactPointerEvent<SVGElement>,box?:Box)=>{
  if(event.button!==0&&event.button!==1)return;
  const p=point(event);if(!p)return;
  if(tools.mode==='measure'){event.stopPropagation();useMeasurement.getState().mark({x:p.x,y:0,z:p.z},'2d');return;}
  cancelInteraction();
  if(box&&!pan&&event.button===0){event.stopPropagation();useEditor.getState().select(box.id);if(readOnly||box.locked||box.unplaced||!(tools.mode==='direct'||tools.mode==='rotate'&&box.furniture))return;useEditor.getState().beginDrag(box.id);if(tools.mode==='rotate')rotationQueue.current=gestureFrame<number>(angle=>useEditor.getState().previewRotation(angle));poseQueue.current=gestureFrame<ReturnType<typeof snapPosition>>(result=>{useTools.getState().set({guides:result.guides});useEditor.getState().previewPosition(result.position);});}
  else box=undefined;
  gesture.current={pointer:event.pointerId,kind:box?(tools.mode==='rotate'?'rotate':'object'):'pan',start:p,client:{x:event.clientX,y:event.clientY},frame,scale:svg.current?.getScreenCTM()?.a||1,box,moved:false};releaseCancel.current=registerInteraction(()=>finish(true));svg.current?.setPointerCapture(event.pointerId);event.preventDefault();
 };
 const beginRef=useRef(begin);beginRef.current=begin;
 const stableBegin=useCallback((e:ReactPointerEvent<SVGElement>,b:Box)=>beginRef.current(e,b),[]);
 const move=(event:ReactPointerEvent<SVGSVGElement>)=>{
  const g=gesture.current;if(!g||g.pointer!==event.pointerId)return;
  const rect=svg.current!.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom){finish(true);return;}
  if(!g.moved&&Math.hypot(event.clientX-g.client.x,event.clientY-g.client.y)<3)return;g.moved=true;
  if(g.kind==='pan'){setFrame({...g.frame,x:g.frame.x-(event.clientX-g.client.x)/g.scale,z:g.frame.z-(event.clientY-g.client.y)/g.scale});return;}
  if(!g.box)return;
  if(g.kind==='rotate'){
   const p=point(event);if(!p)return;const s=oriented(g.box.size,g.box.orientation),cx=g.box.position.x+s.width/2,cz=g.box.position.z+s.depth/2;
   const delta=(Math.atan2(g.start.z-cz,g.start.x-cx)-Math.atan2(p.z-cz,p.x-cx))*180/Math.PI;
   rotationQueue.current?.push(snappedAngle(yaw(g.box)+delta,tools.rotationSnap,tools.rotationStep));return;
  }
  const raw={x:g.box.position.x+(event.clientX-g.client.x)/g.scale,y:g.box.position.y,z:g.box.position.z+(event.clientY-g.client.y)/g.scale};
  const result=snapPosition(space,g.box,raw,boxes,tools.snap,['x','z']);poseQueue.current?.push(result);
 };
 const proposed=(e:ReactDragEvent)=>{const p=point(e),b=useCatalogDrag.getState().object;if(!p||!b||readOnly)return null;const s=oriented(b.size,b.orientation),result=snapPosition(space,b,{x:p.x-s.width/2,y:0,z:p.z-s.depth/2},boxes,tools.snap,['x','z']),object={...b,position:result.position},errors=placementIssues(space,object,boxes);if((useEditor.getState().project?.objects.length??boxes.length)>=500)errors.push('At most 500 inventory objects are supported');useTools.getState().set({guides:result.guides});return {object,errors};};
 const visible=boxes.filter(b=>!b.unplaced&&!hidden.includes(b.id)&&(level==='all'||String(b.position.y)===level)).sort((a,b)=>a.position.y-b.position.y||a.id.localeCompare(b.id));
 const heights=[...new Set(boxes.map(b=>b.position.y))].sort((a,b)=>a-b),displayStep=Math.max(tools.snap.step,10**Math.floor(Math.log10(Math.max(space.size.width,space.size.depth)/20)));
 const labelSize=9/Math.max(.00001,Math.min(pixels.width/frame.width,pixels.height/frame.depth));
 return <div className="top-view" aria-label="Interactive top view">
  <div className="top-view-controls"><strong>TOP / X-Z</strong><label>Height<select aria-label="Top view height" value={level} onChange={e=>setLevel(e.target.value)}><option value="all">All heights</option>{heights.map(y=><option key={y} value={y}>Y={y} mm ({boxes.filter(b=>b.position.y===y).length})</option>)}</select></label><button aria-label="Pan top view" aria-pressed={pan} className={pan?'active':''} onClick={()=>setPan(!pan)}>Pan</button><button aria-label="Fit top view" onClick={()=>setFrame(fit(space))}>Fit</button></div>
  <svg ref={svg} role="img" aria-label="Top view spatial editor" viewBox={`${frame.x} ${frame.z} ${frame.width} ${frame.depth}`} preserveAspectRatio="xMidYMid meet" onPointerDown={e=>begin(e)} onPointerMove={move} onPointerUp={e=>{const g=gesture.current;if(g?.pointer===e.pointerId){if(g.kind==='pan'&&!g.moved)useEditor.getState().select(null);finish();}}} onPointerCancel={()=>finish(true)} onLostPointerCapture={()=>finish(true)} onContextMenu={e=>e.preventDefault()}
   onDragOver={e=>{const r=proposed(e);if(!r)return;e.preventDefault();e.dataTransfer.dropEffect='copy';catalog.preview(r.object,r.errors);}}
   onDragLeave={e=>{const rect=e.currentTarget.getBoundingClientRect();if(e.clientX<=rect.left||e.clientX>=rect.right||e.clientY<=rect.top||e.clientY>=rect.bottom)catalog.preview(null);}}
   onDrop={e=>{const r=proposed(e);if(!r)return;e.preventDefault();const current=useEditor.getState().project;if(current&&!r.errors.length){useEditor.getState().patch({objects:[...current.objects,r.object]});useEditor.getState().select(r.object.id);}else useEditor.setState({notice:'Drop cancelled: '+r.errors[0]});catalog.clear();}}>
   <defs><pattern id="top-grid" width={displayStep} height={displayStep} patternUnits="userSpaceOnUse"><path d={`M ${displayStep} 0 L 0 0 0 ${displayStep}`} fill="none" stroke="#cbdcde" strokeWidth=".6" vectorEffect="non-scaling-stroke"/></pattern></defs>
   {space.definition?<polygon data-space-floor points={space.definition.footprint.map(p=>`${p.x},${p.z}`).join(' ')} fill={grid?'url(#top-grid)':'#f6fafa'} stroke="#6d969a" strokeWidth="2" vectorEffect="non-scaling-stroke"/>:<rect x="0" y="0" width={space.size.width} height={space.size.depth} fill={grid?'url(#top-grid)':'#f6fafa'} stroke="#6d969a" strokeWidth="2" vectorEffect="non-scaling-stroke"/>}
   {space.definition&&spaceUI.zones&&space.definition.zones.map(z=><g key={z.id} data-space-zone={z.id} onPointerDown={e=>{e.stopPropagation();if(tools.mode==='measure'){const p=point(e);if(p)useMeasurement.getState().mark({x:p.x,y:0,z:p.z},'2d');return;}spaceUI.select(z.id);}}><polygon points={z.footprint.map(p=>`${p.x},${p.z}`).join(' ')} fill={z.color} fillOpacity=".2" stroke={z.color} strokeDasharray={z.type==='NO_PLACEMENT'?'8 4':undefined} strokeWidth="1.5" vectorEffect="non-scaling-stroke"/><title>{z.name} ? {z.type}</title></g>)}
   {space.definition?.obstacles.map(o=><g key={o.id} data-space-obstacle={o.id} onPointerDown={e=>{e.stopPropagation();if(tools.mode==='measure'){const p=point(e);if(p)useMeasurement.getState().mark({x:p.x,y:0,z:p.z},'2d');return;}spaceUI.select(o.id);}}><polygon points={footprint(obstacleBox(o)).map(p=>`${p.x},${p.z}`).join(' ')} fill="#7f9299" stroke="#354d57" strokeWidth="2" vectorEffect="non-scaling-stroke"/><title>{o.name} ? structural obstacle</title></g>)}
   {visible.map(b=><TopObject key={b.id} box={b} selected={b.id===selected} invalid={invalidIds.has(b.id)} labels={labels} labelSize={labelSize} xray={tools.xray} begin={stableBegin} rotate={tools.mode==='rotate'&&!readOnly&&!b.locked&&!!b.furniture}/>)}
   {catalog.ghost&&<TopObject box={catalog.ghost} selected={false} invalid={!!catalog.errors.length} labels={false} xray ghost/>}
   {!clean&&tools.guides.filter(g=>g.axis!=='y').map(g=><line key={g.axis} x1={g.axis==='x'?g.value:0} x2={g.axis==='x'?g.value:space.size.width} y1={g.axis==='z'?g.value:0} y2={g.axis==='z'?g.value:space.size.depth} stroke="#0b9f89" strokeDasharray="6 4" strokeWidth="2" vectorEffect="non-scaling-stroke" pointerEvents="none"/>)}
   {!clean&&measurement.kind==='2d'&&measurement.points.map((p,i)=><circle key={'marker'+i} cx={p.x} cy={p.z} r={Math.max(space.size.width,space.size.depth)*.006} fill="#b444b8" pointerEvents="none"/>)}
   {!clean&&measurement.kind==='2d'&&measurement.points.length===2&&<g pointerEvents="none"><line x1={measurement.points[0].x} y1={measurement.points[0].z} x2={measurement.points[1].x} y2={measurement.points[1].z} stroke="#a33ca7" strokeWidth="2" vectorEffect="non-scaling-stroke"/><text x={(measurement.points[0].x+measurement.points[1].x)/2} y={(measurement.points[0].z+measurement.points[1].z)/2-30} textAnchor="middle" fontSize={Math.max(space.size.width,space.size.depth)*.018} fill="#783181">{displayDistance(measuredDistance(measurement.points,'2d')!,measurement.unit)}</text></g>}
  </svg>
  <small className="top-view-hint">X right / Z down. {tools.mode==='direct'?'Drag footprints; Y stays unchanged.':'Select a footprint; choose Direct Drag to move.'} Wheel to zoom; drag empty space to pan. Filter heights to inspect stacks.</small>
 </div>;
}
const TopObject=memo(function TopObject({box,selected,invalid,labels,labelSize=30,xray,ghost=false,begin,rotate=false}:{box:Box;selected:boolean;invalid:boolean;labels:boolean;labelSize?:number;xray:boolean;ghost?:boolean;rotate?:boolean;begin?:(event:ReactPointerEvent<SVGElement>,box:Box)=>void}){
 const g=definitionFor(box),s=oriented(box.size,box.orientation),p=box.position,valid=!shapeErrors(g).length,points=valid?footprint(box):[{x:p.x,z:p.z},{x:p.x+s.width,z:p.z},{x:p.x+s.width,z:p.z+s.depth},{x:p.x,z:p.z+s.depth}];
 const attrs={fill:invalid?'#e58c85':selected?'#22bab2':box.appearance?.color||'#dba968',fillOpacity:ghost?.45:xray?.28:.8,stroke:invalid?'#ad3832':selected?'#007d77':'#657b7e',strokeWidth:selected?3:1.5,vectorEffect:'non-scaling-stroke' as const};
 const maxCharacters=Math.max(3,Math.min(18,Math.floor(s.width/labelSize*1.6))),identity=box.instanceReference||box.name,text=identity.length>maxCharacters?identity.slice(0,maxCharacters-1)+'…':identity,showLabel=labels&&s.width/labelSize*9>=40;
 return <g data-top-object-id={ghost?undefined:box.id} data-y={p.y} className={'top-footprint'+(selected?' selected':'')} pointerEvents={ghost?'none':undefined} onPointerDown={e=>begin?.(e,box)} onDoubleClick={e=>{e.stopPropagation();if(!ghost&&useTools.getState().mode!=='measure')useEditor.getState().inspect(box.id);}}>
  <title>{box.name} {box.instanceReference||''} / Y={p.y} mm{invalid?' / Invalid placement':''}</title>
  {g.type==='CYLINDER'&&valid&&!box.furniture?<circle cx={p.x+g.radius} cy={p.z+g.radius} r={g.radius} {...attrs}/>:<polygon points={points.map(v=>`${v.x},${v.z}`).join(' ')} {...attrs}/>}
  {selected&&box.furniture&&<g data-rotation-angle={yaw(box)}>
   <line x1={p.x+s.width/2} y1={p.z+s.depth/2} x2={p.x+s.width/2+Math.sin(yaw(box)*Math.PI/180)*s.depth*.6} y2={p.z+s.depth/2+Math.cos(yaw(box)*Math.PI/180)*s.depth*.6} stroke="#086d70" strokeWidth="3" vectorEffect="non-scaling-stroke" pointerEvents="none"/>
   {rotate&&<circle aria-label="Top view rotation handle" cx={p.x+s.width/2} cy={p.z+s.depth/2} r={Math.hypot(s.width,s.depth)/2+labelSize*1.5} fill="none" stroke="#087b86" strokeWidth="9" vectorEffect="non-scaling-stroke" style={{cursor:'grab'}}/>}
   <text x={p.x+s.width/2} y={p.z-labelSize} fontSize={labelSize} textAnchor="middle" fill="#086d70" pointerEvents="none">{Number(yaw(box).toFixed(2))}°</text>
  </g>}
  {(showLabel||selected)&&!ghost&&<text x={p.x+s.width/2} y={p.z+s.depth/2} textAnchor="middle" dominantBaseline="central" fontSize={labelSize} fill="#173b40" pointerEvents="none">{labels?text:''}<tspan x={p.x+s.width/2} dy="1.2em">Y={p.y} mm</tspan></text>}
 </g>;
});
