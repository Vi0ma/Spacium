import {useEffect,useMemo} from 'react';
import {useStore} from 'zustand';
import {api} from '../api';
import {canEditOrganization,useSession} from '../session';
import {useEditor} from '../store';
import {createOptimizationPreviewState,selectedProposal} from './optimizationPreviewState';

export function useOptimizationPreview(projectId?:string,organizationId?:string|null) {
  const state=useMemo(()=>createOptimizationPreviewState(
    {projectId:projectId??'',organizationId:organizationId??''},
    ()=>{
      const editor=useEditor.getState(), {session,switching}=useSession.getState();
      return !switching && organizationId && editor.scope===organizationId && session?.activeOrganizationId===organizationId
        && canEditOrganization(session) && editor.project?.id===projectId ? editor.project : null;
    },
    api.optimizePreviews,
  ),[projectId,organizationId]);
  useEffect(()=>{
    const unsubscribeEditor=useEditor.subscribe(state.invalidate);
    const unsubscribeSession=useSession.subscribe(state.invalidate);
    state.invalidate();
    return ()=>{unsubscribeEditor();unsubscribeSession();state.clear();};
  },[state]);

  const snapshot=useStore(state.store);
  const preview=snapshot.status==='ready'?snapshot.preview:null;
  return {
    preview, selected:preview?selectedProposal(preview):null,
    error:snapshot.status==='error'?snapshot.error:null, pending:snapshot.status==='pending',
    optimize:state.optimize, select:state.select, acceptance:state.acceptance, clear:state.clear,
  };
}
