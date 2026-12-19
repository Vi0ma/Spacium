import {useState} from 'react';
import {CircleHelp} from 'lucide-react';
import {Modal} from './Modal';

const metrics={
  'Execution Time':'Time spent in the backend engine. Network and browser work add to the wait.',
  'Volume Utilization':'Share of available volume occupied by placed inventory. Free space can be fragmented or inaccessible.',
  'Placement Rate':'Percentage of objects placed. A 100% placement rate can leave much of the volume empty.',
  'Placed / Unplaced':'Placed objects have positions in the layout. Unplaced objects remain in inventory without a placement.',
  'Generated Candidates':'Potential placement points produced during the search.',
  'Evaluated Candidates':'Placement options the engine examined.',
  'Collision Checks':'Tests for overlap with already placed objects. A check can find no collision.',
  'Search Budget':'Limits on search work. The heuristic cannot guarantee a global optimum. A limited search can miss feasible layouts.'
};
const studio={
  'Select':'Pick an object to inspect it. Drag empty space to orbit in 3D.',
  'Direct Drag':'Drag the object itself along the chosen plane. Top view keeps its height.',
  'Move XYZ':'Move a placed, unlocked object using axis handles.',
  'Rotate':'Turn placed, unlocked furniture around the vertical axis.',
  'Snap':'Align movement to a grid. Use Options to set the increment in mm and control floor and face alignment.',
  'X-Ray':'Make surfaces translucent. Select obscured items in Scene Explorer.',
  'Measurement':'Pick two points to measure their distance. Escape clears the measurement.',
  'Object Labels':'Toggle labels for objects in the viewport.',
  'Reset Camera':'Frame the configured space.',
  'Focus Selected':'Frame a selected object. It must be placed and visible.',
  'Optimize Space':'Preview a layout before saving. Finish dragging first. Editing and optimization require editor access.',
  'Unplaced':'Still in inventory, without a position in the layout.'
};

export function Guide({lab=false}:{lab?:boolean}){
  const [open,setOpen]=useState(false);
  const title=lab?'Metric guide':'Studio help';
  return <>
    <button type="button" aria-label={title} title={title} aria-haspopup="dialog" onClick={()=>setOpen(true)}>
      <CircleHelp size={16}/>{lab&&title}
    </button>
    {open&&<Modal label={title} onClose={()=>setOpen(false)} className="polish-guide">
      <h2>{title}</h2>
      <dl>{Object.entries(lab?metrics:studio).map(([term,detail])=>
        <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>)}</dl>
      <button onClick={()=>setOpen(false)}>Close</button>
    </Modal>}
  </>;
}

export function Metric({label}:{label:string}){
  const key=({'Volume used':'Volume Utilization','Search limited':'Search Budget','Placed':'Placed / Unplaced','Unplaced':'Placed / Unplaced'} as Record<string,string>)[label]??label;
  const hint=Object.entries(metrics).find(([name])=>name.toLowerCase()===key.toLowerCase())?.[1];
  return hint?<span className="metric-tip" tabIndex={0} aria-description={hint}>{label} <CircleHelp size={13}/><span role="tooltip">{hint}</span></span>:<>{label}</>;
}
