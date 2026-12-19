import {useRendering} from '../furniture/performance';
import {useEffect} from 'react';
import {Move3D,Grid3X3,Tags,RotateCcw,MousePointer2,Hand,Undo2,Redo2,Focus,Scan,Ruler,Rotate3D,Axis3D} from 'lucide-react';
import type {Box} from '../types';
import {isBox} from '../shapes/geometry';
import {useTools,type InteractionMode} from './editorTools';
import {cancelInteraction} from './interaction';
import {useEditor} from '../store';
export function EditorToolbar({readOnly,selected,labels,setLabels,grid,setGrid,axes,setAxes,reset}:{readOnly:boolean;selected?:Box;labels:boolean;setLabels:(v:boolean)=>void;grid:boolean;setGrid:(v:boolean)=>void;axes:boolean;setAxes:(v:boolean)=>void;reset:()=>void}){
  const rendering=useRendering(),t=useTools(),editor=useEditor(),vertical=!!selected&&isBox(selected)&&!selected.furniture&&!selected.fragile&&t.view!=='top';
  useEffect(()=>{if(!vertical&&t.plane==='vertical')t.set({plane:'horizontal'});},[vertical,t.plane,t.set]);
  const mode=(mode:InteractionMode)=>{cancelInteraction();useEditor.getState().endDrag(true);t.set({mode,guides:[]});};
  return <div className="editor-toolbar" aria-label="Spatial editor tools">
    <div className="tool-group" role="group" aria-label="Editing history">
      <button data-tool-tip="Undo" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={readOnly||!!editor.drag||!editor.past.length} onClick={editor.undo}><Undo2 size={16}/></button>
      <button data-tool-tip="Redo" aria-label="Redo" title="Redo (Ctrl+Y / Ctrl+Shift+Z)" disabled={readOnly||!!editor.drag||!editor.future.length} onClick={editor.redo}><Redo2 size={16}/></button>
    </div>
    <div className="tool-group" role="group" aria-label="Selection and manipulation"><span className="tool-caption" aria-hidden="true">Select</span>
      <button aria-description="Select an object or drag empty space to orbit" data-tool-tip="Select an object or drag empty space to orbit" aria-label="Select mode" title="Select; drag empty space to orbit" aria-pressed={t.mode==='select'} className={t.mode==='select'?'active':''} onClick={()=>mode('select')}><MousePointer2 size={16}/></button>
      <button aria-description="Drag the object along the chosen plane" data-tool-tip="Drag the object along the chosen plane" aria-label="Direct Drag mode" title="Direct Drag: move the object mesh" disabled={readOnly} aria-pressed={t.mode==='direct'} className={t.mode==='direct'?'active':''} onClick={()=>mode('direct')}><Hand size={16}/></button>
    </div>
    <div className="tool-group" role="group" aria-label="Transform and rotation"><span className="tool-caption" aria-hidden="true">Transform</span>
      <button aria-description="Move XYZ requires a placed, unlocked object" data-tool-tip="Move XYZ requires a placed, unlocked object" aria-label="Toggle move controls" title={readOnly?'Editing unavailable during preview, saving or view-only access':!selected||selected.locked||selected.unplaced?'Select an unlocked, placed object':'Move along X, Y or Z'} disabled={readOnly||!selected||selected.locked||selected.unplaced} aria-pressed={t.mode==='xyz'} className={t.mode==='xyz'?'active':''} onClick={()=>mode(t.mode==='xyz'?'select':'xyz')}><Move3D size={17}/></button>
      <button aria-description="Rotate unlocked, placed furniture around Y" data-tool-tip="Rotate unlocked, placed furniture around Y" aria-label="Rotate mode" title={readOnly?'Editing unavailable during preview, saving or view-only access':!selected?.furniture||selected.locked||selected.unplaced?'Select unlocked, placed furniture':'Rotate around Y'} disabled={readOnly||!selected?.furniture||selected.locked||selected.unplaced} aria-pressed={t.mode==='rotate'} className={t.mode==='rotate'?'active':''} onClick={()=>mode('rotate')}><Rotate3D size={17}/></button>
    </div>
    <div className="tool-group" role="group" aria-label="Viewport views"><span className="tool-caption" aria-hidden="true">View</span>
      {(['perspective','top','split'] as const).map(view=><button key={view} aria-label={view==='perspective'?'3D Perspective':view==='top'?'2D Top View':'Split View'} title={view==='split'?'Synchronized 2D + 3D':view==='top'?'Interactive X/Z plan':'3D perspective'} aria-pressed={t.view===view} className={t.view===view?'active':''} onClick={()=>{cancelInteraction();useEditor.getState().endDrag(true);t.set({view,mode:view!=='perspective'&&t.mode==='xyz'?(readOnly?'select':'direct'):t.mode,guides:[]});}}>{view==='perspective'?'3D':view==='top'?'2D':'Split'}</button>)}
    </div>
    <div className="tool-group" role="group" aria-label="Snapping">
      <button aria-description="Align moves to the grid increment" data-tool-tip="Align moves to the grid increment" aria-label="Grid snapping" title={`Grid snapping: ${t.snap.grid?'on':'off'}, ${t.snap.step} mm`} aria-pressed={t.snap.grid} className={t.snap.grid?'active':''} onClick={()=>t.set({snap:{...t.snap,grid:!t.snap.grid}})}>Snap</button>
      <details className="tool-options"><summary title="Snapping options">Options</summary><div>
        <label>Grid increment<select aria-label="Grid snapping preset" value={[10,50,100].includes(t.snap.step)?t.snap.step:'custom'} onChange={e=>{t.set({snap:{...t.snap,step:e.target.value==='custom'?25:Number(e.target.value)}});}}><option value="10">10 mm</option><option value="50">50 mm</option><option value="100">100 mm</option><option value="custom">Custom</option></select></label>
        <label>Increment (mm)<input aria-label="Grid increment mm" type="number" min="1" max="1000" value={t.snap.step} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1&&n<=1000)t.set({snap:{...t.snap,step:n}});}}/></label>
        <label><input aria-label="Floor snapping" type="checkbox" checked={t.snap.floor} onChange={e=>t.set({snap:{...t.snap,floor:e.target.checked}})}/> Floor snapping</label>
        <label><input aria-label="Object alignment snapping" type="checkbox" checked={t.snap.align} onChange={e=>t.set({snap:{...t.snap,align:e.target.checked}})}/> Envelope/box face alignment</label>
        <small>20 mm attraction. Custom shapes align by envelope, not exact curved surfaces. Every snap is validated.</small>
        <label>3D drag plane<select title="Top view always preserves Y" aria-label="Direct drag plane" value={t.plane} onChange={e=>t.set({plane:e.target.value as typeof t.plane})}><option value="horizontal">Horizontal X/Z, keep Y</option><option value="vertical" disabled={!vertical}>Vertical Y, eligible boxes</option></select></label>
      </div></details>
    </div>
    <div className="tool-group" role="group" aria-label="Camera and display"><span className="tool-caption" aria-hidden="true">Display</span>
      <button aria-description="See through surfaces" data-tool-tip="See through surfaces" aria-label="X-Ray mode" title="X-Ray: translucent objects and space; select obscured objects in Scene Explorer" aria-pressed={t.xray} className={t.xray?'active':''} onClick={()=>t.set({xray:!t.xray})}><Scan size={17}/></button>
      <button aria-description="Pick two points to measure distance" data-tool-tip="Pick two points to measure distance" aria-label="Measurement mode" title="Measure two world points" aria-pressed={t.mode==='measure'} className={t.mode==='measure'?'active':''} onClick={()=>mode(t.mode==='measure'?'select':'measure')}><Ruler size={17}/></button>
      <button aria-description="Toggle labels in the scene" data-tool-tip="Toggle labels in the scene" aria-label="Show Object Labels" title="Show Object Labels" aria-pressed={labels} className={labels?'active':''} onClick={()=>setLabels(!labels)}><Tags size={17}/></button>
      <button data-tool-tip="Toggle grid" aria-label="Toggle grid" title="Show floor grid" aria-pressed={grid} className={grid?'active':''} onClick={()=>setGrid(!grid)}><Grid3X3 size={17}/></button>
      <button data-tool-tip="Show axes" aria-label="Show axes" title="Show axes" aria-pressed={axes} className={axes?'active':''} onClick={()=>setAxes(!axes)}><Axis3D size={17}/></button>
      <button aria-description="Frame the entire space" data-tool-tip="Frame the entire space" aria-label="Reset camera" title="Frame configured space" onClick={reset}><RotateCcw size={17}/></button>
      <button aria-description="Frame a visible, placed selection" data-tool-tip="Frame a visible, placed selection" aria-label="Focus selected object" title="Select a visible, placed object to frame it" disabled={!selected||selected.unplaced||editor.hiddenIds.includes(selected.id)} onClick={()=>selected&&editor.focus(selected.id)}><Focus size={16}/></button>
    </div>
    <label title="Presentation only; collision dimensions and positions do not change">Detail <select aria-label="Rendering quality" value={rendering.mode} onChange={e=>rendering.setMode(e.target.value as typeof rendering.mode)}><option value="performance">Performance</option><option value="balanced">Balanced</option><option value="quality">Quality</option></select></label>
    {t.guides.length>0&&<small className="snap-readout" role="status">Alignment guide {t.guides.map(g=>`${g.axis.toUpperCase()}=${g.value} mm`).join(", ")}</small>}
  </div>;
}
