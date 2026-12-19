import {createStore} from 'zustand/vanilla';
import {previewProject} from '../optimization';
import type {
  OptimizationPreviewSearch, OptimizationPreviewsRequest, OptimizationPreviewsResponse, OptimizationProposal,
  Project, ProposalCount,
} from '../types';

export interface PreviewContext {
  projectId: string;
  organizationId: string;
  version: number;
  requestId: number;
}

export interface ReconstructedProposal extends OptimizationProposal { proposed: Project }
export interface Preview {
  context: PreviewContext;
  source: Project;
  proposals: ReconstructedProposal[];
  selectedId: string;
  requestedProposals: ProposalCount;
  returnedProposals: ProposalCount;
  search: OptimizationPreviewSearch;
}

type State = {status:'idle'} | {status:'pending';context:PreviewContext} |
  {status:'ready';preview:Preview} | {status:'error';error:Error};
type Options = Pick<OptimizationPreviewsRequest,'batches'|'maxProposals'>;

export function selectedProposal(preview:Preview) {
  return preview.proposals.find(proposal=>proposal.id===preview.selectedId)!;
}

export function buildPreview(
  context:PreviewContext, source:Project, response:OptimizationPreviewsResponse, options:Options={},
):Preview {
  const {requestedProposals,returnedProposals,search}=response;
  if (requestedProposals!==(options.maxProposals??3) || ![1,2,3].includes(returnedProposals) ||
      returnedProposals>requestedProposals || !Array.isArray(response.proposals) ||
      response.proposals.length!==returnedProposals ||
      response.proposals.some(({id,result},index)=>id!==`proposal-${index+1}` || !result?.metrics)
      || typeof search?.alternativeBudgetExhausted!=='boolean') {
    throw new Error('The server returned an invalid optimization preview.');
  }
  const proposals=response.proposals.map(proposal=>({
    ...proposal,proposed:previewProject(source,proposal.result,options.batches??[]),
  }));
  const inventory=proposals[0].proposed.objects.map(box=>box.id);
  if (proposals.some(proposal=>proposal.proposed.objects.some((box,index)=>box.id!==inventory[index]))) {
    throw new Error('Optimization proposals disagree on the expanded inventory.');
  }
  return {context,source,proposals,selectedId:proposals[0].id,requestedProposals,returnedProposals,search};
}

/** Owns only the transient result. Draft, selection and history in the editor store remain separate. */
export function createOptimizationPreviewState(
  scope:Pick<PreviewContext,'projectId'|'organizationId'>,
  currentDraft:()=>Project|null,
  request:(draft:OptimizationPreviewsRequest)=>Promise<OptimizationPreviewsResponse>,
) {
  const store=createStore<State>(()=>({status:'idle'}));
  let latest=0;
  let activeDraft:Project|null=null;
  function clear() {
    latest++;
    activeDraft=null;
    store.setState({status:'idle'},true);
  }
  function invalidate() {
    if (activeDraft && activeDraft!==currentDraft()) clear();
  }
  async function optimize(draft:Project, options:Options={}) {
    if (draft.id!==scope.projectId || currentDraft()!==draft) return;
    const context={...scope,version:draft.version,requestId:++latest};
    activeDraft=draft;
    store.setState({status:'pending',context},true);
    const stillCurrent=()=> latest===context.requestId && currentDraft()===draft;
    try {
      const source=structuredClone(draft);
      const submittedOptions=structuredClone(options);
      const response=await request({scenario:source.scenario,space:source.space,objects:source.objects,...submittedOptions});
      if (stillCurrent()) {
        store.setState({status:'ready',preview:buildPreview(context,source,response,submittedOptions)},true);
      }
    } catch (error) {
      if (stillCurrent()) store.setState({status:'error',error:error instanceof Error?error:new Error('Optimization failed.')},true);
    } finally {
      if (latest===context.requestId) invalidate();
    }
  }
  function select(id:string) {
    invalidate();
    const state=store.getState();
    if (state.status==='ready' && state.preview.selectedId!==id && state.preview.proposals.some(p=>p.id===id)) {
      store.setState({status:'ready',preview:{...state.preview,selectedId:id}},true);
    }
  }
  function acceptance() {
    invalidate();
    const state=store.getState();
    if (state.status==='ready' && activeDraft) {
      return {submitted:selectedProposal(state.preview).proposed,source:activeDraft,organizationId:scope.organizationId};
    }
  }
  return {store,optimize,select,acceptance,clear,invalidate};
}
