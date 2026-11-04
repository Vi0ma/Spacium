import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../api';
import { useEditor } from '../store';
import { previewProject } from '../optimization';
import type { OptimizationResult, Project } from '../types';

export interface Preview {source:Project; proposed:Project; result:OptimizationResult}
export function useOptimizationPreview() {
  const [preview,setPreview]=useState<Preview|null>(null);
  const [error,setError]=useState<Error|null>(null);
  const mutation=useMutation({
    mutationFn:(submitted:Project)=>api.optimize(submitted),
    onSuccess:(result,submitted)=>{
      if(useEditor.getState().project!==submitted){setError(new Error('The editor changed during calculation. Optimize the current draft again.'));return;}
      try {setPreview({source:submitted,proposed:previewProject(submitted,result),result});}
      catch(e){setError(e instanceof Error?e:new Error('Invalid optimization response'));}
    },
  });
  return {preview,error:error||mutation.error,pending:mutation.isPending,
    optimize:(project:Project)=>{setError(null);mutation.mutate(project);},
    clear:()=>{setPreview(null);setError(null);mutation.reset();}};
}
