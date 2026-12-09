import {useId,useMemo} from 'react';
import type {ReconstructedProposal} from '../optimizationPreviewState';
import {buildComparison} from './comparisonModel';
import {ComparisonDialog} from './ComparisonDialog';

interface Props {
  proposals:readonly ReconstructedProposal[];
  selectedId:string;
  alternativeBudgetExhausted:boolean;
  onSelect:(id:string)=>void;
  onClose:()=>void;
  onInspect:()=>void;
  onBeforeAfter?:()=>void;
}

export function ProposalComparison({proposals,selectedId,alternativeBudgetExhausted,onSelect,onClose,onInspect,onBeforeAfter}:Props) {
  const group=useId();
  const comparison=useMemo(()=>buildComparison(proposals),[proposals]);
  return <ComparisonDialog title="Compare arrangements"
    description={proposals.length===1?'The search found one arrangement and no distinct alternative.':`${proposals.length} arrangements found.`}
    comparison={comparison} alternativeBudgetExhausted={alternativeBudgetExhausted} onClose={onClose}
    selectedId={selectedId} cardLabel={card=><label><input type="radio" name={group} value={card.id}
      checked={card.id===selectedId} onChange={()=>onSelect(card.id)}/> {card.title}</label>}
    actions={<>{onBeforeAfter&&<button onClick={onBeforeAfter}>Before / After</button>}
      <button className="primary" onClick={onInspect}>Inspect selected in 3D</button></>}/>;
}
