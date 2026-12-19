/// <reference types="vite/client" />
import {useEffect,useState} from 'react';
import type {PDFDocumentProxy,RenderTask} from 'pdfjs-dist';
import {Sketcher} from '../shapes/Sketcher';
import type {Vertex} from '../shapes/geometry';
import type {Space} from '../types';
import {floorArea} from './model';
import {calibratedScale,importedSpace,readDxf,unitMm,type PlanUnit} from './planImportGeometry';

type Drawing = Awaited<ReturnType<typeof readDxf>>;
type FileKind = 'pdf'|'dxf';
type Plan = {kind:'pdf';document:PDFDocumentProxy}|{kind:'dxf';drawing:Drawing};
type ImportProps = {space:Space;onConfirm:(space:Space)=>void};
const polygon = (vertices:Vertex[],closed:boolean) => ({type:'EXTRUDED_POLYGON' as const,height:1,vertices,closed});

export function PlanImport({space,onConfirm,onCancel}:{onCancel:()=>void}&ImportProps) {
  const [file,setFile]=useState<File>(),[loaded,setLoaded]=useState<{file:File;plan:Plan}>(),
    [failure,setFailure]=useState<{file:File;message:string}>();
  useEffect(()=>{
    if(!file)return;
    let active=true;
    let dispose:(()=>void)|undefined;
    async function load(source:File) {
      const extension=source.name.split('.').at(-1)?.toLowerCase();
      if(extension!=='pdf'&&extension!=='dxf')throw new Error('Choose a .pdf or .dxf file.');
      if(!source.size||source.size>20*1024*1024)throw new Error('Choose a nonempty plan up to 20 MiB.');
      const kind:FileKind=extension;
      const data=new Uint8Array(await source.arrayBuffer());
      if(!active)return;
      if(kind==='dxf'){
        const drawing=await readDxf(new TextDecoder().decode(data));
        if(active)setLoaded({file:source,plan:{kind,drawing}});
        return;
      }
      if(!/^%PDF-\d\.\d/.test(new TextDecoder().decode(data.subarray(0,1024))))
        throw new Error('The selected file does not have a valid PDF header.');
      const [{getDocument,GlobalWorkerOptions},{default:workerUrl}]=await Promise.all([
        import('pdfjs-dist'),import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      ]);
      if(!active)return;
      GlobalWorkerOptions.workerSrc=workerUrl;
      const task=getDocument({data,enableXfa:false,maxImageSize:32_000_000});
      dispose=()=>{void task.destroy().catch(()=>{});};
      const document=await task.promise;
      if(active)setLoaded({file:source,plan:{kind,document}});
    }
    void load(file).catch(error=>{
      if(!active)return;
      setFailure({file,message:error?.name==='PasswordException'?'Unlock the PDF before importing it.':
        error?.name==='InvalidPDFException'?'The PDF is damaged or unsupported.':
        error instanceof Error&&error.message?error.message:'The plan could not be opened.'});
    });
    return ()=>{active=false;dispose?.();};
  },[file]);

  const plan=loaded&&loaded.file===file?loaded.plan:undefined;
  const error=failure&&failure.file===file?failure.message:undefined;
  return <section className="plan-import" aria-label="Import 2D Plan">
    <div className="space-builder-heading"><h2>Import 2D Plan</h2><button type="button" onClick={onCancel}>Cancel import</button></div>
    <p className="plan-help">For a PDF, calibrate the scale with two points at a known distance, then trace the room boundary manually. For a DXF, select a supported closed contour and verify its scale.</p>
    <label className="field plan-file">1. Select a PDF or DXF file<input type="file" accept=".pdf,.dxf" onChange={e=>{
      setLoaded(undefined);setFailure(undefined);setFile(e.currentTarget.files?.[0]);
    }}/></label>
    {file&&!plan&&!error&&<p role="status">Opening plan…</p>}
    {error&&<p className="notice error" role="alert">{error}</p>}
    {plan?.kind==='dxf'&&<DxfBoundary drawing={plan.drawing} space={space} onConfirm={onConfirm}/>}
    {plan?.kind==='pdf'&&<PdfPages document={plan.document} space={space} onConfirm={onConfirm}/>}
  </section>;
}

function DxfBoundary({drawing,space,onConfirm}:{drawing:Drawing}&ImportProps) {
  const [index,setIndex]=useState(0),[unit,setUnit]=useState<PlanUnit>('mm'),
    [distance,setDistance]=useState(drawing.unit?String(drawing.unit[1]):'');
  const contour=drawing.contours[index].vertices;
  const x=Math.min(...contour.map(p=>p.x)), z=Math.min(...contour.map(p=>p.z));
  const vertices=contour.map(p=>({x:p.x-x,z:p.z-z}));
  const width=Math.max(1,...vertices.map(p=>p.x)),height=Math.max(1,...vertices.map(p=>p.z));
  const outline=drawing.contours.map(c=>[...c.vertices,c.vertices[0]]);
  const path=[...drawing.paths,...outline].map(points=>'M'+points.map(p=>`${p.x-x},${p.z-z}`).join(' L')).join(' ');
  const scale=Number(distance)*unitMm(unit);
  return <>
    <h3 className="plan-stage">2. Choose a contour and verify scale</h3>
    <div className="plan-controls">
      <label className="field">Room boundary<select value={index} onChange={e=>setIndex(Number(e.target.value))}>
        {drawing.contours.map((c,i)=><option key={i} value={i}>Contour {i+1} · {c.layer} · {c.vertices.length} vertices</option>)}
      </select></label>
      <DistanceField label="Length of one drawing unit" distance={distance} setDistance={setDistance} unit={unit} setUnit={setUnit}/>
    </div>
    <p className="muted">{drawing.unit?`DXF declares ${drawing.unit[0]}. Verify the scale below or enter a correction.`:
      'Drawing units are missing or unsupported. Enter the real length of one drawing unit.'}</p>
    {drawing.skipped>0&&<p className="muted">{drawing.skipped} unsupported or incomplete polylines were skipped.</p>}
    <Sketcher key={index} readOnly value={polygon(vertices,true)} onChange={()=>{}}
      reference={{width,height,content:<path d={path} fill="none" stroke="#85999c" opacity=".65" vectorEffect="non-scaling-stroke"/>}}/>
    <Confirmation space={space} points={contour} scale={scale} onConfirm={onConfirm}/>
  </>;
}

function PdfPages({document,space,onConfirm}:{document:PDFDocumentProxy}&ImportProps){
  const [page,setPage]=useState(1);
  return <>
    {document.numPages>1&&<label className="field">PDF page
      <select value={page} onChange={e=>setPage(Number(e.target.value))}>
        {Array.from({length:document.numPages},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}
      </select>
    </label>}
    <PdfPage key={page} document={document} page={page} space={space} onConfirm={onConfirm}/>
  </>;
}

function PdfPage({document,page,space,onConfirm}:{document:PDFDocumentProxy;page:number}&ImportProps){
  const [image,setImage]=useState<{url:string;width:number;height:number}>(),[error,setError]=useState('');
  const [opacity,setOpacity]=useState(.8),[points,setPoints]=useState<Vertex[]>([]),[picking,setPicking]=useState(true),
    [distance,setDistance]=useState(''),[unit,setUnit]=useState<PlanUnit>('m'),[trace,setTrace]=useState(polygon([],false));
  useEffect(()=>{
    let active=true;
    let render:RenderTask|undefined;
    let url:string|undefined;
    async function draw(){
      const plan=await document.getPage(page);
      if(!active)return;
      const view=plan.getViewport({scale:1});
      if(!(view.width>0&&view.height>0&&Number.isFinite(view.width+view.height)))throw new Error();
      const viewport=plan.getViewport({scale:2400/Math.max(view.width,view.height)});
      const canvas=window.document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(viewport.width));canvas.height=Math.max(1,Math.round(viewport.height));
      try{
        render=plan.render({canvas,viewport});
        await render.promise;
        if(!active)return;
        const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve));
        if(!active)return;
        if(!blob)throw new Error();
        url=URL.createObjectURL(blob);
        setImage({url,width:view.width,height:view.height});
      }finally{canvas.width=canvas.height=0;}
    }
    void draw().catch(()=>{if(active)setError('This PDF page could not be rendered. Try another page or file.');});
    return ()=>{active=false;render?.cancel();if(url)URL.revokeObjectURL(url);};
  },[document,page]);

  const scale=calibratedScale(points,Number(distance),unit);
  function pick(point:Vertex){
    setPoints(previous=>previous.length===1?[previous[0],point]:[point]);
  }
  if(error)return <p role="alert" className="notice error">{error}</p>;
  if(!image)return <p role="status">Rendering PDF page…</p>;
  return <>
    <ol className="plan-stages" start={2}><li aria-current={picking?'step':undefined}>Calibrate scale</li><li aria-current={!picking?'step':undefined}>Trace boundary</li></ol>
    <div className="plan-controls">
      <DistanceField label="Measured distance" distance={distance} setDistance={setDistance} unit={unit} setUnit={setUnit}/>
      <label className="field">Plan opacity<input type="range" min=".1" max="1" step=".05" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label>
    </div>
    <div className="sketch-actions">
      <button type="button" aria-pressed={picking} onClick={()=>{setPoints([]);setPicking(true);}}>Pick scale points</button>
      <button type="button" aria-pressed={!picking} disabled={!scale} onClick={()=>setPicking(false)}>Trace boundary</button>
    </div>
    <p className="muted" role="status">{picking?(points.length===2?
      (scale?'Scale ready. Select Trace boundary to continue.':'Enter a positive distance between two distinct points.'):
      `Select the ${points.length?'second':'first'} endpoint of a known distance on the plan.`):
      'Click along the walls, then close the polygon. Drag or delete vertices to refine the trace.'}</p>
    <Sketcher value={trace} onChange={g=>setTrace(polygon(g.vertices,g.closed))} readOnly={picking} normalizeOnClose={false}
      reference={{...image,points,onPick:picking?pick:undefined,content:<image href={image.url} preserveAspectRatio="none" width={image.width}
        height={image.height} opacity={opacity}/>}}/>
    <Confirmation space={space} points={trace.closed?trace.vertices:[]} scale={picking?undefined:scale} onConfirm={onConfirm}/>
  </>;
}

function DistanceField({label,distance,setDistance,unit,setUnit}:{
  label:string;distance:string;setDistance:(value:string)=>void;unit:PlanUnit;setUnit:(value:PlanUnit)=>void;
}){
  return <div className="plan-controls">
    <label className="field">{label}<input type="number" step="any" min="0" value={distance} onChange={e=>setDistance(e.target.value)}/></label>
    <label className="field">Distance unit<select value={unit} onChange={e=>{
      const next=e.target.value as PlanUnit;
      if(distance)setDistance(String(Number(distance)*unitMm(unit)/unitMm(next)));
      setUnit(next);
    }}><option value="mm">mm</option><option value="m">m</option></select></label>
  </div>;
}

function Confirmation({space,points,scale,onConfirm}:{points:Vertex[];scale?:number}&ImportProps){
  const result=points.length?importedSpace(space,points,scale??0):undefined;
  const confirmed=result?.space;
  const errors=result?.errors??[];
  return <div className="plan-confirm"><h3>Confirm floorplan</h3>
    {confirmed&&!errors.length&&<p role="status"><strong>{confirmed.size.width/1000} m × {confirmed.size.depth/1000} m · {(floorArea(confirmed)/1e6).toFixed(3)} m²</strong></p>}
    {errors.length>0&&<p className="notice error" role="alert">Import validation failed. {errors.join(' ')}</p>}
    <button type="button" className="primary" disabled={!confirmed||errors.length>0} onClick={()=>confirmed&&onConfirm(confirmed)}>Use this floorplan</button>
  </div>;
}
