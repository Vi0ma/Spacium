import type { Size, Space } from '../types';
import { customSpace, rectangle } from '../spaces/model';

export const scenarioPresets = {
  box: {name:'Box Packing', size:{width:600,height:400,depth:400}, maxWeightGrams:20_000, wallThickness:3},
  room: {name:'Room & Furniture', size:{width:5200,height:2700,depth:4200}},
  warehouse: {name:'Warehouse Layout', size:{width:24000,height:6000,depth:16000}},
} satisfies Record<string,{name:string;size:Size;maxWeightGrams?:number;wallThickness?:number}>;

export type ScenarioPreset = keyof typeof scenarioPresets;

export function readScenarioPreset(scenario: string | null, preset: string | null): ScenarioPreset | null {
  return scenario === 'CUSTOM' && preset && Object.hasOwn(scenarioPresets,preset) ? preset as ScenarioPreset : null;
}

export function presetSpace(id: ScenarioPreset): Space {
  const {name,size,...options} = scenarioPresets[id];
  const base = customSpace();
  return {
    ...base,
    size:{...size},
    maxWeightGrams:'maxWeightGrams' in options ? options.maxWeightGrams : base.maxWeightGrams,
    definition:{
      ...base.definition!,
      name,
      wallThickness:'wallThickness' in options ? options.wallThickness : base.definition!.wallThickness,
      footprint:rectangle(size.width,size.depth),
    },
  };
}

export function scenarioDisplayName(id: string, fallback: string) {
  return id === 'PALLET' ? 'Pallet Loading' : fallback;
}
