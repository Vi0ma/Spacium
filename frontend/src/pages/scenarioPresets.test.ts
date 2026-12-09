import { describe, expect, it } from 'vitest';
import { spaceErrors } from '../spaces/model';
import { presetSpace, readScenarioPreset, scenarioDisplayName, scenarioPresets } from './scenarioPresets';

describe('guided scenario setup', () => {
  it.each(['box','room','warehouse'] as const)('builds a valid, independent %s floorplan', id => {
    const space = presetSpace(id);
    expect(spaceErrors(space)).toEqual([]);
    expect(space.size).toEqual(scenarioPresets[id].size);
    expect(Math.max(...space.definition!.footprint.map(point=>point.x))).toBe(space.size.width);
    expect(Math.max(...space.definition!.footprint.map(point=>point.z))).toBe(space.size.depth);
    space.size.width=1;
    expect(presetSpace(id).size.width).toBe(scenarioPresets[id].size.width);
  });

  it('only accepts known presets explicitly paired with Custom Space', () => {
    expect(readScenarioPreset('CUSTOM','room')).toBe('room');
    expect(readScenarioPreset('TRUCK','room')).toBeNull();
    expect(readScenarioPreset(null,'box')).toBeNull();
    expect(readScenarioPreset('CUSTOM','constructor')).toBeNull();
    expect(readScenarioPreset('CUSTOM',null)).toBeNull();
  });

  it('uses a frontend label for the unchanged PALLET scenario ID', () => {
    expect(scenarioDisplayName('PALLET','Pallet Optimization')).toBe('Pallet Loading');
    expect(scenarioDisplayName('TRUCK','Truck Loading')).toBe('Truck Loading');
  });
});
