import {afterEach,expect,it,vi} from 'vitest';
import input from '../../samples/optimization/previews-three-input.json';
import output from '../../samples/optimization/previews-three-result.json';
import {api} from './api';
import {resetCsrf} from './http';
import {useSession} from './session';
import type {OptimizationPreviewsRequest,ProjectWrite} from './types';

afterEach(()=>{vi.unstubAllGlobals();resetCsrf();useSession.getState().setSession(null);});

it('shares the authenticated HTTP adapter and preserves the singular request contract',async()=>{
  useSession.getState().setSession({userId:'u',email:'',displayName:'',activeOrganizationId:'org',organizations:[]});
  const fetch=vi.fn()
    .mockResolvedValueOnce(Response.json({token:'token'}))
    .mockResolvedValueOnce(Response.json(output))
    .mockResolvedValueOnce(Response.json(output.proposals[0].result));
  vi.stubGlobal('fetch',fetch);
  const draft:OptimizationPreviewsRequest={...input,objects:input.objects as OptimizationPreviewsRequest['objects']};
  const batch={object:draft.objects[0],quantity:2};
  const result=await api.optimizePreviews({...draft,batches:[batch],maxProposals:2});
  expect(result).toEqual(output);
  const [url,options]=fetch.mock.calls[1];
  expect(url).toBe('/api/optimizations/previews');
  expect(options).toMatchObject({method:'POST',credentials:'same-origin',headers:{'X-Organization-ID':'org','X-CSRF-TOKEN':'token'}});
  expect(JSON.parse(options.body)).toEqual({...draft,batches:[batch],maxProposals:2});
  const legacy:ProjectWrite={...draft,name:'Legacy',version:7};
  expect(await api.optimize(legacy)).toEqual(output.proposals[0].result);
  expect(fetch.mock.calls[2][0]).toBe('/api/optimizations/preview');
  expect(JSON.parse(fetch.mock.calls[2][1].body)).toEqual({scenario:draft.scenario,space:draft.space,objects:draft.objects});
});
