import {PlanImport} from '../spaces/PlanImport';
import {SpaceBuilder} from '../spaces/SpaceBuilder';
import {customSpace,spaceErrors} from '../spaces/model';
import { scopedKey, useCanEdit } from '../session';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check, Box, Truck, Container, Layers3, ScanLine } from 'lucide-react';
import { api, useScenarios } from '../api';
import { Empty, ErrorState, Loading, PageTitle, SpaceFields } from '../components';
import type { Space } from '../types';
import { SpaceDrawing } from '../ui/SpaceDrawing';

function ScenarioIcon({scenario, size = 22}:{scenario:string;size?:number}) {
  const Icon = {TRUCK:Truck, CONTAINER:Container, PALLET:Layers3, CUSTOM:ScanLine}[scenario] || Box;
  return <Icon size={size} aria-hidden="true"/>;
}

export { ProjectList } from './ProjectIndex';

export function CreateProject(){
  const canEdit=useCanEdit();const query=useScenarios(),[params]=useSearchParams(),navigate=useNavigate(),client=useQueryClient();
  const [name,setName]=useState(''),[scenario,setScenario]=useState(params.get('scenario')||'TRUCK'),[space,setSpace]=useState<Space|null>(null),[importing,setImporting]=useState(false);
  const spaceSetup = useRef<HTMLElement>(null);
  useEffect(() => {
    if (importing) spaceSetup.current?.scrollIntoView({block:'start'});
  }, [importing]);
  const selected=query.data?.find(s=>s.id===scenario&&s.available)||query.data?.find(s=>s.available);
  const currentSpace=space||(selected?.id==='CUSTOM'?customSpace():selected?.defaults);
  const mutation=useMutation({mutationFn:()=>api.create({name,scenario:selected!.id,space:currentSpace!,objects:[],version:0}),onSuccess:p=>{client.invalidateQueries({queryKey:scopedKey('projects')});navigate('/studio/'+p.id);}});
  if(!canEdit)return <Empty>Your role is view only. Ask an owner or administrator for editor access.</Empty>;
  return <div className="blueprint-creation">
    <header className="page-title">
      <div><h1>Configure space</h1></div>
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
                onClick={()=>{setScenario(s.id);setSpace(null);setImporting(false);}}>
                <span className="blueprint-scenario-drawing">
                  {(s.defaults || s.id==='CUSTOM') && <SpaceDrawing compact space={s.id==='CUSTOM' ? customSpace() : s.defaults!} scenario={s.id}/>}
                </span>
                <span><strong>{s.name}</strong><small>{s.description}</small></span>
                {s.id===selected?.id && <Check size={18} aria-hidden="true"/>}
              </button>)}</div>
          </section>
          <section className="blueprint-setup-section blueprint-space-setup" ref={spaceSetup}>
            <h2>{selected?.id === 'CUSTOM' ? 'Space definition' : 'Envelope dimensions'}</h2>
            {currentSpace && (selected?.id === 'CUSTOM' ? (importing ?
              <PlanImport space={currentSpace} onConfirm={value=>{setSpace(value);setImporting(false);}} onCancel={()=>setImporting(false)}/> :
              <><button type="button" onClick={()=>setImporting(true)}>Import 2D Plan</button><SpaceBuilder space={currentSpace} onChange={setSpace}/></>) :
              <SpaceFields space={currentSpace} onChange={setSpace}/>)}
            <p className="muted">X = width · Y = height · Z = depth. All dimensions are in millimeters.</p>
          </section>
          {mutation.isError && <ErrorState error={mutation.error}/>}
          <div className="form-actions">
            <Link className="button" to="/projects">Cancel</Link>
            <button className="primary" disabled={!selected||!currentSpace||importing||mutation.isPending||!name.trim()||!!(currentSpace&&spaceErrors(currentSpace).length)}>Create & open studio <ArrowUpRight size={17}/></button>
          </div>
        </div>
        {currentSpace && selected && <aside className="blueprint-sheet" aria-label="Space envelope preview">
          <header><h2>{selected.name}</h2><span>Envelope preview</span></header>
          <div className="blueprint-field"><SpaceDrawing scenario={selected.id} space={currentSpace}/></div>

        </aside>}
      </form>}
  </div>;
}

export function Scenarios(){const query=useScenarios();return <><PageTitle eyebrow="PROJECT SETUP" title="Scenarios" description="Compare space templates before starting a project."/>{query.isPending?<Loading/>:query.isError?<ErrorState error={query.error} retry={()=>query.refetch()}/>:<div className="scenario-grid">{query.data.map(s=><article className={'panel scenario-card '+(!s.available?'planned':'')} key={s.id}><div className="scenario-number"><span className="tag">{s.available?'AVAILABLE':'PLANNED'}</span></div><ScenarioIcon scenario={s.id} size={32}/><h2>{s.name}</h2><p>{s.description}</p>{s.available?<Link className="button" to={'/projects/new?scenario='+s.id}>Create project <ArrowUpRight size={16}/></Link>:<small>Not implemented in this milestone</small>}</article>)}</div>}</>}
