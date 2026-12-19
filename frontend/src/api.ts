import { useQuery } from '@tanstack/react-query';
import type { Project, ProjectWrite, Scenario, LibraryItem, Item, OptimizationResult, OptimizationPreviewsRequest, OptimizationPreviewsResponse } from './types';
import {HttpError,request} from './http';
import {useSession} from './session';
import type {SavedShape,ShapeTemplate} from './shapes/geometry';
export const api={
  projects:()=>request<Project[]>('/projects'), project:(id:string)=>request<Project>('/projects/'+id),
  create:(data:ProjectWrite)=>request<Project>('/projects','POST',data),
  save:(id:string,data:ProjectWrite)=>request<Project>('/projects/'+id,'PUT',{name:data.name,scenario:data.scenario,space:data.space,objects:data.objects,version:data.version}),
  duplicate:(id:string)=>request<Project>('/projects/'+id+'/duplicate','POST'),
  delete:(id:string)=>request<void>('/projects/'+id,'DELETE'),
  scenarios:()=>request<Scenario[]>('/scenarios'), library:()=>request<LibraryItem[]>('/library'),
  addItem:(data:Item)=>request<LibraryItem>('/library','POST',data),
  shapes:()=>request<SavedShape[]>('/shapes'),
  shape:(id:string)=>request<SavedShape>('/shapes/'+id),
  saveShape:(id:string|null,template:ShapeTemplate,version:number)=>request<SavedShape>(id?'/shapes/'+id:'/shapes',id?'PUT':'POST',{template,version}),
  duplicateShape:(id:string)=>request<SavedShape>('/shapes/'+id+'/duplicate','POST'),
  deleteShape:(id:string,version:number)=>request<void>('/shapes/'+id+'?version='+version,'DELETE'),
  optimize:(data:ProjectWrite)=>request<OptimizationResult>('/optimizations/preview','POST',{scenario:data.scenario,space:data.space,objects:data.objects}),
  optimizePreviews:({scenario,space,objects,batches,maxProposals}:OptimizationPreviewsRequest)=>
    request<OptimizationPreviewsResponse>('/optimizations/previews','POST',{scenario,space,objects,batches,maxProposals})
      .catch(error=>{
        if(error instanceof HttpError&&error.status===404){
          throw new HttpError(404,'Optimization proposals are unavailable on the connected server. Use a backend that supports multiple proposals.');
        }
        throw error;
      }),
};
export const useProjects=()=>{const id=useSession(s=>s.session?.activeOrganizationId);return useQuery({queryKey:['organization',id,'projects'],queryFn:api.projects,enabled:!!id});};
export const useScenarios=()=>{const id=useSession(s=>s.session?.activeOrganizationId);return useQuery({queryKey:['organization',id,'scenarios'],queryFn:api.scenarios,staleTime:Infinity,enabled:!!id});};
export const useLibrary=()=>{const id=useSession(s=>s.session?.activeOrganizationId);return useQuery({queryKey:['organization',id,'library'],queryFn:api.library,enabled:!!id});};
export const useShapes=()=>{const id=useSession(s=>s.session?.activeOrganizationId);return useQuery({queryKey:['organization',id,'shapes'],queryFn:api.shapes,enabled:!!id});};
