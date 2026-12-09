import type {ReactNode} from 'react';
import {OrientationControls} from './OrientationControls';
import {floorArea} from '../spaces/model';
import {useSpaceUI} from '../spaces/ui';
import { Trash2,Copy } from 'lucide-react';
import { NumberField,SpaceFields } from '../components';
import { useEditor } from '../store';
import type { Project } from '../types';
import { BoxInspector } from './BoxInspector';

export function ObjectProperties({project,readOnly,review}:{project:Project;readOnly:boolean;review?:ReactNode}) {
  const {selected,select,patch,updateBox,inspectorOpen,inspect,focus,hiddenIds}=useEditor();
  const box=project.objects.find(b=>b.id===selected);
  const weight=project.objects.filter(b=>!b.unplaced).reduce((sum,b)=>sum+b.weightGrams,0);
  return <aside className="studio-right" aria-label="Inspector">{review}<div className="inspector-content">{box?<>
    <div className="section-title"><h3>Object properties</h3><button disabled={readOnly} aria-label="Duplicate selected object" title="Independent unplaced copy; tracking reference cleared" onClick={()=>useEditor.getState().duplicate()}><Copy size={16}/></button><button className="danger" disabled={readOnly||box.locked} aria-label="Remove selected object" onClick={()=>useEditor.getState().remove()}><Trash2 size={16}/></button></div>
    <div className="inspector-identity">
    <label className="field">Object name<input disabled={readOnly} required maxLength={120} value={box.name} onChange={e=>updateBox(box.id,{name:e.target.value})}/></label>
    <p className="inspector-object-id">{box.sku} · {box.weightGrams/1000} kg{box.unplaced?' · Not placed':''}</p>
    </div>
    <section className="inspector-placement" aria-labelledby="placement-title">
    <label className="lock-field"><input aria-label="Lock object position" type="checkbox" checked={!!box.locked} disabled={readOnly||box.unplaced} onChange={e=>updateBox(box.id,{locked:e.target.checked})}/> Lock position & orientation</label>
    {box.locked&&<p className="muted">This placement stays fixed during optimization. Unlock before moving; unlock and save before removing.</p>}
    <h4 id="placement-title">Position · {box.furniture?'footprint anchor':'minimum corner'} <span className="position-unit">(mm)</span></h4><fieldset className="editor-fieldset" disabled={readOnly||box.locked||box.unplaced}>
      <div className="inspector-coordinates">{(['x','y','z'] as const).map(axis=><NumberField key={axis} label={axis.toUpperCase()} min={0} value={box.position[axis]} onChange={n=>updateBox(box.id,{position:{...box.position,[axis]:n}})}/>)}</div>
      {!box.furniture&&<label className="field">Orientation<select aria-label="Orientation" value={box.orientation} onChange={e=>updateBox(box.id,{orientation:e.target.value as typeof box.orientation})}>{box.allowedOrientations.map(o=><option key={o} value={o}>{box.furniture?(o==='XYZ'?'0 degrees (upright)':'90 degrees about Y'):o}</option>)}</select></label>}
    </fieldset>
    {box.furniture&&<OrientationControls box={box} readOnly={readOnly}/>}
    <p className="muted">{box.furniture?'Drag the rotation ring or enter an exact angle.':'XYZ = width / height / depth. Other values permute these dimensions.'}</p>
    </section>
    <div className="inspector-metadata">
      <h4>Object details</h4>
    <label className="field">Individual reference<input disabled={readOnly} maxLength={80} value={box.instanceReference||''} onChange={e=>updateBox(box.id,{instanceReference:e.target.value})}/></label>
    <label className="field">Description / notes<textarea aria-label="Description / notes" disabled={readOnly} maxLength={2000} rows={3} value={box.description||''} onChange={e=>updateBox(box.id,{description:e.target.value})}/></label>
    </div>
    <p className="muted">{box.stackable?'Can support a fully contained object':'Cannot support other objects'}{box.fragile?' · Fragile: floor only, cannot support cargo':''}</p>
    {box.unplaced&&<button disabled={readOnly} onClick={()=>updateBox(box.id,{unplaced:false})}>Place manually at origin</button>}
    <div className="inspector-actions"><button disabled={!!box.unplaced||hiddenIds.includes(box.id)} onClick={()=>focus(box.id)}>Focus on Object</button><button aria-expanded={inspectorOpen} onClick={()=>inspectorOpen?useEditor.setState({inspectorOpen:false}):inspect(box.id)}>{inspectorOpen?'Close detailed inspector':'Open detailed inspector'}</button></div>
    {inspectorOpen&&<BoxInspector box={box} project={project} readOnly={readOnly}/>}
    <button onClick={()=>select(null)}>Edit space configuration</button>
  </>:<><h3>Space configuration</h3>{project.space.definition?<><p>{project.space.definition.name}</p><p>{project.space.size.width} x {project.space.size.height} x {project.space.size.depth} mm envelope</p><p>Actual floor {(floorArea(project.space)/1e6).toFixed(3)} m^2</p><button onClick={()=>useSpaceUI.getState().select('floor')}>Open Space Builder</button></>:<fieldset className="editor-fieldset" disabled={readOnly}><SpaceFields space={project.space} onChange={space=>patch({space})}/></fieldset>}<p className="muted">Select an object to edit its position and orientation.</p></>}
    <div className="load-summary"><span>Loaded weight</span><strong>{(weight/1000).toLocaleString()} / {(project.space.maxWeightGrams/1000).toLocaleString()} kg</strong><progress max={project.space.maxWeightGrams} value={weight}/></div>
    </div>
  </aside>;
}

