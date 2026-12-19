import {notify} from '../ui/Feedback';
import {PlanImport} from '../spaces/PlanImport';
import {SpaceBuilder} from '../spaces/SpaceBuilder';
import {customSpace,spaceErrors} from '../spaces/model';
import { scopedKey, useCanEdit } from '../session';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check } from 'lucide-react';
import { api, useScenarios } from '../api';
import { Empty, ErrorState, Loading, SpaceFields } from '../components';
import type { Space } from '../types';
import { SpaceDrawing } from '../ui/SpaceDrawing';
import { presetSpace, readScenarioPreset, scenarioDisplayName, scenarioPresets } from './scenarioPresets';

export { ProjectList } from './ProjectIndex';

export function CreateProject(){
  const canEdit=useCanEdit();const query=useScenarios(),[params]=useSearchParams(),navigate=useNavigate(),client=useQueryClient();
  const [name,setName]=useState(''),[scenario,setScenario]=useState(params.get('scenario')||'TRUCK'),[space,setSpace]=useState<Space|null>(null),[importing,setImporting]=useState(false);
  const [preset,setPreset]=useState(()=>readScenarioPreset(params.get('scenario'),params.get('preset')));
  const spaceSetup = useRef<HTMLElement>(null);
  useEffect(() => {
    if (importing) spaceSetup.current?.scrollIntoView({block:'start'});
  }, [importing]);
  const selected=query.data?.find(s=>s.id===scenario&&s.available)||query.data?.find(s=>s.available);
  const activePreset=selected?.id==='CUSTOM' ? preset : null;
  const presetName=activePreset ? scenarioPresets[activePreset].name : null;
  const currentSpace=space||(selected?.id==='CUSTOM' ? activePreset ? presetSpace(activePreset) : customSpace() : selected?.defaults);
  const mutation=useMutation({retry:false,networkMode:'always',mutationFn:()=>api.create({name,scenario:selected!.id,space:currentSpace!,objects:[],version:0}),onSuccess:p=>{client.invalidateQueries({queryKey:scopedKey('projects')});notify('Project created');navigate('/studio/'+p.id);}});
  if(!canEdit)return <Empty>Your role is view only. Ask an owner or administrator for editor access.</Empty>;
  return <div className="blueprint-creation">
    <header className="page-title">
      <div><h1>Configure space</h1>{presetName&&<p><strong>{presetName}</strong> guided preset. Starts as Custom Space with editable dimensions.</p>}</div>
    </header>
    {query.isPending ? <Loading/> : query.isError ? <ErrorState error={query.error} retry={()=>query.refetch()}/> :
      <form className="blueprint-setup" onSubmit={e=>{e.preventDefault();if(selected&&currentSpace&&!importing&&!mutation.isPending&&!spaceErrors(currentSpace).length&&name.trim())mutation.mutate();}}>
        <div className="blueprint-setup-fields">
          <section className="blueprint-setup-section setup-identity">
            <label className="field">Project name<input required name="project-name" autoComplete="off" maxLength={120} value={name} placeholder="e.g. Atlantic route — October shipment" onChange={e=>setName(e.target.value)}/></label>
          </section>
          <section className="blueprint-setup-section setup-scenario">
            <h2>Select a scenario</h2>
            <div className="blueprint-scenarios">{query.data.filter(s=>s.available).map(s=>
              <button type="button" key={s.id} className="blueprint-scenario" aria-pressed={s.id===selected?.id}
                onClick={()=>{if(activePreset&&s.id===selected?.id)return;setPreset(null);setScenario(s.id);setSpace(null);setImporting(false);}}>
                <span className="blueprint-scenario-drawing">
                  {(s.defaults || s.id==='CUSTOM') && <SpaceDrawing compact space={s.id==='CUSTOM' ? customSpace() : s.defaults!} scenario={s.id}/>}
                </span>
                <span><strong>{scenarioDisplayName(s.id,s.name)}</strong><small>{s.description}</small></span>
                {s.id===selected?.id && <Check size={18} aria-hidden="true"/>}
              </button>)}</div>
          </section>
          <section className="blueprint-setup-section blueprint-space-setup" ref={spaceSetup}>
            <h2>{selected?.id === 'CUSTOM' ? 'Space definition' : 'Envelope dimensions'}</h2>
            {currentSpace && (selected?.id === 'CUSTOM' ? (importing ?
              <PlanImport space={currentSpace} onConfirm={value=>{setSpace(value);setImporting(false);notify('Floorplan imported. Create the project to save it.');}} onCancel={()=>setImporting(false)}/> :
              <><div className="polish-actions"><strong>Start from scratch</strong> or
                <button type="button" onClick={()=>setImporting(true)}>Import 2D Plan &mdash; PDF/DXF</button></div>
                <p className="muted">Edit the floor below, calibrate and trace a PDF, or select a DXF contour.</p><SpaceBuilder space={currentSpace} onChange={setSpace} showRectangleDimensions={!!activePreset}/></>) :
              <SpaceFields space={currentSpace} onChange={setSpace}/>)}
            <p className="muted">X = width · Y = height · Z = depth. All dimensions are in millimeters.</p>
          </section>
          {mutation.isError && <ErrorState title="Project creation failed" error={mutation.error}/>}
          <div className="form-actions">
            <Link className="button" to="/projects">Cancel</Link>
            <button className="primary" disabled={!selected||!currentSpace||importing||mutation.isPending||!name.trim()||!!(currentSpace&&spaceErrors(currentSpace).length)}>Create & open studio <ArrowUpRight size={17}/></button>
          </div>
        </div>
        {currentSpace && selected && <aside className="blueprint-sheet" aria-label="Space envelope preview">
          <header><h2>{scenarioDisplayName(selected.id,selected.name)}</h2><span>Envelope preview</span></header>
          <div className="blueprint-field"><SpaceDrawing scenario={selected.id} space={currentSpace}/></div>

        </aside>}
      </form>}
  </div>;
}

export { Scenarios } from './ScenarioCatalog';
