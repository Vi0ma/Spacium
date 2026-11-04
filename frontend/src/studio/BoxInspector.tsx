import {FurnitureInspector} from '../furniture/FurnitureInspector';
import {NumberField,SizeFields} from '../components';
import {useLayoutEffect,useRef} from 'react';
import {supportingObject} from '../geometry';
import {useEditor} from '../store';
import {orientations, type Box, type Project} from '../types';
import {geometryType,objectErrors,placementStatus} from './scene';
import {definitionFor,isBox} from '../shapes/geometry';
import {GeometryFields} from '../shapes/GeometryFields';

/** Shape-specific editing boundary; only the existing rectangular model is enabled. */
export function BoxInspector({box,project,readOnly}:{box:Box;project:Project;readOnly:boolean}) {
  const section=useRef<HTMLElement>(null);
  useLayoutEffect(()=>{
    const sidebar=section.current?.closest('.studio-right');
    if(sidebar&&section.current)sidebar.scrollTop+=section.current.getBoundingClientRect().top-sidebar.getBoundingClientRect().top;
  },[box.id]);
  const update=useEditor(s=>s.updateBox),descriptor=geometryType(box),errors=objectErrors(box,project.space,project.objects);
  const support=supportingObject(box,project.objects),children=project.objects.filter(b=>supportingObject(b,project.objects)?.id===box.id);
  return <section ref={section} className="detailed-inspector" aria-label="Detailed object inspector">
    <h4>Detailed inspector · {box.name}</h4><button className="inspector-back" onClick={()=>{const sidebar=section.current?.closest('.studio-right');if(sidebar)sidebar.scrollTop=0;useEditor.setState({inspectorOpen:false});}}>Back to quick properties</button><dl className="inspector-facts"><dt>Individual reference</dt><dd>{box.instanceReference||'Not assigned'}</dd><dt>Description / notes</dt><dd className="identity-notes">{box.description||'No notes'}</dd><dt>Geometry type</dt><dd>{descriptor.label}</dd><dt>{box.furniture?'Collision proxy volume':'Volume'}</dt><dd>{(descriptor.volume(box)/1e9).toLocaleString(undefined,{maximumFractionDigits:6})} m³</dd><dt>Placement</dt><dd>{placementStatus(box,project.objects)}</dd><dt>Supporting object</dt><dd>{box.unplaced?'Not placed':box.position.y===0?'Floor':support?.name||'None — unsupported'}</dd><dt>Objects supported</dt><dd>{children.length?children.map(b=>b.name).join(', '):'None'}</dd></dl>
    {box.furniture?<FurnitureInspector box={box} readOnly={readOnly}/>:<fieldset className="editor-fieldset" disabled={readOnly}>
      <label className="field">SKU / reference<input value={box.sku} maxLength={80} onChange={e=>update(box.id,{sku:e.target.value})}/></label>
      <fieldset className="editor-fieldset" disabled={!!box.locked}>{isBox(box)?<SizeFields size={box.size} onChange={size=>update(box.id,{size})}/>:<GeometryFields value={definitionFor(box)} onChange={geometry=>update(box.id,{geometry})} sketch={false} readOnly={readOnly||!!box.locked}/>}</fieldset>
      {!isBox(box)&&<p className="muted">Floor-only, non-stackable; upright XYZ / yaw ZYX. Polygon collisions use actual footprints; cylinders use a conservative 64-sided footprint. Mixed-shape packing is supported.</p>}
      <label className="field">Object color<input type="color" value={box.appearance?.color||'#dba968'} onChange={e=>update(box.id,{appearance:{color:e.target.value,finish:box.appearance?.finish||'MATTE'}})}/></label>
      <label className="field">Material finish<select aria-label="Material finish" value={box.appearance?.finish||'MATTE'} onChange={e=>update(box.id,{appearance:{color:box.appearance?.color||'#dba968',finish:e.target.value as 'MATTE'|'GLOSS'}})}><option value="MATTE">Matte</option><option value="GLOSS">Gloss</option></select></label>
      <NumberField label="Object weight" unit="g" max={1e9} value={box.weightGrams} onChange={weightGrams=>update(box.id,{weightGrams})}/>
      <fieldset className="orientation-options" disabled={!!box.locked}><legend>Allowed orientations</legend>{orientations.filter(o=>isBox(box)||o==='XYZ'||o==='ZYX').map(o=><label key={o}><input type="checkbox" aria-label={'Allow '+o} checked={box.allowedOrientations.includes(o)} onChange={e=>{const allowed=orientations.filter(v=>v===o?e.target.checked:box.allowedOrientations.includes(v));if(allowed.length)update(box.id,{allowedOrientations:allowed,orientation:allowed.includes(box.orientation)?box.orientation:allowed[0]});}}/>{o}</label>)}</fieldset>
      <label className="lock-field"><input type="checkbox" aria-label="Stackable" disabled={!isBox(box)} checked={box.stackable} onChange={e=>update(box.id,{stackable:e.target.checked})}/> Stackable</label>
      <label className="lock-field"><input type="checkbox" aria-label="Fragile" checked={box.fragile} onChange={e=>update(box.id,{fragile:e.target.checked})}/> Fragile</label>
      <label className="lock-field"><input type="checkbox" aria-label="Placed in space" disabled={!!box.locked} checked={!box.unplaced} onChange={e=>update(box.id,{unplaced:!e.target.checked})}/> Placed in space</label>
    </fieldset>}
    <div className={'inspector-validity '+(errors.length?'invalid':'valid')} role="status"><strong>{errors.length?'Object geometry invalid':box.unplaced?'Inventory valid — not placed':'Object geometry checks passed'}</strong>{errors.length>0&&<ul>{errors.map((error,i)=><li key={i}>{error}</li>)}</ul>}<small>Project-wide weight/capacity checks appear below the viewport. Support is geometric, not a physical stability guarantee.</small></div>
    <small className="object-id">ID: {box.id}</small>
  </section>;
}
