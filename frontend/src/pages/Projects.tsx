import {PlanImport} from '../spaces/PlanImport';
import {SpaceBuilder} from '../spaces/SpaceBuilder';
import {customSpace,spaceErrors} from '../spaces/model';
import { scopedKey, useCanEdit } from '../session';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Copy, Plus, Trash2, Box } from 'lucide-react';
import { api, useProjects, useScenarios } from '../api';
import { Empty, ErrorState, Loading, PageTitle, SpaceFields, formatDate } from '../components';
import type { Space } from '../types';

export function ProjectList(){
  const canEdit=useCanEdit();const query=useProjects(),client=useQueryClient(); const [pending,setPending]=useState<string|null>(null);
  const action=useMutation({mutationFn:async ({id,kind}:{id:string;kind:'delete'|'duplicate'})=>{if(kind==='delete')await api.delete(id);else await api.duplicate(id);},onSuccess:()=>{setPending(null);return client.invalidateQueries({queryKey:scopedKey('projects')});}});
  return <><PageTitle eyebrow="YOUR WORKSPACE" title="Projects" description="Physical spaces. Thoughtful arrangements. All in one place." action={canEdit&&<Link className="button primary" to="/projects/new"><Plus size={17}/> New project</Link>}/>
    {query.isPending?<Loading/>:query.isError?<ErrorState error={query.error} retry={()=>query.refetch()}/>:<>{action.isError&&<ErrorState error={action.error}/>}<div className="project-grid">{query.data.map(p=><article className="project-card" key={p.id}><div className="project-preview"><Box size={64} strokeWidth={1}/><span className="tag">{p.scenario}</span></div><div className="project-body"><Link className="project-name" to={'/studio/'+p.id}>{p.name}<ArrowUpRight size={18}/></Link><p>{p.objects.length} objects · {p.space.size.width} × {p.space.size.height} × {p.space.size.depth} mm</p><div className="card-footer"><small>Updated {formatDate(p.updatedAt)}</small><button aria-label={'Duplicate '+p.name} disabled={!canEdit||action.isPending} onClick={()=>action.mutate({id:p.id,kind:'duplicate'})}><Copy size={16}/></button><button aria-label={'Delete '+p.name} disabled={!canEdit} onClick={()=>setPending(p.id)}><Trash2 size={16}/></button></div>{pending===p.id&&<div className="confirm" role="alert"><p>Delete this project permanently?</p><button className="danger" disabled={!canEdit||action.isPending} onClick={()=>action.mutate({id:p.id,kind:'delete'})}>Delete project</button><button onClick={()=>setPending(null)}>Cancel</button></div>}</div></article>)}</div>{query.data.length===0&&<Empty><h3>Your first space starts here.</h3><p>Create a project to configure a space and add objects.</p><Link className="button primary" to="/projects/new">Create project</Link></Empty>}</>}
  </>;
}

export function CreateProject(){
  const canEdit=useCanEdit();const query=useScenarios(),[params]=useSearchParams(),navigate=useNavigate(),client=useQueryClient();
  const [name,setName]=useState(''),[scenario,setScenario]=useState(params.get('scenario')||'TRUCK'),[space,setSpace]=useState<Space|null>(null),[importing,setImporting]=useState(false);
  const selected=query.data?.find(s=>s.id===scenario&&s.available)||query.data?.find(s=>s.available);
  const currentSpace=space||(selected?.id==='CUSTOM'?customSpace():selected?.defaults);
  const mutation=useMutation({mutationFn:()=>api.create({name,scenario:selected!.id,space:currentSpace!,objects:[],version:0}),onSuccess:p=>{client.invalidateQueries({queryKey:scopedKey('projects')});navigate('/studio/'+p.id);}});
  if(!canEdit)return <Empty>Your role is view only. Ask an owner or administrator for editor access.</Empty>;
  return <><PageTitle eyebrow="A NEW POSSIBILITY" title="Create a project" description="Choose an environment, define its envelope, and start arranging."/>{query.isPending?<Loading/>:query.isError?<ErrorState error={query.error} retry={()=>query.refetch()}/>:<form className="panel creation" onSubmit={e=>{e.preventDefault();if(!importing)mutation.mutate();}}><label className="field">Project name<input required maxLength={120} value={name} placeholder="e.g. Atlantic route — October shipment" onChange={e=>setName(e.target.value)}/></label><h3>01 / Select a scenario</h3><div className="scenario-options">{query.data.filter(s=>s.available).map(s=><button type="button" key={s.id} className={s.id===selected?.id?'scenario-option selected':'scenario-option'} onClick={()=>{setScenario(s.id);setSpace(null);setImporting(false);}}><Box size={22}/><strong>{s.name}</strong><small>{s.description}</small></button>)}</div><h3>02 / Configure your space</h3><p className="muted">Editable starting templates. Confirm your actual usable internal dimensions.</p>{currentSpace&&(selected?.id==='CUSTOM'?(importing?<PlanImport space={currentSpace} onConfirm={value=>{setSpace(value);setImporting(false);}} onCancel={()=>setImporting(false)}/>:<>
    <button type="button" onClick={()=>setImporting(true)}>Import 2D Plan</button><SpaceBuilder space={currentSpace} onChange={setSpace}/>
  </>):<SpaceFields space={currentSpace} onChange={setSpace}/>)}<p className="muted">X = width · Y = height · Z = depth. All dimensions are in millimeters.</p>{mutation.isError&&<ErrorState error={mutation.error}/>}<div className="form-actions"><Link className="button" to="/projects">Cancel</Link><button className="primary" disabled={importing||mutation.isPending||!name.trim()||!!(currentSpace&&spaceErrors(currentSpace).length)}>Create & open studio <ArrowUpRight size={17}/></button></div></form>}</>;
}

export function Scenarios(){const query=useScenarios();return <><PageTitle eyebrow="ONE CORE. MANY POSSIBILITIES." title="Choose your environment" description="A shared geometric foundation, configured for the way you use space."/>{query.isPending?<Loading/>:query.isError?<ErrorState error={query.error} retry={()=>query.refetch()}/>:<div className="scenario-grid">{query.data.map((s,i)=><article className={'panel scenario-card '+(!s.available?'planned':'')} key={s.id}><div className="scenario-number">0{i+1}<span className="tag">{s.available?'AVAILABLE':'PLANNED'}</span></div><Box size={38} strokeWidth={1}/><h2>{s.name}</h2><p>{s.description}</p>{s.available?<Link className="button" to={'/projects/new?scenario='+s.id}>Create project <ArrowUpRight size={16}/></Link>:<small>Not implemented in this milestone</small>}</article>)}</div>}</>}
