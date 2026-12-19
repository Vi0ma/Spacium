import type {OptimizationProposal,ProposalCount} from '../types';

interface Props {
  proposals: OptimizationProposal[];
  requested: ProposalCount;
  selectedId: string;
  disabled: boolean;
  onSelect: (id:string)=>void;
}

export function ProposalSelector({proposals,requested,selectedId,disabled,onSelect}:Props) {
  const count=proposals.length;
  return <div className="optimization-proposal-picker">
    <p role="status">{count} {count===1?'proposal':'proposals'} found{count<requested?` out of ${requested} requested`:''}.</p>
    {count>1&&<label>Arrangement proposal{' '}
      <select value={selectedId} disabled={disabled} onChange={e=>onSelect(e.target.value)}>
        {proposals.map((proposal,index)=><option key={proposal.id} value={proposal.id}>
          Proposal {index+1}{index===0?' (reference)':''}
        </option>)}
      </select>
    </label>}
  </div>;
}
