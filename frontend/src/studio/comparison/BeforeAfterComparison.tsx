import {useMemo} from 'react';
import {ProposalSelector} from '../ProposalSelector';
import type {Preview} from '../optimizationPreviewState';
import {buildBeforeAfter,prepareBefore,type InspectionSide} from './beforeAfterModel';
import {ComparisonDialog} from './ComparisonDialog';

interface Props {
  preview:Preview;
  onSelect:(id:string)=>void;
  onClose:()=>void;
  onInspect:(side:InspectionSide)=>void;
}

export function BeforeAfterComparison({preview,onSelect,onClose,onInspect}:Props) {
  const baseline=useMemo(()=>prepareBefore(preview.source),[preview.source]);
  const {comparison,changes,errors}=useMemo(()=>buildBeforeAfter(preview,baseline),[preview,baseline]);
  return <ComparisonDialog title="Before / After" description="Compare the original draft with the selected optimized arrangement."
    comparison={comparison} showChange alternativeBudgetExhausted={preview.search.alternativeBudgetExhausted} onClose={onClose}
    controls={<>
      <ProposalSelector proposals={preview.proposals} requested={preview.requestedProposals} selectedId={preview.selectedId}
        disabled={false} onSelect={onSelect}/>
      {errors.length>0&&<div className="notice">
        <strong>Before is invalid. Its placement metrics and the corresponding changes are unavailable.</strong>
        <details><summary>Original placement issues ({errors.length})</summary>
          <ul>{errors.slice(0,15).map(error=><li key={error}>{error}</li>)}</ul>
          {errors.length>15&&<p>{errors.length-15} additional issues.</p>}
        </details>
      </div>}
      <p aria-label="Object changes">{changes.moved} moved · {changes.reoriented} reoriented · {changes.newlyPlaced} newly placed · {changes.leftUnplaced} became unplaced
        {changes.added>0&&` · ${changes.added} added to inventory`}</p>
      <p className="muted">Changes are absolute. Utilization changes use percentage points (pp).</p>
    </>}
    actions={<><button onClick={()=>onInspect('before')}>Inspect Before in 3D</button>
      <button className="primary" onClick={()=>onInspect('after')}>Inspect After in 3D</button></>}/>;
}
