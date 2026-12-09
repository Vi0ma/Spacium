import {useSpaceUI} from './ui';
import {useEffect,useState} from 'react';
import type {Space} from '../types';
import {useEditor} from '../store';
import {SpaceBuilder} from './SpaceBuilder';
import {spaceErrors} from './model';
export function StudioSpace({space,readOnly}:{space:Space;readOnly:boolean}){
 const ui=useSpaceUI();
 const [draft,setDraft]=useState(space),[open,setOpen]=useState(false);
 useEffect(()=>{if(ui.serial){setOpen(true);setDraft(space);}},[ui.serial]);
 useEffect(()=>{setDraft(space);},[space]);
 return <div className="studio-space-controls"><details className="panel studio-space" open={open} onToggle={e=>setOpen(e.currentTarget.open)}><summary title="Edit floorplan, obstacles and zones">Space Builder</summary>{open&&<><SpaceBuilder key={ui.serial} initialSelection={ui.selected} space={draft} onChange={setDraft} readOnly={readOnly}/><div className="form-actions"><button disabled={readOnly||!!spaceErrors(draft).length||draft===space} onClick={()=>{useEditor.getState().patch({space:draft});setOpen(false);}}>Apply space edits</button><button onClick={()=>{setDraft(space);setOpen(false);}}>Cancel space edits</button></div><p className="muted">Apply is one editor history action. It may make inventory invalid; saving stays blocked until placements are repaired. Save project persists the applied space.</p></>}</details><button type="button" className="space-visibility" aria-pressed={ui.zones} onClick={ui.toggle}>{ui.zones?'Hide zones':'Show zones'}</button></div>;
}
