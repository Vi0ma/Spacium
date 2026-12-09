import {describe,expect,it} from 'vitest';
import input from '../../../../samples/optimization/previews-three-input.json';
import output from '../../../../samples/optimization/previews-three-result.json';
import empty from '../../../../samples/optimization/previews-empty-result.json';
import type {Box,OptimizationPreviewsResponse,Project} from '../../types';
import {buildPreview,createOptimizationPreviewState} from '../optimizationPreviewState';
import {buildBeforeAfter,inspectionProject,poseChanges,prepareBefore} from './beforeAfterModel';

const ctx={projectId:'p',organizationId:'o',requestId:1,version:7};
const box=(input.objects as Box[])[0];
const draft:Project={...input,id:'p',name:'Unsaved',version:7,createdAt:'',updatedAt:'',
  objects:(input.objects as Box[]).map(item=>({...item,unplaced:true}))};
const result=output as OptimizationPreviewsResponse;

describe('Before / After',()=>{
  it('always derives After from the active selection and preserves the independent original snapshot',async()=>{
    const source=structuredClone(draft);
    const live=createOptimizationPreviewState(ctx,()=>source,async()=>result);
    await live.optimize(source);
    const first=live.store.getState();
    if(first.status!=='ready')throw new Error('Expected preview');
    expect(first.preview.source).not.toBe(source);
    const before=prepareBefore(first.preview.source);
    const a=buildBeforeAfter(first.preview,before);
    live.select('proposal-2');
    const second=live.store.getState();
    if(second.status!=='ready')throw new Error('Expected preview');
    const b=buildBeforeAfter(second.preview,before);
    expect(second.preview.context).toEqual(first.preview.context);
    expect(inspectionProject(second.preview,'before')).toBe(first.preview.source);
    expect(inspectionProject(second.preview,'after')).toBe(live.acceptance()?.submitted);
    expect(a.comparison.frame).toEqual(b.comparison.frame);
    expect(a.comparison.cards[0]).toEqual(b.comparison.cards[0]);
    expect(a.comparison.cards[1]).not.toEqual(b.comparison.cards[1]);
    expect(source).toEqual(draft);
    expect(()=>buildBeforeAfter(second.preview,prepareBefore(structuredClone(draft)))).toThrow('does not belong');
  });

  it('formats absolute changes and percentage points without ranking arrangements',()=>{
    const preview=buildPreview(ctx,draft,result);
    const {comparison,changes}=buildBeforeAfter(preview);
    expect(changes).toEqual({moved:0,reoriented:0,newlyPlaced:3,leftUnplaced:0,added:0});
    expect(comparison.rows.find(r=>r.label==='Gross volume utilization')?.values).toEqual(['0%','13.33%','+13.33 pp']);
    expect(comparison.rows.find(r=>r.label==='Objects unplaced')?.values).toEqual(['3','0','-3']);
    expect(comparison.rows.find(r=>r.label==='Load used')?.values).toEqual(['0 kg','0.3 kg','+0.3 kg']);
  });

  it('keeps zero metric changes when two valid configurations have different geometry',()=>{
    const placed={...draft,objects:result.proposals[0].result.placements};
    const preview={...buildPreview(ctx,placed,result),selectedId:'proposal-2'};
    const {comparison,changes}=buildBeforeAfter(preview);
    expect(comparison.rows.find(row=>row.label==='Gross volume utilization')?.values).toEqual(['13.33%','13.33%','0 pp']);
    expect(comparison.cards[0].layers.get(0)).not.toEqual(comparison.cards[1].layers.get(0));
    expect(changes.moved).toBeGreaterThan(0);
  });

  it('keeps out-of-bounds or overlapping source geometry but suppresses its placement metrics',()=>{
    const bad={...draft,objects:draft.objects.map(item=>({...item,unplaced:false,position:{x:-20,y:0,z:0}}))};
    const preview=buildPreview(ctx,bad,result);
    const {comparison,errors}=buildBeforeAfter(preview);
    expect(errors).toEqual(expect.arrayContaining([expect.stringContaining('outside'),expect.stringContaining('overlaps')]));
    expect(comparison.cards[0].layers.get(0)?.[0].points).toMatch(/^-20,0/);
    expect(parseFloat(comparison.frame.viewBox)).toBeLessThan(-20);
    expect(comparison.rows.find(r=>r.label==='Objects placed')?.values).toEqual(['Unavailable','3','Unavailable']);
    expect(comparison.cards[0].invalid).toBe(true);
  });

  it('keeps zero changes for empty and identical locked snapshots',()=>{
    const preview=buildPreview(ctx,{...draft,objects:[]},empty as OptimizationPreviewsResponse);
    const model=buildBeforeAfter(preview);
    expect(model.comparison.rows.find(r=>r.label==='Objects placed')?.values).toEqual(['0','0','0']);
    const locked={...box,locked:true};
    const same={...draft,objects:[locked]};
    expect(poseChanges(same,structuredClone(same))).toEqual({moved:0,reoriented:0,newlyPlaced:0,leftUnplaced:0,added:0});
  });

  it('distinguishes physical reorientation, loss of placement and motion from equivalent poses',()=>{
    const cube={...box,id:'cube',size:{width:40,height:40,depth:40},geometry:{type:'BOX',width:40,height:40,depth:40}} satisfies Box;
    const chair={...box,id:'f',furniture:{assetId:'chair',dimensions:box.size},rotationYDegrees:37.5};
    const lost={...box,id:'lost'};
    const before={...draft,objects:[box,cube,chair,lost]};
    const after:Project={...draft,objects:[
      {...box,position:{x:40,y:0,z:0},orientation:'ZYX' as const},
      {...cube,orientation:'ZYX' as const,position:{x:1e-8,y:0,z:0}},
      {...chair,rotationYDegrees:307.5,orientation:'ZYX' as const},
      {...lost,unplaced:true},
    ]};
    expect(poseChanges(before,after)).toEqual({moved:1,reoriented:1,newlyPlaced:0,leftUnplaced:1,added:0});
    after.objects[2]={...chair,rotationYDegrees:45};
    expect(poseChanges(before,after).reoriented).toBe(2);
  });
});
