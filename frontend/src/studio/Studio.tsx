import './fullscreen.css';
import './instrument.css';
import {ThemeToggle} from '../ui/theme';
import {useStudioImmersion} from './useStudioImmersion';
import {FullscreenButton,ImmersiveActions} from './ImmersiveActions';
import {FurnitureCatalog} from '../furniture/FurnitureLibrary';
import {furnitureApi} from '../furniture/api';
import {furnitureInstance} from '../furniture/model';
import {placeFurniture} from '../furniture/placement';
import {SceneBudget} from '../furniture/SceneBudget';
import {ModelStatus} from '../furniture/FurnitureVisual';
import {useSpaceUI} from '../spaces/ui';
import {StudioSpace} from '../spaces/StudioSpace';
import { canEditOrganization, scopedKey, useSession, useCanEdit } from '../session';
import { useEffect, useState, useRef } from 'react';
import { Link, useBlocker, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Plus, CheckCircle2, Sparkles, FileSpreadsheet, Download } from 'lucide-react';
import { api,useLibrary } from '../api';
import {HttpError} from '../http';
import { Empty,ErrorState,Loading } from '../components';
import { useEditor } from '../store';
import {usePlacementModel} from './placementModel';
import type { Item, Project, Box } from '../types';
import { Viewport } from './Viewport';
import { SceneExplorer } from './SceneExplorer';
import { ObjectProperties } from './ObjectProperties';
import { OptimizationPanel } from './OptimizationPanel';
import { useOptimizationPreview } from './useOptimizationPreview';
import {inspectionProject,type InspectionSide} from './comparison/beforeAfterModel';
import {useCatalogDrag,itemTemplate} from './catalogDrag';
import {MeasurementPanel} from './MeasurementOverlay';
import {TopView} from './TopView';
import {notify} from '../ui/Feedback';
import {Guide} from '../ui/Guide';
import {EditorShortcuts} from './EditorShortcuts';
import {EditorToolbar} from './EditorToolbar';
import {useTools} from './editorTools';
import {StudioShapes} from '../shapes/StudioShapes';
import {isBox,shapeBounds,type ShapeTemplate} from '../shapes/geometry';
import {BulkImportDialog, downloadCsvTemplate} from './BulkImportDialog';
import {buildImport, type previewImport} from './bulkImport';

export function Studio(){
  const {id}=useParams(),[params,setParams]=useSearchParams(),incoming=useRef(''),client=useQueryClient();
  const viewport=useRef<HTMLDivElement>(null);
  const organization=useSession(s=>s.session?.activeOrganizationId),canEdit=useCanEdit();
  const switching=useSession(s=>s.switching);
  const [importTarget,setImportTarget]=useState<{projectId:string;organizationId:string}|null>(null);
  const query=useQuery({queryKey:scopedKey('project',id),queryFn:()=>api.project(id!),enabled:!!id&&!!organization&&!switching,refetchOnWindowFocus:false});
  const immersion=useStudioImmersion();
  const library=useLibrary(),{project:draft,selected,dirty,load,patch,select,drag,notice}=useEditor();
  const catalog=useCatalogDrag(),view=useTools(s=>s.view),mode=useTools(s=>s.mode);
  const optimization=useOptimizationPreview(id,organization);
  const [inspection,setInspection]=useState<{source:Project;side:InspectionSide}|null>(null);
  const inspectionSide=inspection&&inspection.source===optimization.preview?.source?inspection.side:null;
  useEffect(()=>{if(inspection&&!inspectionSide)setInspection(null);},[inspection,inspectionSide]);
  const [labels,setLabels]=useState(false),[grid,setGrid]=useState(true),[axes,setAxes]=useState(false),[reset,setReset]=useState(0),[tab,setTab]=useState<'objects'|'library'|'shapes'|'furniture'>('objects'),[saved,setSaved]=useState(false);
  const mutation=useMutation({
    mutationFn:({submitted}:{submitted:Project;source:Project;organizationId:string})=>api.save(submitted.id,submitted),
    onSuccess:(p,{source,organizationId})=>{
      const {project:current,scope}=useEditor.getState();
      if(useSession.getState().session?.activeOrganizationId!==organizationId||scope!==organizationId||current?.id!==p.id)return;
      if(current===source){load(p);setSaved(true);}else if(p.version>current.version){useEditor.getState().rebaseVersion(p.version);setSaved(false);}
      optimization.clear();client.setQueryData(scopedKey('project',p.id),p);client.invalidateQueries({queryKey:scopedKey('projects')});
    },
  });
  const saveInScope=mutation.variables?.submitted.id===id&&mutation.variables?.organizationId===organization;
  const saving=saveInScope&&mutation.isPending;
  const blocker=useBlocker(dirty||!!optimization.preview||optimization.pending||saving);
  useEffect(()=>{
    const state=useEditor.getState();
    if(!switching&&query.data&&(!state.project||state.project.id!==id||!state.dirty))load(query.data);
  },[switching,query.data,id,load]);
  useEffect(()=>{
    const before=(e:BeforeUnloadEvent)=>{if(dirty||optimization.preview||optimization.pending){e.preventDefault();e.returnValue='';}};
    window.addEventListener('beforeunload',before);return()=>window.removeEventListener('beforeunload',before);
  },[dirty,optimization.preview,optimization.pending]);
  useEffect(()=>()=>{useEditor.getState().endDrag(true);useCatalogDrag.getState().clear();useEditor.getState().clear();},[]);
  useEffect(()=>{useSpaceUI.getState().reset();setLabels(false);useTools.getState().reset();useCatalogDrag.getState().clear();},[id,organization]);
  useEffect(()=>{const assetId=params.get('furniture');if(!assetId||!canEdit||draft?.id!==id||incoming.current===id+assetId)return;incoming.current=id+assetId;const scope=useSession.getState().session?.activeOrganizationId;setParams({}, {replace:true});void furnitureApi.get(assetId).then(a=>{if(useEditor.getState().project?.id===id&&scope===useSession.getState().session?.activeOrganizationId)addFurniture(furnitureInstance(a));}).catch(e=>useEditor.setState({notice:(e as Error).message}));},[draft?.id,id,params,canEdit]);
  const sourceProject=inspectionSide&&optimization.preview?inspectionProject(optimization.preview,inspectionSide):optimization.selected?.proposed||draft;
  const model=usePlacementModel(sourceProject,drag);
  if(!id)return <Empty><h2>Choose a project for the studio</h2><p>Open an existing space or create a new project.</p><Link className="button primary" to="/projects">Browse projects</Link></Empty>;
  if(switching||query.isPending||(!draft&&!query.isError))return <Loading/>;
  if(query.isError)return <ErrorState error={query.error} retry={()=>query.refetch()}/>;
  if(!draft||draft.id!==id)return <Loading/>;

  const project=model.project!;
  const readOnly=!canEdit||optimization.pending||!!optimization.preview||saving;
  const importOpen=!readOnly&&importTarget?.projectId===id&&importTarget?.organizationId===organization;
  const errors=model.errors,selectedBox=project.objects.find(b=>b.id===selected),visible=model.visible;
  const mixed=project.objects.some(b=>!isBox(b));
  function confirmImport(preview: ReturnType<typeof previewImport>, filename: string, sheet: string) {
    const editor = useEditor.getState();
    const session = useSession.getState().session;
    if (!importOpen || !canEditOrganization(session) || editor.drag || !editor.project ||
        editor.project.id !== id || session?.activeOrganizationId !== organization || editor.scope !== organization) return false;
    const boxes = buildImport(preview, editor.project.objects.length, filename, sheet);
    if (!boxes.length) return false;
    editor.patch({objects: [...editor.project.objects, ...boxes]});
    notify('Imported '+boxes.length+' objects. Save the project to keep them.');
    select(boxes[0].id);
    setSaved(false);
    return true;
  }
  function addFurniture(box:Box){const current=useEditor.getState().project;if(current&&current.objects.filter(b=>b.furniture).length>=100){useEditor.setState({notice:'A project supports at most 100 furniture instances.'});return;}if(!current||current.objects.length>=500||readOnly)return;const placed=placeFurniture(current.space,box,current.objects);patch({objects:[...current.objects,placed]});select(placed.id);setTab('objects');setSaved(false);if(placed.unplaced)useEditor.setState({notice:'Furniture added unplaced; no valid position was found by the bounded Add helper. Drag from the catalog for precise placement or use Optimize Space.'});}
  function addShape(template:ShapeTemplate){
    const current=useEditor.getState().project;if(readOnly||!current||current.objects.length>=500)return;
    const object={...structuredClone(template),id:crypto.randomUUID(),size:shapeBounds(template.geometry),instanceReference:'',orientation:template.allowedOrientations.includes('XYZ')?'XYZ' as const:template.allowedOrientations[0],position:{x:0,y:0,z:0},locked:false,unplaced:false};
    patch({objects:[...current.objects,object]});select(object.id);setTab('objects');setSaved(false);
  }
  function add(item:Item){
    if(readOnly)return;
    const current=useEditor.getState().project;if(!current)return;
    const count=Math.min(item.quantity,Math.max(0,500-current.objects.length));
    const boxes=Array.from({length:count},(_,i)=>({id:crypto.randomUUID(),name:item.name+(count>1?' '+(i+1):''),sku:item.sku,size:{...item.size},weightGrams:item.weightGrams,allowedOrientations:[...item.allowedOrientations],stackable:item.stackable,fragile:item.fragile,orientation:item.allowedOrientations.includes('XYZ')?'XYZ' as const:item.allowedOrientations[0],position:{x:0,y:0,z:0},locked:false,unplaced:false,instanceReference:'',description:'',geometry:{type:'BOX' as const,...item.size},appearance:{color:'#dba968',finish:'MATTE' as const}}));
    patch({objects:[...current.objects,...boxes]});select(boxes[0]?.id||null);setTab('objects');setSaved(false);
  }
  const saveProject=()=>{if(organization)mutation.mutate({submitted:draft,source:draft,organizationId:organization});};
  const saveDisabled=readOnly||!!drag||!!errors.length||!project.name.trim();
  const clean=immersion.active&&immersion.clean;
  function resetCamera(){useEditor.setState({focusRequest:null});setReset(n=>n+1);}
  function cancel(){setInspection(null);optimization.clear();mutation.reset();}
  function showInspection(side?:InspectionSide){
    setInspection(side&&optimization.preview?{source:optimization.preview.source,side}:null);
  }
  function inspectProposal(side?:InspectionSide){
    showInspection(side);
    useTools.getState().set({view:'perspective',mode:'select',guides:[]});
    requestAnimationFrame(()=>viewport.current?.focus());
  }
  const saveError=saveInScope&&optimization.preview&&mutation.error instanceof HttpError&&mutation.error.status===409
    ? new Error('This project was changed elsewhere. Your selected arrangement is still available. Discard the preview and reload the latest version before saving.')
    : saveInScope?mutation.error:null;
  return <div ref={immersion.ref} tabIndex={-1} aria-label="Studio workspace" className={'studio instrument-studio'+(immersion.active?' studio-fullscreen':'')} data-fullscreen-mode={immersion.mode}><EditorShortcuts disabled={readOnly||importOpen}/>
    {importOpen&&<BulkImportDialog existing={draft.objects.length} onClose={()=>setImportTarget(null)} onConfirm={confirmImport}/>}
    <header className="studio-header"><div className="studio-document">
      <input aria-label="Project name" className="project-title-input" value={project.name} disabled={readOnly||!!drag} maxLength={120} onChange={e=>patch({name:e.target.value})}/>
      <small className="studio-save-state" role="status" data-unsaved={!!(dirty||drag||catalog.ghost||optimization.preview)}>{drag||catalog.ghost?'Placement preview - not saved':optimization.preview?'Optimization complete — preview not saved':dirty?'Unsaved changes':saved?'Saved to database':'All changes saved'} · {visible.length} placed / {project.objects.length} inventory objects</small>
    </div>
    {project.space.definition&&<StudioSpace space={project.space} readOnly={readOnly||!!drag}/>}
    <div className="studio-actions">
      <Guide/>
      <button title={!canEdit?'Editor access required':optimization.preview?'Apply or dismiss the preview':readOnly?'Wait for the current operation':drag?'Finish dragging first':'Preview a layout before saving'} className="optimize-button"  disabled={readOnly||!!drag} onClick={()=>{mutation.reset();void optimization.optimize(draft);}}><Sparkles size={17}/>{optimization.pending?'Optimizing…':'Optimize Space'}</button>
      <button title={!canEdit?'Editor access required':readOnly?'Finish the current operation or preview':drag?'Finish dragging first':errors.length?'Resolve validation issues first':!project.name.trim()?'Enter a project name':'Save this layout'} className="primary save-project"  disabled={saveDisabled} onClick={saveProject}><Save size={17}/>{saving?'Saving…':'Save project'}</button>
      {!immersion.active&&<ThemeToggle/>}
    </div></header>
    {blocker.state==='blocked'&&<div className="notice" role="alert"><strong>You have unsaved changes.</strong><p>Leave this project and discard your edits or preview?</p><button disabled={saving} onClick={()=>blocker.proceed()}>Discard & leave</button><button className="primary" onClick={()=>blocker.reset()}>Keep editing</button></div>}
    {saveError&&<ErrorState title="Save failed" error={saveError}/>}
    {notice&&<div className="notice" role="alert">{notice}</div>}
    {mixed&&<div className="notice" role="status">Mixed-shape optimization uses actual polygon footprints and conservative 64-sided cylinder footprints. Custom shapes stay upright on the floor and cannot support cargo.</div>}
    {optimization.error&&<ErrorState title="Optimization failed" error={optimization.error}/>}
    {optimization.pending&&<div className="notice" role="status">Calculating supported placements using the current editor inventory. The saved project is unchanged.</div>}


    <MeasurementPanel/>
    <div className="studio-workspace">
      <aside className="studio-left" aria-label="Inventory"><div className="tabs" role="group" aria-label="Inventory sources"><button aria-pressed={tab==='objects'} onClick={()=>setTab('objects')}>Objects ({project.objects.length})</button><button aria-pressed={tab==='library'} onClick={()=>setTab('library')}>Library</button><button aria-pressed={tab==='furniture'} onClick={()=>setTab('furniture')}>Furniture</button><button aria-pressed={tab==='shapes'} onClick={()=>setTab('shapes')}>Shapes</button></div>
        {tab==='objects'?<><div className="bulk-import-actions">
          <button disabled={readOnly||!!drag||!organization} onClick={()=>{if(organization)setImportTarget({projectId:id,organizationId:organization});}}><FileSpreadsheet size={15}/> Import Excel / CSV</button>
          <button type="button" aria-label="Download CSV Template" title="Download CSV template" onClick={downloadCsvTemplate}><Download size={17} aria-hidden="true"/></button>
        </div><SceneExplorer boxes={project.objects}/><button className="add-object" disabled={readOnly} onClick={()=>setTab('library')}><Plus size={16}/> Add from library</button></>:
          tab==='furniture'?<FurnitureCatalog onAdd={addFurniture} readOnly={readOnly||project.objects.length>=500}/>:tab==='shapes'?<StudioShapes readOnly={readOnly||project.objects.length>=500} add={addShape}/>:<div className="studio-library">{library.isPending?<Loading/>:library.isError?<ErrorState error={library.error} retry={()=>library.refetch()}/>:library.data.map(({id,item})=><div className="library-mini" key={id} data-library-id={id} draggable={!readOnly&&project.objects.length<500} title="Drag one object into the viewport" onDragStart={e=>{if(readOnly||project.objects.length>=500){e.preventDefault();return;}useCatalogDrag.getState().start(itemTemplate(item));e.dataTransfer.setData('application/x-spacium-template','local');e.dataTransfer.effectAllowed='copy';}} onDragEnd={()=>useCatalogDrag.getState().clear()}><strong>{item.name}</strong><small>{item.size.width} × {item.size.height} × {item.size.depth} mm</small><button disabled={readOnly||project.objects.length+item.quantity>500} onClick={()=>add(item)}><Plus size={14}/> Add {item.quantity}</button></div>)}<p className="muted">New objects start at the origin. Move overlapping objects or use Optimize Space.</p><Link to="/library">Create a new object type ↗</Link></div>}
      </aside>
      <section className="viewport-panel"><div className="viewport-toolbar" aria-label="Studio toolbar"><EditorToolbar readOnly={readOnly} selected={selectedBox} labels={labels} setLabels={setLabels} grid={grid} setGrid={setGrid} axes={axes} setAxes={setAxes} reset={resetCamera}/><FullscreenButton active={immersion.active} disabled={!!drag||immersion.mode==='pending'} enter={immersion.enter} exit={immersion.exit}/><ImmersiveActions active={immersion.active} fallback={immersion.mode==='fallback'} clean={immersion.clean} setClean={immersion.setClean} save={saveProject} saveDisabled={saveDisabled}/></div><div className="viewport" tabIndex={-1} ref={viewport} aria-label="Arrangement viewport"><div className={'editor-views '+view}><div className="view-pane perspective-pane" hidden={view==='top'}><Viewport space={project.space} boxes={visible} invalidIds={model.invalidIds} grid={grid&&!clean} axes={axes&&!clean} move={!readOnly} labels={labels&&!clean} reset={reset} clean={clean} renderActive={view!=='top'}/></div><div className="view-pane top-pane" hidden={view==='perspective'}><TopView space={project.space} boxes={visible} invalidIds={model.invalidIds} readOnly={readOnly} labels={labels&&!clean} grid={grid&&!clean} reset={reset} clean={clean}/></div></div>{catalog.ghost&&<div className={'placement-feedback '+(catalog.errors.length?'invalid':'valid')} role="status">{catalog.errors[0]||'Valid floor placement - release to create an independent instance'}</div>}<div className="viewport-caption">{mode==='direct'?'Drag mesh to move; empty space to orbit; Esc cancels':mode==='measure'?'Click scene points to measure; Esc exits':mode==='xyz'?'Drag XYZ handles; drag empty space to orbit':'Click to select; double-click to inspect; drag empty space to orbit'}</div></div><div className="viewport-status"><span>{project.space.size.width} × {project.space.size.height} × {project.space.size.depth} mm</span><span>Y ↑ · Floor Y = 0</span>{errors.length>0 ? <a href="#studio-validation">{errors.length} validation {errors.length===1?'issue':'issues'}</a> : <span className="viewport-valid">Geometry checks passed</span>}</div></section>
      <ObjectProperties project={project} readOnly={readOnly||!!drag} review={optimization.preview&&optimization.selected&&
        <OptimizationPanel key={optimization.preview.context.requestId} preview={optimization.preview} selected={optimization.selected}
          saving={saving} inspectionSide={inspectionSide} onSelect={optimization.select} onCancel={cancel}
          onInspect={inspectProposal} onShowInspection={showInspection} onAccept={()=>{
            const selection=optimization.acceptance();
            if(selection&&!saving)mutation.mutate(selection);
          }}/>} />
    </div>
    <ModelStatus/><SceneBudget boxes={draft.objects}/>
    {project.objects.some(b=>b.furniture)&&<p className="furniture-planning-note">Real 3D furniture - 2D footprints and optimization use calibrated collision proxies. Spatial packing does not imply ergonomic or aesthetic room design.</p>}
    <section id="studio-validation" tabIndex={-1} className={'validation '+(errors.length?'invalid':'valid')} role="status"><strong>{errors.length?`${errors.length} validation issue${errors.length===1?'':'s'} — saving disabled`:<><CheckCircle2 size={16}/> Geometry checks passed</>}</strong>{errors.length>0&&<ul>{errors.slice(0,20).map((e,i)=><li key={i}>{e}</li>)}{errors.length>20&&<li>…and {errors.length-20} more</li>}</ul>}<small>Checks: bounds, overlap, weight, orientation and full single-object support. Fragile objects stay on the floor; fragile and non-stackable objects cannot support cargo. Physical stability and load distribution are not modeled.</small></section>
  </div>;
}

