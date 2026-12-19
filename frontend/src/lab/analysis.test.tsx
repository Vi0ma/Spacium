import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import input from '../../../samples/optimization/previews-three-input.json';
import output from '../../../samples/optimization/previews-three-result.json';
import { api } from '../api';
import { canEditOrganization, type Session } from '../session';
import type { Project, OptimizationPreviewsResponse, OptimizationResult } from '../types';
import { ProjectWorkspace } from './OptimizationLab';
import { analyze, benchmark, constraints, insights, ratio, samples } from './analysis';
import { Results } from './Results';

const project: Project = {...input,objects:input.objects as Project['objects'],id:'truck',version:1,
  name:'Truck load',createdAt:'',updatedAt:''};
const response = output as OptimizationPreviewsResponse;
const result = response.proposals[0].result;

afterEach(() => {
  vi.restoreAllMocks();
});

it('uses one preview without writing to the snapshot and displays validated results',async () => {
  const preview = vi.spyOn(api,'optimizePreviews').mockResolvedValue(response);
  const before = structuredClone(project);
  const analysis = await analyze(project);
  expect(preview).toHaveBeenCalledWith({scenario:project.scenario,space:project.space,objects:project.objects,maxProposals:1});
  expect(analysis.result).toBe(result);
  expect(project).toEqual(before);
  const html = renderToStaticMarkup(<Results analysis={analysis} rows={[]} report/>);
  expect(html).toContain('Optimization Analysis Report');
  expect(html).toContain('13.333%');
  expect(html).toContain(result.algorithm);
  expect(html).not.toContain('Benchmark results');
});

it('shows validation failures and never accepts incomplete inventory',async () => {
  const invalid = {...result,validation:{...result.validation,valid:false,errors:['Invalid constraints']}};
  vi.spyOn(api,'optimizePreviews')
    .mockResolvedValueOnce({...response,proposals:[{id:'1',result:invalid}]})
    .mockResolvedValueOnce(response);
  await expect(analyze(project)).rejects.toThrow('Invalid constraints');
  await expect(analyze({...project,objects:[]})).rejects.toThrow('inventory');
});

it('calculates placement and weight percentages without dividing by zero', () => {
  expect(ratio(49,50)).toBe(98);
  expect(ratio(448000,24000000)).toBeCloseTo(1.867);
  expect(ratio(0,0)).toBe(0);
});

it('groups actual rejection codes and derives deterministic insights', () => {
  const codes: OptimizationResult['unplaced'][number]['reason'][] =
    ['OVERSIZED','WEIGHT_CAPACITY','SEARCH_BUDGET','NO_VALID_CANDIDATE','NO_VALID_CANDIDATE'];
  const partial = {...result,searchLimited:true,unplaced:codes.map(reason=>({reason,object:project.objects[0],explanation:''}))};
  expect(constraints(partial).get('NO_VALID_CANDIDATE')).toHaveLength(2);
  const lines = insights(partial);
  expect(lines).toEqual(insights(partial));
  expect(lines.join(' ')).toContain('2 objects had no valid position');
  expect(lines.join(' ')).toContain('weight limit');
  expect(lines.join(' ')).toContain('search budget');
  expect(lines.join(' ')).toContain('space dimensions');
  expect(insights({...result,unplaced:[]})[0]).toContain('All inventory');
});

const inventory = Array.from({length:51},(_,i)=>({...project.objects[0],id:String(i),locked:i===50}));
it('keeps locks, uses nested saved-order samples and never pads inventory', () => {
  const groups = samples({...project,objects:inventory});
  expect(groups.map(g=>g.length)).toEqual([10,25,50]);
  expect(groups[0][0]).toBe(inventory[50]);
  expect(groups[1].slice(0,10)).toEqual(groups[0]);
  expect(new Set(groups[2]).size).toBe(50);
  expect(samples({...project,objects:inventory.map(o=>({...o,locked:true}))})).toEqual([]);
});

it('discards an in-flight response after cancellation and launches no more requests',async () => {
  const controller = new AbortController();
  const record = vi.fn();
  const preview = vi.spyOn(api,'optimizePreviews').mockImplementation(async ({objects})=>{
    controller.abort();
    const placements = objects.map(o=>({...o,unplaced:false}));
    return {...response,proposals:[{id:'one',result:{...result,placements,unplaced:[],
      metrics:{...result.metrics,placedCount:objects.length,unplacedCount:0}}}]};
  });
  await benchmark({...project,objects:inventory},controller.signal,record);
  expect(preview).toHaveBeenCalledTimes(1);
  expect(record).not.toHaveBeenCalled();
});

it('denies viewers access to analysis and report controls', () => {
  const session: Session = {activeOrganizationId:'org',organizations:[{id:'org',name:'Team',role:'VIEWER'}],
    userId:'viewer',displayName:'Viewer',email:''};
  const html = renderToStaticMarkup(<ProjectWorkspace project={project} editable={canEditOrganization(session)}/>);
  expect(html).toContain('Editor access is required');
  expect(html).not.toContain('Run Analysis');
  expect(html).not.toContain('Run Benchmark');
  expect(html).not.toContain('Print / Save as PDF');
});
