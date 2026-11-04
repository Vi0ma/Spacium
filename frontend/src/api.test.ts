import { afterEach,expect,it,vi } from 'vitest';
import { api } from './api';
import type { Project } from './types';
afterEach(()=>vi.unstubAllGlobals());
it('sends only writable fields when saving a loaded project',async()=>{
  const project:Project={id:'project-id',name:'Plan',scenario:'TRUCK',space:{size:{width:100,height:100,depth:100},maxWeightGrams:1000},objects:[],version:2,createdAt:'2026-10-28T00:00:00Z',updatedAt:'2026-10-28T00:00:00Z'};
  const fetchMock=vi.fn().mockImplementation(async(url:string)=>({ok:true,status:200,json:async()=>url.endsWith('/auth/csrf')?{token:'test-csrf-token'}:project,text:async()=>JSON.stringify(project)}));vi.stubGlobal('fetch',fetchMock);
  await api.save(project.id,project);
  const call=fetchMock.mock.calls.find(c=>c[0]==='/api/projects/project-id')!;
  const body=JSON.parse(call[1].body);
  expect(body).toEqual({name:project.name,scenario:project.scenario,space:project.space,objects:[],version:2});
  expect(call[1].headers['X-CSRF-TOKEN']).toBe('test-csrf-token');
});
