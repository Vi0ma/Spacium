import {describe,expect,it,vi} from 'vitest';
import threeInput from '../../../samples/optimization/previews-three-input.json';
import threeResult from '../../../samples/optimization/previews-three-result.json';
import emptyResult from '../../../samples/optimization/previews-empty-result.json';
import {HttpError} from '../http';
import type {Box,OptimizationPreviewsResponse,Project,ProposalCount} from '../types';
import {buildPreview,createOptimizationPreviewState,selectedProposal} from './optimizationPreviewState';

const context={projectId:'p1',organizationId:'o1',version:7,requestId:1};
const source:Project={...threeInput,objects:threeInput.objects as Box[],id:context.projectId,name:'Unsaved name',
  version:context.version,createdAt:'',updatedAt:''};
const captured=threeResult as OptimizationPreviewsResponse;
const response=(n:ProposalCount=3):OptimizationPreviewsResponse=>({...captured,returnedProposals:n,proposals:captured.proposals.slice(0,n)});
function delayed<T>() {
  let resolve!:(value:T)=>void, reject!:(error:Error)=>void;
  const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});
  return {promise,resolve,reject};
}

describe('preview collection',()=>{
  it.each([1,2,3] as const)('rebuilds %s available proposals with a default reference selection',count=>{
    const preview=buildPreview(context,source,response(count));
    expect(preview.requestedProposals).toBe(3);
    expect(preview.proposals).toHaveLength(count);
    expect(preview.selectedId).toBe('proposal-1');
    expect(selectedProposal(preview).proposed.objects.map(box=>box.id)).toEqual(source.objects.map(box=>box.id));
  });

  it('reads the empty API fixture and preserves equal metrics for distinct layouts',()=>{
    expect(buildPreview(context,{...source,objects:[]},emptyResult as OptimizationPreviewsResponse).returnedProposals).toBe(1);
    const {proposals}=buildPreview(context,source,captured);
    expect(proposals[0].result.metrics).toEqual(proposals[1].result.metrics);
    expect(proposals[0].proposed.objects[1].position).not.toEqual(proposals[1].proposed.objects[1].position);
  });

  it('rejects mismatched counts, repeated IDs and the wrong request size',()=>{
    expect(()=>buildPreview(context,source,{...captured,returnedProposals:1})).toThrow('invalid optimization preview');
    expect(()=>buildPreview(context,source,{...captured,proposals:Array(3).fill(captured.proposals[0])})).toThrow('invalid optimization preview');
    expect(()=>buildPreview(context,source,captured,{maxProposals:2})).toThrow('invalid optimization preview');
  });

  it('preserves captured budgets and validates batch inventory consistency between proposals',()=>{
    const prototype=source.objects[0], clone={...prototype,id:'batch-copy'};
    const base=captured.proposals[0];
    const batchResult={...captured,returnedProposals:2 as const,search:{...captured.search,alternativeBudgetExhausted:true},
      proposals:[{...base,result:{...base.result,placements:[prototype,clone]}},
        {id:'proposal-2',result:{...base.result,placements:[clone,prototype]}}]};
    const batches=[{object:prototype,quantity:2}];
    const preview=buildPreview(context,{...source,objects:[]},batchResult,{batches});
    expect(preview.search).toBe(batchResult.search);
    expect(preview.proposals[1].proposed.objects.map(b=>b.id)).toEqual([prototype.id,clone.id]);
    batchResult.proposals[1].result.placements[0]={...clone,id:'wrong-copy'};
    expect(()=>buildPreview(context,{...source,objects:[]},batchResult,{batches})).toThrow('expanded inventory');
  });
});

describe('preview lifecycle',()=>{
  it('captures an independent draft, changes selection without persisting and exports only the selected snapshot',async()=>{
    const draft=structuredClone(source), request=vi.fn(async()=>captured);
    const machine=createOptimizationPreviewState(context,()=>draft,request);
    await machine.optimize(draft);
    machine.select('unrelated');
    expect(machine.acceptance()?.submitted.objects[1].position).toEqual(captured.proposals[0].result.placements[1].position);
    machine.select('proposal-2');
    expect(machine.acceptance()).toMatchObject({organizationId:'o1',submitted:{version:7,name:source.name}});
    expect(machine.acceptance()?.submitted.objects[1].position).toEqual(captured.proposals[1].result.placements[1].position);
    const state=machine.store.getState();
    expect(state.status==='ready'&&state.preview.source).not.toBe(draft);
    expect(draft).toEqual(source);
    expect(request).toHaveBeenCalledTimes(1);
    machine.clear();
    expect(machine.acceptance()).toBeUndefined();
    expect(draft).toEqual(source);
  });

  it.each(['edit','project','organization','permission'] as const)('discards a late success after %s changes',async change=>{
    let current:Project|null=source;
    const network=delayed<OptimizationPreviewsResponse>();
    const machine=createOptimizationPreviewState(context,()=>current,()=>network.promise);
    const task=machine.optimize(source);
    expect(machine.store.getState()).toMatchObject({status:'pending',context});
    current=change==='edit'?{...source,name:'New edit'}:change==='project'?{...source,id:'other'}:null;
    machine.invalidate();
    network.resolve(captured);
    await task;
    expect(machine.store.getState().status).toBe('idle');
    expect(machine.acceptance()).toBeUndefined();
  });

  it('ignores stale errors and responses after a newer request or cancellation',async()=>{
    const old=delayed<OptimizationPreviewsResponse>(),fresh=delayed<OptimizationPreviewsResponse>(),cancelled=delayed<OptimizationPreviewsResponse>();
    const request=vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise).mockReturnValueOnce(cancelled.promise);
    const machine=createOptimizationPreviewState(context,()=>source,request);
    const first=machine.optimize(source), second=machine.optimize(source);
    fresh.resolve(response(2));
    await second;
    old.reject(new Error('Obsolete network request failed'));
    await first;
    expect(machine.store.getState()).toMatchObject({status:'ready',preview:{returnedProposals:2,context:{requestId:2}}});
    const third=machine.optimize(source);
    machine.clear();
    cancelled.resolve(captured);
    await third;
    expect(machine.store.getState()).toEqual({status:'idle'});
  });

  it('reports current network and validation errors and allows retry',async()=>{
    const request=vi.fn().mockRejectedValueOnce(new TypeError('Network unavailable'))
      .mockRejectedValueOnce(new HttpError(422,'Invalid geometry')).mockResolvedValueOnce(captured);
    const machine=createOptimizationPreviewState(context,()=>source,request);
    await machine.optimize(source);
    expect(machine.store.getState()).toMatchObject({status:'error',error:{message:'Network unavailable'}});
    await machine.optimize(source);
    expect(machine.store.getState()).toMatchObject({status:'error',error:{status:422,message:'Invalid geometry'}});
    await machine.optimize(source);
    expect(machine.store.getState().status).toBe('ready');
  });

  it('does no network work for an out-of-scope or read-only draft',async()=>{
    const request=vi.fn();
    await createOptimizationPreviewState(context,()=>null,request).optimize(source);
    await createOptimizationPreviewState({...context,projectId:'other'},()=>source,request).optimize(source);
    expect(request).not.toHaveBeenCalled();
  });
});
