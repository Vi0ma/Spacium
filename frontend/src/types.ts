import type {GeometryDefinition,Appearance} from './shapes/geometry';
export type Orientation = 'XYZ'|'XZY'|'YXZ'|'YZX'|'ZXY'|'ZYX';
export const orientations: Orientation[] = ['XYZ','XZY','YXZ','YZX','ZXY','ZYX'];
export interface Size {width:number; height:number; depth:number}
export interface Space {size:Size; maxWeightGrams:number;definition?:import('./spaces/model').SpaceDefinition}
export interface Item {name:string; sku:string; size:Size; weightGrams:number; quantity:number; category:string; allowedOrientations:Orientation[]; stackable:boolean; fragile:boolean}
export interface Box extends Omit<Item,'quantity'|'category'> {id:string; furniture?:import('./furniture/model').FurnitureReference; geometry?:GeometryDefinition;appearance?:Appearance; instanceReference?:string; description?:string; orientation:Orientation; rotationYDegrees?:number; position:{x:number;y:number;z:number}; locked?:boolean; unplaced?:boolean}
export interface Project {id:string; name:string; scenario:string; space:Space; objects:Box[]; version:number; createdAt:string; updatedAt:string}
export type ProjectWrite = Pick<Project,'name'|'scenario'|'space'|'objects'|'version'>;
export interface Scenario {id:string; name:string; description:string; available:boolean; defaults:Space|null}
export interface LibraryItem {id:string; item:Item}
export interface OptimizationMetrics {placedCount:number;unplacedCount:number;usedVolumeMm3:number;availableVolumeMm3:number;remainingVolumeMm3:number;utilizationPercent:number;loadedWeightGrams:number;remainingWeightGrams:number}
export interface OptimizationResult {
  algorithm:string; spaceMetrics?:{grossFloorAreaMm2:number;usableFloorAreaMm2:number;heightMm:number;grossVolumeMm3:number;usableVolumeApproxMm3:number;approximation:string}; placements:Box[];
  unplaced:{object:Box;reason:'WEIGHT_CAPACITY'|'OVERSIZED'|'NO_VALID_CANDIDATE'|'SEARCH_BUDGET';explanation:string}[];
  metrics:OptimizationMetrics; executionTimeMs:number; evaluatedCandidates:number; generatedCandidates?:number; collisionChecks?:number; searchLimited:boolean;
  validation:{valid:boolean;errors:string[];constraints:string[];limitations:string[]};
}
export type ProposalCount = 1 | 2 | 3;
export interface OptimizationBatch { object: Box; quantity: number }
export type OptimizationPreviewsRequest = Pick<ProjectWrite,'scenario'|'space'|'objects'> & {
  batches?: OptimizationBatch[] | null;
  maxProposals?: ProposalCount | null;
};
export interface OptimizationProposal { id: string; result: OptimizationResult }
export interface OptimizationPreviewSearch {
  maxCandidatePoints: number;
  maxReferenceEvaluations: number;
  maxAlternativeEvaluations: number;
  maxAlternativeContactOperations: number;
  alternativeAttempts: number;
  alternativeEvaluations: number;
  alternativeContactOperations: number;
  alternativeBudgetExhausted: boolean;
}
export interface OptimizationPreviewsResponse {
  requestedProposals: ProposalCount;
  returnedProposals: ProposalCount;
  proposals: OptimizationProposal[];
  search: OptimizationPreviewSearch;
}
