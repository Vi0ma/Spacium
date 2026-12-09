import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { beforeMetrics } from '../optimization';
import {definitionFor,shapeVolume} from '../shapes/geometry';
import type { Preview } from './useOptimizationPreview';

export function OptimizationPanel({preview,saving,onAccept,onCancel}:{preview:Preview;saving:boolean;onAccept:()=>void;onCancel:()=>void}) {
  const {result,source}=preview,m=result.metrics,before=beforeMetrics(source);
  const inventoryVolume=source.objects.reduce((sum,b)=>sum+shapeVolume(definitionFor(b)),0),inventoryWeight=source.objects.reduce((sum,b)=>sum+b.weightGrams,0);
  const moved=result.placements.filter(b=>{const old=source.objects.find(o=>o.id===b.id)!;return old.unplaced||old.orientation!==b.orientation||old.position.x!==b.position.x||old.position.y!==b.position.y||old.position.z!==b.position.z;}).length;
  const hasFurniture=source.objects.some(b=>b.furniture);
  const stats=[['Total inventory',String(source.objects.length)],['Inventory weight',(inventoryWeight/1000).toLocaleString()+' kg'],[hasFurniture?'Occupied proxy volume':'Inventory geometric volume',(inventoryVolume/1e9).toFixed(6)+' m³'],['Space utilization',m.utilizationPercent.toFixed(2)+' %'],['Objects placed',String(m.placedCount)],['Objects unplaced',String(m.unplacedCount)],['Loaded weight',(m.loadedWeightGrams/1000).toLocaleString()+' kg'],['Remaining capacity',(m.remainingWeightGrams/1000).toLocaleString()+' kg'],['Processing time',result.executionTimeMs.toFixed(2)+' ms']];
  return <section className="optimization-panel panel" aria-label="Optimization preview">
    <div className="optimization-body" tabIndex={0}>
    <div className="optimization-heading"><div><div className="eyebrow">HEURISTIC RESULT / PREVIEW</div><h2>Proposed arrangement</h2><p>Inspect the 3D result. Your previous draft is preserved until you accept.</p></div><span className="validation-badge"><CheckCircle2 size={16}/> Server validation passed</span></div>
    {source.space.definition&&result.spaceMetrics&&<div className="notice"><strong>Custom space capacity</strong><p>Gross floor {(result.spaceMetrics.grossFloorAreaMm2/1e6).toFixed(3)} m^2 ? Usable floor {(result.spaceMetrics.usableFloorAreaMm2/1e6).toFixed(3)} m^2 ? Height {result.spaceMetrics.heightMm} mm</p><p>Gross volume {(result.spaceMetrics.grossVolumeMm3/1e9).toFixed(3)} m^3 ? Conservative usable-volume approximation {(result.spaceMetrics.usableVolumeApproxMm3/1e9).toFixed(3)} m^3</p><small>{result.spaceMetrics.approximation}. Utilization below uses gross geometric volume.</small></div>}
    <dl className="optimization-stats">{stats.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p>{moved} objects change placement or orientation. {hasFurniture?'Placed collision-proxy volume:':'Actual placed geometric volume:'} {(m.usedVolumeMm3/1e9).toFixed(6)} m³. Space volume: {(m.availableVolumeMm3/1e9).toFixed(6)} m³.</p>
    {hasFurniture&&<p className="muted">Furniture uses approximate occupied proxies and configured planning weights, not measured mesh material volume, strength or ergonomics.</p>}
    <p className="muted">Remaining volume and payload are aggregate theoretical bounds, not a prediction of how many more objects fit. Placement counts are achieved heuristic results.</p>
    <p className="comparison">{before?<>Before: {before.utilizationPercent.toFixed(2)} % utilization, {before.placedCount} placed, {before.unplacedCount} unplaced. After: {m.utilizationPercent.toFixed(2)} %, {m.placedCount} placed, {m.unplacedCount} unplaced.</>:<>Before: invalid arrangement — no utilization comparison is reported.</>}</p>
    <p className="muted">Used volume: {(m.usedVolumeMm3/1e9).toFixed(4)} m³ / {(m.availableVolumeMm3/1e9).toFixed(4)} m³. Remaining: {(m.remainingVolumeMm3/1e9).toFixed(4)} m³. Algorithm: {result.algorithm}. Evaluated candidates: {result.evaluatedCandidates.toLocaleString()}. Generated positions: {result.generatedCandidates?.toLocaleString()}. Collision checks: {result.collisionChecks?.toLocaleString()}.</p>
    {result.searchLimited&&<div className="notice"><AlertTriangle size={16}/> Search limit reached. This is a bounded heuristic result; unplaced objects may fit using a different search.</div>}
    {result.unplaced.length>0&&<div className="unplaced-list"><h3>Unplaced inventory — retained when you save</h3><ul>{result.unplaced.map(u=><li key={u.object.id}><strong>{u.object.name}</strong><span>{u.explanation}</span></li>)}</ul></div>}
    <details><summary>Enforced constraints and limitations</summary><ul>{result.validation.constraints.map(c=><li key={c}>{c}</li>)}</ul><ul>{result.validation.limitations.map(c=><li key={c}>{c}</li>)}</ul></details>
    </div>
    <div className="form-actions"><button disabled={saving} onClick={onCancel}>Cancel preview</button><button className="primary" disabled={saving||!source.name.trim()} onClick={onAccept}>{saving?'Saving arrangement…':'Accept & save arrangement'}</button></div>
  </section>;
}
