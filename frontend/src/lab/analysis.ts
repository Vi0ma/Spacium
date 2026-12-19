import { api } from '../api';
import { previewProject } from '../optimization';
import type { OptimizationResult, Project, Size } from '../types';

export type Analysis = { result: OptimizationResult; layout: Project; date: Date };
export type Measurement = Pick<OptimizationResult, 'metrics' | 'executionTimeMs' | 'evaluatedCandidates' | 'searchLimited'> & { size: number };
export const sizes = [10, 25, 50, 100];

export const dimensions = ({width,height,depth}: Size) => [width,height,depth].join(' × ') + ' mm';
export const ratio = (used: number, total: number) => total > 0 ? used * 100 / total : 0;

export async function analyze(project: Project): Promise<Analysis> {
  const { scenario, space, objects } = project;
  const { proposals } = await api.optimizePreviews({scenario, space, objects, maxProposals: 1});
  const result = proposals.find(p => p.result.validation.valid)?.result;
  if (!result) throw new Error(proposals.flatMap(p => p.result.validation.errors).join(' ') || 'No validated proposal returned.');
  const layout = previewProject(project, result);
  if (result.metrics.placedCount !== result.placements.length || result.metrics.unplacedCount !== result.unplaced.length)
    throw new Error('Placement counts do not match the returned inventory.');
  return { layout, result, date: new Date() };
}

// Keep every fixed placement and preserve saved order within both groups.
export function samples({objects}: Project) {
  const locked = objects.filter(box => box.locked);
  const ordered = locked.concat(objects.filter(box => !box.locked));
  return sizes.filter(n => n >= locked.length && n <= ordered.length).map(n => ordered.slice(0,n));
}

export async function benchmark(project: Project, signal: AbortSignal, record: (row: Measurement) => void) {
  for (const objects of samples(project)) {
    if (signal.aborted) return;
    const { result } = await analyze({...project, objects});
    if (signal.aborted) return;
    const { metrics, executionTimeMs, evaluatedCandidates, searchLimited } = result;
    record({size: objects.length, metrics, executionTimeMs, evaluatedCandidates, searchLimited});
  }
}

type Unplaced = OptimizationResult['unplaced'][number];
export const reasons = {
  OVERSIZED: 'Too large in permitted orientations',
  WEIGHT_CAPACITY: 'Insufficient weight capacity',
  NO_VALID_CANDIDATE: 'No valid position found',
  SEARCH_BUDGET: 'Search budget exhausted',
};

export function constraints(result: OptimizationResult) {
  const groups = new Map<Unplaced['reason'], Unplaced[]>();
  for (const item of result.unplaced) {
    const group = groups.get(item.reason) ?? [];
    group.push(item);
    groups.set(item.reason, group);
  }
  return groups;
}

export function insights(result: OptimizationResult) {
  const lines: string[] = [];
  if (!result.unplaced.length) lines.push('All inventory objects were placed successfully.');
  for (const [reason, items] of constraints(result)) {
    const count = items.length + (items.length === 1 ? ' object' : ' objects');
    const why = {
      WEIGHT_CAPACITY: 'would exceed the remaining weight limit.',
      OVERSIZED: 'exceed the space dimensions in all permitted orientations.',
      NO_VALID_CANDIDATE: 'had no valid position in this search.',
      SEARCH_BUDGET: 'remained unplaced when the search budget ran out.',
    };
    lines.push(count + ' ' + (reason === 'OVERSIZED' && items.length === 1 ? 'exceeds the space dimensions in every permitted orientation.' : why[reason]));
  }
  if (result.searchLimited) lines.push('The search reached a limit. A different search may yield different placements.');
  if (result.metrics.remainingWeightGrams === 0) lines.push('The configured weight limit was reached.');
  lines.push('Remaining volume is theoretical and does not guarantee additional placements.');
  return lines;
}
