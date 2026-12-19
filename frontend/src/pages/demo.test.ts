import {it,expect} from 'vitest';
import {demo} from './DemoPicker';
import {spaceErrors,spacePlacementErrors} from '../spaces/model';

it.each(['truck','room','warehouse'] as const)('builds independent valid %s projects',kind=>{
  const first=demo(kind),second=demo(kind);
  expect(spaceErrors(first.space)).toEqual([]);
  expect(new Set([...first.objects,...second.objects].map(o=>o.id)).size).toBe(first.objects.length*2);
  first.objects.forEach(o=>expect(spacePlacementErrors(first.space,o)).toEqual([]));
});
