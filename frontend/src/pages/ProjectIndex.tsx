import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Copy, Plus, Search, Trash2 } from 'lucide-react';
import { api, useProjects } from '../api';
import { Empty, ErrorState, Loading, formatDate } from '../components';
import { useCanEdit, useSession } from '../session';
import type { Project } from '../types';
import { ProjectDrawing } from '../ui/SavedLayoutDrawing';
import { filterProjects, scenarioNames, selectedProject } from './projectSelection';
import './projectIndex.css';

const noProjects: Project[] = [];
const inspectorId = 'selected-project';
const studioPath = (id: string) => '/studio/' + id;

export function SelectedProject({project}: {project?: Project}) {
  const objectCount = project?.objects.length ?? 0;
  const placedCount = project?.objects.filter(object => !object.unplaced).length ?? 0;
  return <section className="blueprint-feature" id={inspectorId} aria-labelledby="selected-project-title">
    <div className="blueprint-feature-copy">
      <h2 id="selected-project-title">Selected project</h2>
      <div aria-live="polite">
        {project ? <h3>{project.name}</h3> : <p>No project matches your search.</p>}
      </div>
      {project && <>
        <p>{scenarioNames[project.scenario] ?? project.scenario} &middot; Updated <time dateTime={project.updatedAt}>{formatDate(project.updatedAt)}</time></p>
        <dl className="blueprint-dimensions">
          {(['width','height','depth'] as const).map((axis,index) => <div key={axis}>
            <dt>{'XYZ'[index]} / {axis}</dt><dd>{project.space.size[axis].toLocaleString()} <small>mm</small></dd>
          </div>)}
        </dl>
        <p className="project-inspector-inventory">{objectCount} {objectCount === 1 ? 'inventory object' : 'inventory objects'} <span>{placedCount} placed</span></p>
        <Link className="button primary" to={studioPath(project.id)}>Resume in Studio <ArrowUpRight size={16} aria-hidden="true"/></Link>
      </>}
    </div>
    {project && <figure className="blueprint-field project-preview">
      <ProjectDrawing project={project} fitBounds/>
      <figcaption>{placedCount === 0 ? 'Empty envelope' :
        project.objects.some(object=>object.furniture&&!object.unplaced) ? 'Furniture shown as placement bounds' : 'Envelope and placed objects'}</figcaption>
    </figure>}
  </section>;
}

export function ProjectList() {
  const organizationId = useSession(state => state.session?.activeOrganizationId ?? null);
  return <OrganizationProjects key={organizationId} organizationId={organizationId}/>;
}

function OrganizationProjects({organizationId}: {organizationId: string | null}) {
  const canEdit = useCanEdit();
  const query = useProjects();
  const client = useQueryClient();
  const [sort,setSort]=useState('recent');
  const [scenario,setScenario]=useState('');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const action = useMutation({
    mutationFn: async ({id,kind}:{id:string;kind:'delete'|'duplicate'}) => {
      if (kind === 'delete') await api.delete(id);
      else await api.duplicate(id);
    },
    onSuccess: async (_, {id,kind}) => {
      const queryKey = ['organization', organizationId, 'projects'];
      setPending(null);
      if (kind === 'delete') {
        await client.cancelQueries({queryKey,exact:true});
        client.setQueryData<Project[]>(queryKey, projects => projects?.filter(project => project.id !== id));
      }
      await client.invalidateQueries({queryKey,exact:true});
    },
  });
  const projects = query.data ?? noProjects;
  const matching = useMemo(() => filterProjects(projects,search,scenario,sort), [projects,search,scenario,sort]);
  const selected = selectedProject(matching,selectedId);
  // Remember a visible fallback as soon as it exists so clearing a search or
  // refreshing the list keeps it selected. A zero-result search has no active row.
  if (selected && selected.id !== selectedId) setSelectedId(selected.id);

  return <div className="blueprint-projects">
    <header className="page-title">
      <h1>Projects</h1>
      {canEdit && <Link className="button primary" to="/scenarios"><Plus size={16} aria-hidden="true"/> New project</Link>}
    </header>
    {query.isPending ? <Loading/> : query.isError ? <ErrorState error={query.error} retry={()=>query.refetch()}/> : <>
      {action.isError && <ErrorState error={action.error}/>}
      {projects.length > 0 ? <div className="project-index">
        <SelectedProject project={selected}/>
        <section className="blueprint-register" aria-labelledby="layout-index">
          <header><h2 id="layout-index">Saved layouts</h2><span aria-live="polite">{search.trim()||scenario
            ? matching.length + ' of ' + projects.length : projects.length + (projects.length === 1 ? ' layout' : ' layouts')}</span></header>
          <label className="project-search"><Search size={17} aria-hidden="true"/><input type="search" name="project-search" aria-label="Search saved layouts"
            placeholder="Search project or scenario" value={search} onChange={event=>setSearch(event.target.value)}/></label>
          <div className="polish-actions" style={{marginBlock:12}}>
            <label className="field">Scenario<select aria-label="Scenario" value={scenario} onChange={e=>setScenario(e.target.value)}>
              <option value="">All scenarios</option>
              {Object.entries(scenarioNames).map(([id,name])=><option key={id} value={id}>{name}</option>)}
            </select></label>
            <label className="field">Sort by<select aria-label="Sort by" value={sort} onChange={e=>setSort(e.target.value)}>
              <option value="recent">Most recently updated</option><option value="oldest">Oldest updated</option>
              <option value="az">Name A–Z</option><option value="za">Name Z–A</option>
            </select></label>
          </div>
          {!matching.length && <p>No layouts match your search.</p>}
          {matching.map(project => <article className="project-card blueprint-record" key={project.id} data-selected={selected?.id===project.id}>
            <div className="blueprint-record-main">
              <button type="button" className="project-select" aria-label={'Select '+project.name} aria-controls={inspectorId}
                aria-pressed={selected?.id===project.id} onClick={()=>setSelectedId(project.id)}>
                <span className="blueprint-record-project">
                  <span className="blueprint-thumbnail"><ProjectDrawing compact project={project}/></span>
                  <span className="project-row-identity"><strong className="project-name">{project.name}</strong>
                    <small>{scenarioNames[project.scenario] ?? project.scenario} &middot; {project.objects.length} {project.objects.length === 1 ? 'object' : 'objects'}</small></span>
                </span>
                <span className="blueprint-record-measure">
                  <span className="blueprint-record-dimensions">{project.space.size.width} &times; {project.space.size.height} &times; {project.space.size.depth} <small>mm</small></span>
                  <time dateTime={project.updatedAt}>{formatDate(project.updatedAt)}</time>
                </span>
              </button>
              <div className="blueprint-record-actions">
                <Link className="button ghost icon-button" title="Open in Studio" aria-label={'Open '+project.name+' in Studio'} to={studioPath(project.id)}><ArrowUpRight size={16} aria-hidden="true"/></Link>
                <button type="button" className="ghost icon-button" aria-label={'Duplicate '+project.name} title="Duplicate project" disabled={!canEdit||action.isPending}
                  onClick={()=>action.mutate({id:project.id,kind:'duplicate'})}><Copy size={15} aria-hidden="true"/></button>
                <button type="button" className="ghost icon-button" aria-label={'Delete '+project.name} title="Delete project" disabled={!canEdit||action.isPending}
                  onClick={()=>setPending(project.id)}><Trash2 size={15} aria-hidden="true"/></button>
              </div>
            </div>
            {pending===project.id && <div className="confirm" role="alert">
              <p>Permanently delete <strong>{project.name}</strong> and its inventory?</p>
              <button className="danger" disabled={!canEdit||action.isPending} onClick={()=>action.mutate({id:project.id,kind:'delete'})}>Delete project</button>
              <button onClick={()=>setPending(null)}>Cancel</button>
            </div>}
          </article>)}
        </section>
      </div> : <Empty><h2>No saved layouts</h2><p>Create a project to configure a space and add objects.</p>
        {canEdit && <Link className="button primary" to="/projects/new">Create project</Link>}</Empty>}
    </>}
  </div>;
}
