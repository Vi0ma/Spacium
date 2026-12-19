import {useCanEdit} from '../session';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Plus, Layers3, Package } from 'lucide-react';
import { useProjects, useScenarios } from '../api';
import { PageTitle, Loading, ErrorState, Empty, formatDate } from '../components';
export function Dashboard(){
  const canEdit=useCanEdit();const query=useProjects(),scenarios=useScenarios();
  if(query.isPending)return <Loading/>;if(query.isError)return <ErrorState error={query.error} retry={()=>query.refetch()}/>;
  const projects=query.data,totalObjects=projects.reduce((sum,p)=>sum+p.objects.filter(b=>!b.unplaced).length,0);
  return <><PageTitle eyebrow="PLANNING" title="Dashboard" description="Review saved projects and resume planning." action={<div className="polish-actions">
    <Link className="button" to="/library">Object Library</Link>
    {canEdit&&<Link className="button" to="/optimization-lab">Optimization Lab</Link>}
    {canEdit&&<Link className="button primary" to="/scenarios"><Plus size={17}/> New project</Link>}</div>}/>
    <section className="hero"><div><h2>{projects.length ? 'Continue planning' : 'Start planning'}</h2>
      <p>{projects[0]?.name ?? 'Configure a space and arrange objects in the 3D Studio.'}</p></div>
      <Link className="button" to={projects[0]?'/studio/'+projects[0].id:'/projects'}>
        {projects[0]?'Resume latest project':'Browse projects'}<ArrowUpRight size={17}/>
      </Link></section>
    <div className="stats"><div className="panel stat"><Layers3/><span>Total projects</span><strong>{projects.length}</strong><small>Saved in your workspace</small></div><div className="panel stat"><Package/><span>Placed objects</span><strong>{totalObjects}</strong><small>Across saved projects</small></div></div>
    <div className="dashboard-bottom"><section className="panel"><div className="section-title"><h2>Recent projects</h2><Link to="/projects">View all <ArrowUpRight size={15}/></Link></div>{projects.length===0?<Empty>{canEdit?'Create your first project to begin.':'No projects in this organization yet.'}</Empty>:<div className="table-scroll"><table><thead><tr><th>Project</th><th>Scenario</th><th>Objects</th><th>Updated</th><th/></tr></thead><tbody>{projects.slice(0,5).map(p=><tr key={p.id}><td><Link to={'/studio/'+p.id}>{p.name}</Link></td><td><span className="tag">{p.scenario}</span></td><td>{p.objects.length}</td><td>{formatDate(p.updatedAt)}</td><td><Link aria-label={'Open '+p.name} to={'/studio/'+p.id}><ArrowUpRight size={17}/></Link></td></tr>)}</tbody></table></div>}</section><section className="panel"><div className="section-title"><h2>Project mix</h2></div>{scenarios.data?.filter(s=>s.available).map(s=><div className="mix-row" key={s.id}><span>{s.name}</span><strong>{projects.filter(p=>p.scenario===s.id).length}</strong></div>)}{scenarios.isError&&<ErrorState error={scenarios.error}/>}</section></div>
  </>;
}
