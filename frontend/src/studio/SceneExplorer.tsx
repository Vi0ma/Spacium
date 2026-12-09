import {useState} from 'react';
import {ChevronDown, ChevronRight, Eye, EyeOff, Focus, LockKeyhole, Package} from 'lucide-react';
import type {Box} from '../types';
import {useEditor} from '../store';
import {filterObjects, geometryType, placementStatus, supportHierarchy, type PlacementFilter} from './scene';

export function SceneExplorer({boxes}:{boxes:Box[]}) {
  const [collapsed,setCollapsed]=useState(false),[search,setSearch]=useState(''),[filter,setFilter]=useState<PlacementFilter>('all'),[tree,setTree]=useState(false),[folded,setFolded]=useState<string[]>([]);
  const {selected,select,inspect,hiddenIds,toggleVisibility,focus}=useEditor();
  const matching=filterObjects(boxes,search,filter),hierarchy=supportHierarchy(boxes);
  // Filtered results remain flat so a collapsed/nonmatching parent never hides a match.
  const hierarchical=tree&&!search.trim()&&filter==='all';
  function entry(box:Box,depth=0){
    const children=hierarchy.children.get(box.id)||[],open=!folded.includes(box.id),hidden=hiddenIds.includes(box.id);
    const status = placementStatus(box,boxes);
    return <div key={box.id} className="scene-branch" data-object-id={box.id}>
      <div className={'scene-entry '+(selected===box.id?'selected':'')} style={{paddingLeft:8+depth*14}}>
        {hierarchical&&children.length>0&&<button className="scene-icon" aria-label={(open?'Collapse ':'Expand ')+box.name} aria-expanded={open} onClick={()=>setFolded(s=>open?[...s,box.id]:s.filter(id=>id!==box.id))}>{open?<ChevronDown size={13}/>:<ChevronRight size={13}/>}</button>}
        <button className={'object-row '+(selected===box.id?'selected ':'')+(box.unplaced?'unplaced':'')} aria-pressed={selected===box.id} onClick={()=>select(box.id)} onDoubleClick={()=>inspect(box.id)}>
          <Package size={16} aria-hidden="true"/>
          <span className="object-entry-copy">
            <strong>{box.name} {box.locked&&<LockKeyhole size={12} aria-label="Locked"/>}</strong>
            <small className="object-entry-type">{geometryType(box).label} <span>{box.sku}</span></small>
            {box.instanceReference&&<small>Ref. {box.instanceReference}</small>}
            <small className="object-entry-status" data-alert={!!box.unplaced}>{status}{box.fragile?' / Fragile':''}{box.locked?' / Locked':''}{hidden?' / Hidden':''}</small>
            {hierarchical&&hierarchy.parents.has(box.id)&&<small>Supported by {boxes.find(b=>b.id===hierarchy.parents.get(box.id))?.name}</small>}
          </span>
        </button>
        <div className="scene-entry-actions"><button className="scene-icon" aria-label={(hidden?'Show ':'Hide ')+box.name} title="Viewport visibility only" onClick={()=>toggleVisibility(box.id)}>{hidden?<EyeOff size={14}/>:<Eye size={14}/>}</button><button className="scene-icon" aria-label={'Focus '+box.name} disabled={!!box.unplaced||hidden} onClick={()=>focus(box.id)}><Focus size={14}/></button></div>
      </div>
      {hierarchical&&open&&children.map(child=>entry(child,depth+1))}
    </div>;
  }
  return <section className="scene-explorer" aria-label="Scene Explorer">
    <button className="scene-heading" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<ChevronRight size={15}/>:<ChevronDown size={15}/>} Scene Explorer <small>{boxes.length} total · {boxes.filter(b=>!b.unplaced).length} placed</small></button>
    {!collapsed&&<><div className="scene-tools"><input aria-label="Search objects" placeholder="Search name, SKU or reference…" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter objects" value={filter} onChange={e=>setFilter(e.target.value as PlacementFilter)}>{(['all','placed','unplaced','stacked','unsupported','locked','fragile'] as const).map(f=><option key={f} value={f}>{f[0].toUpperCase()+f.slice(1)}</option>)}</select><label><input type="checkbox" checked={tree} onChange={e=>setTree(e.target.checked)}/> Stacking hierarchy</label>{tree&&!hierarchical&&<small>Filtered matches shown as a flat list.</small>}</div>
      <div className="object-list scene-list">{(hierarchical?hierarchy.roots:matching).map(b=>entry(b))}{!matching.length&&<p className="empty">{boxes.length?'No matching objects.':'No objects yet. Add from library.'}</p>}</div>
      <p className="scene-hint">Double-click to inspect. Visibility affects only this viewport, not validation or optimization.</p></>}
  </section>;
}
