import { CheckCircle2, AlertTriangle } from 'lucide-react';
import {useMemo,useRef,useState} from 'react';
import { beforeMetrics } from '../optimization';
import {definitionFor,shapeVolume} from '../shapes/geometry';
import type { Preview,ReconstructedProposal } from './optimizationPreviewState';
import {ProposalSelector} from './ProposalSelector';
import {ProposalComparison} from './comparison/ProposalComparison';
import {BeforeAfterComparison} from './comparison/BeforeAfterComparison';
import type {InspectionSide} from './comparison/beforeAfterModel';

export function OptimizationPanel({preview,selected,saving,inspectionSide,onSelect,onAccept,onCancel,onInspect,onShowInspection}:{
  preview:Preview;selected:ReconstructedProposal;saving:boolean;inspectionSide:InspectionSide|null;
  onSelect:(id:string)=>void;onAccept:()=>void;onCancel:()=>void;onInspect:(side?:InspectionSide)=>void;onShowInspection:(side?:InspectionSide)=>void;
}) {
  const [comparing,setComparing]=useState<'proposals'|'before-after'|null>(null);
  const compareButton=useRef<HTMLButtonElement>(null);
  const beforeAfterButton=useRef<HTMLButtonElement>(null);
  function closeComparison() {
    setComparing(null);
    requestAnimationFrame(()=>(comparing==='before-after'?beforeAfterButton:compareButton).current?.focus());
  }
  const {source,search}=preview,{result,proposed}=selected,m=result.metrics,before=useMemo(()=>beforeMetrics(source),[source]);
  const inventoryVolume=proposed.objects.reduce((sum,b)=>sum+shapeVolume(definitionFor(b)),0),inventoryWeight=proposed.objects.reduce((sum,b)=>sum+b.weightGrams,0);
  const hasFurniture=proposed.objects.some(b=>b.furniture);
  const stats=[['Total inventory',String(proposed.objects.length)],['Inventory weight',(inventoryWeight/1000).toLocaleString()+' kg'],[hasFurniture?'Occupied proxy volume':'Inventory geometric volume',(inventoryVolume/1e9).toFixed(6)+' m³'],['Space utilization',m.utilizationPercent.toFixed(2)+' %'],['Objects placed',String(m.placedCount)],['Objects unplaced',String(m.unplacedCount)],['Loaded weight',(m.loadedWeightGrams/1000).toLocaleString()+' kg'],['Remaining capacity',(m.remainingWeightGrams/1000).toLocaleString()+' kg'],['Processing time',result.executionTimeMs.toFixed(2)+' ms']];
  return <section className="optimization-panel panel" aria-label="Optimization preview">
    <div className="optimization-body" tabIndex={0}>
    <div className="optimization-heading"><div><h2>Proposed arrangement</h2><p>Inspect the selected arrangement in the Studio. Accept to save it.</p></div><span className="validation-badge"><CheckCircle2 size={16}/> Server validation passed</span></div>
    <ProposalSelector proposals={preview.proposals} requested={preview.requestedProposals} selectedId={preview.selectedId} disabled={saving} onSelect={onSelect}/>
    <div className="optimization-review-tools"><button ref={compareButton} disabled={saving} onClick={()=>setComparing('proposals')}>Compare arrangements</button>{' '}
    <button ref={beforeAfterButton} disabled={saving} onClick={()=>setComparing('before-after')}>Before / After</button></div>
    {comparing==='proposals'&&<ProposalComparison proposals={preview.proposals} selectedId={preview.selectedId}
      alternativeBudgetExhausted={search.alternativeBudgetExhausted} onSelect={onSelect} onClose={closeComparison}
      onBeforeAfter={()=>setComparing('before-after')} onInspect={()=>{setComparing(null);onInspect();}}/>}
    {comparing==='before-after'&&<BeforeAfterComparison preview={preview} onSelect={onSelect} onClose={closeComparison}
      onInspect={side=>{setComparing(null);onInspect(side);}}/>}
    {source.space.definition&&result.spaceMetrics&&<div className="notice"><strong>Custom space capacity</strong><p>Gross floor {(result.spaceMetrics.grossFloorAreaMm2/1e6).toFixed(3)} m^2 ? Usable floor {(result.spaceMetrics.usableFloorAreaMm2/1e6).toFixed(3)} m^2 ? Height {result.spaceMetrics.heightMm} mm</p><p>Gross volume {(result.spaceMetrics.grossVolumeMm3/1e9).toFixed(3)} m^3 ? Conservative usable-volume approximation {(result.spaceMetrics.usableVolumeApproxMm3/1e9).toFixed(3)} m^3</p><small>{result.spaceMetrics.approximation}. Utilization below uses gross geometric volume.</small></div>}
    {inspectionSide&&<div className="optimization-inspection" role="group" aria-label="Before / After inspection">
      <p role="status">{inspectionSide==='before'?'Viewing Before: read-only draft snapshot':'Viewing After: selected optimized arrangement'}</p>
      <div className="optimization-review-tools">
        <button aria-pressed={inspectionSide==='before'} onClick={()=>onShowInspection('before')}>Show Before</button>
        <button aria-pressed={inspectionSide==='after'} onClick={()=>onShowInspection('after')}>Show After</button>
        <button onClick={()=>onShowInspection()}>End inspection</button>
      </div>
    </div>}
    <dl className="optimization-stats">{stats.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p>{hasFurniture?'Placed collision-proxy volume:':'Actual placed geometric volume:'} {(m.usedVolumeMm3/1e9).toFixed(6)} m³. Space volume: {(m.availableVolumeMm3/1e9).toFixed(6)} m³.</p>
    {hasFurniture&&<p className="muted">Furniture uses approximate occupied proxies and configured planning weights, not measured mesh material volume, strength or ergonomics.</p>}
    <p className="muted">Remaining volume and payload are aggregate theoretical bounds, not a prediction of how many more objects fit. Placement counts are achieved heuristic results.</p>
    <p className="comparison">{before?<>Before: {before.utilizationPercent.toFixed(2)} % utilization, {before.placedCount} placed, {before.unplacedCount} unplaced. After: {m.utilizationPercent.toFixed(2)} %, {m.placedCount} placed, {m.unplacedCount} unplaced.</>:<>Before: invalid arrangement — no utilization comparison is reported.</>}</p>
    <p className="muted">Used volume: {(m.usedVolumeMm3/1e9).toFixed(4)} m³ / {(m.availableVolumeMm3/1e9).toFixed(4)} m³. Remaining: {(m.remainingVolumeMm3/1e9).toFixed(4)} m³. Algorithm: {result.algorithm}. Evaluated candidates: {result.evaluatedCandidates.toLocaleString()}. Generated positions: {result.generatedCandidates?.toLocaleString()}. Collision checks: {result.collisionChecks?.toLocaleString()}.</p>
    {result.searchLimited&&<div className="notice"><AlertTriangle size={16}/> Search limit reached. This is a bounded heuristic result; unplaced objects may fit using a different search.</div>}
    {search.alternativeBudgetExhausted&&<p className="notice" role="status"><AlertTriangle size={16}/> The search budget for alternatives was reached. All available arrangements are shown above.</p>}
    {result.unplaced.length>0&&<div className="unplaced-list"><h3>Unplaced inventory — retained when you save</h3><ul>{result.unplaced.map(u=><li key={u.object.id}><strong>{u.object.name}</strong><span>{u.explanation}</span></li>)}</ul></div>}
    <details><summary>Enforced constraints and limitations</summary><ul>{result.validation.constraints.map(c=><li key={c}>{c}</li>)}</ul><ul>{result.validation.limitations.map(c=><li key={c}>{c}</li>)}</ul></details>
    <details><summary>Alternative search</summary><p>{search.alternativeAttempts} attempts · {search.alternativeEvaluations.toLocaleString()} / {search.maxAlternativeEvaluations.toLocaleString()} evaluations · {search.alternativeContactOperations.toLocaleString()} / {search.maxAlternativeContactOperations.toLocaleString()} contact operations</p></details>
    </div>
    <div className="form-actions"><button disabled={saving} onClick={onCancel}>Cancel preview</button><button className="primary" disabled={saving||!source.name.trim()} onClick={onAccept}>{saving?'Saving arrangement…':inspectionSide==='before'?'Accept & save optimized arrangement':'Accept & save arrangement'}</button></div>
  </section>;
}
