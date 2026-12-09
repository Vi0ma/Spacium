import {useEffect,useState} from 'react';
import type {Box} from '../types';
import {useEditor} from '../store';
import {useTools} from './editorTools';
import {yaw,rotationPatch} from './rotation';
export function OrientationControls({box,readOnly}:{box:Box;readOnly:boolean}){
 const t=useTools(),drag=useEditor(s=>s.drag),live=drag?.object.id===box.id?{...box,rotationYDegrees:drag.rotationYDegrees}:box,angle=yaw(live),[text,setText]=useState(String(angle));
 useEffect(()=>setText(String(Number(angle.toFixed(6)))),[angle,box.id]);
 const apply=(n:number)=>{if(Number.isFinite(n)&&!readOnly&&!box.locked)useEditor.getState().updateBox(box.id,rotationPatch(box,n));};
 const commit=()=>{if(text.trim()&&Number.isFinite(Number(text)))apply(Number(text));else setText(String(angle));};
 return <fieldset className="editor-fieldset inspector-orientation" disabled={readOnly||box.locked||!!drag}><legend>Orientation</legend>
  <label className="field">Rotation Y (degrees)<input aria-label="Rotation Y degrees" type="number" step="any" value={text} onChange={e=>setText(e.target.value)} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter'){commit();e.currentTarget.blur();}}}/></label>
  <div className="tool-group"><button type="button" onClick={()=>apply(angle-90)}>Rotate −90°</button><button type="button" onClick={()=>apply(angle+90)}>Rotate +90°</button><button type="button" onClick={()=>apply(0)}>Reset to 0°</button></div>
  <div className="rotation-precision"><label><input type="checkbox" aria-label="Snap rotation" checked={t.rotationSnap} onChange={e=>t.set({rotationSnap:e.target.checked})}/> Snap rotation</label>
  <label className="field">Snap interval<select aria-label="Rotation snap interval" value={t.rotationStep} onChange={e=>t.set({rotationStep:Number(e.target.value)})}>{[1,5,15,30,45,90].map(n=><option key={n} value={n}>{n}°</option>)}</select></label>
  </div>
  <output aria-label="Current rotation">{Number(angle.toFixed(3))}°</output>
 </fieldset>;
}
