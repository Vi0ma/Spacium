import { useLayoutEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChartNoAxesColumn, FileText, FlaskConical, Play, Printer } from 'lucide-react';
import {Guide} from '../ui/Guide';
import { api } from '../api';
import { Empty, ErrorState, Loading, PageTitle } from '../components';
import { useCanEdit, useSession } from '../session';
import { scenarioNames } from '../pages/projectSelection';
import type { Project } from '../types';
import { analyze, benchmark, dimensions, samples, sizes, type Analysis, type Measurement } from './analysis';
import { BenchResults, Results } from './Results';
import './lab.css';

async function loadProjects() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([api.projects(), new Promise<never>((_,reject) => {
      timer = setTimeout(() => reject(new Error('Loading projects timed out.')), 30000);
    })]);
  } finally {
    clearTimeout(timer);
  }
}

export default function OptimizationLab() {
  const org = useSession(s => s.session?.activeOrganizationId);
  const switching = useSession(s => s.switching);
  const editable = useCanEdit();
  const [id,select] = useState('');
  const {data, error, refetch} = useQuery({
    queryKey: ['organization', org, 'lab-projects'], queryFn: loadProjects, retry: false,
    gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false, enabled: !!org && !switching,
  });
  const project = data?.find(p => p.id === id) ?? data?.[0];
  return <div className="lab">
    <PageTitle eyebrow="" title="Optimization Lab" action={<Guide lab/>} description="Analyze packing efficiency, benchmark optimization performance, and understand spatial constraints."/>
    {error ? <ErrorState error={error} retry={() => void refetch()}/> : !data || switching ? <Loading/> :
      !project ? <Empty>Create a project with inventory to start an analysis.</Empty> : <>
        <div className="lab-context">
          <label>Project<select value={project.id} onChange={e => select(e.target.value)}>
            {data.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select></label>
          <span>{scenarioNames[project.scenario] ?? project.scenario} · {project.objects.length} objects</span>
          <span>W × H × D · {dimensions(project.space.size)}</span>
        </div>
        <ProjectWorkspace key={[org,project.id,project.version].join(':')} project={project} editable={editable}/>
      </>}
  </div>;
}

const tabs = {Overview: FlaskConical, Benchmark: ChartNoAxesColumn, Reports: FileText};
type Tab = keyof typeof tabs;
type Job = 'analysis' | 'benchmark';

export function ProjectWorkspace({project,editable}: {project: Project; editable: boolean}) {
  if (!editable) return <Empty>Editor access is required to run optimization previews.</Empty>;
  if (!project.objects.length) return <Empty>Add objects in the Studio and save the project before running an analysis.</Empty>;
  return <Workspace project={project}/>;
}

function Workspace({project}: {project: Project}) {
  const [tab,setTab] = useState<Tab>('Overview');
  const [analysis,setAnalysis] = useState<Analysis>();
  const [rows,setRows] = useState<Measurement[]>([]);
  const [busy,setBusy] = useState<Job>();
  const [cancelled,setCancelled] = useState(false);
  const [error,setError] = useState<Error>();
  const active = useRef<AbortController | null>(null);
  const available = samples(project).map(objects => objects.length);

  useLayoutEffect(() => () => {
    active.current?.abort();
    active.current = null;
  }, []);

  async function run(job: Job) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(job);
    setError(undefined);
    setCancelled(false);
    try {
      if (job === 'analysis') {
        setAnalysis(undefined);
        const next = await analyze(project);
        if (!controller.signal.aborted) setAnalysis(next);
      } else {
        setRows([]);
        await benchmark(project, controller.signal, row => setRows(prev => [...prev,row]));
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(undefined);
      }
    }
  }

  const report = tab === 'Reports';
  return <>
    <div className="lab-tools">
      <div role="group" aria-label="Lab views">
        {Object.entries(tabs).map(([label,Icon]) => <button key={label} aria-pressed={tab===label}
          onClick={() => setTab(label as Tab)}><Icon size={16}/>{label}</button>)}
      </div>
      {busy === 'benchmark' ? <button disabled={cancelled} onClick={() => {
        active.current?.abort();
        setCancelled(true);
      }}>{cancelled ? 'Stopping…' : 'Cancel benchmark'}</button> :
        tab === 'Overview' ? <button className="primary" disabled={!!busy} onClick={() => void run('analysis')}><Play size={15}/>Run Analysis</button> :
        tab === 'Benchmark' ? <button className="primary" disabled={!!busy || !available.length} onClick={() => void run('benchmark')}><Play size={15}/>Run Benchmark</button> :
        analysis && <button className="primary" disabled={!!busy} onClick={() => window.print()}><Printer size={16}/>Print / Save as PDF</button>}
    </div>
    {busy && <p role="status">{busy === 'analysis' ? 'Validating the optimization preview…' : cancelled ?
      'Waiting for the current request to finish. No more samples will run.' :
      <>Testing {available[rows.length]} objects · {rows.length} of {available.length} complete <progress value={rows.length} max={available.length}/></>}</p>}
    {error && <ErrorState error={error}/>}
    {tab === 'Benchmark' ? <>
      <section className="lab-panel">
        <h2>Inventory samples</h2>
        <p>Each sample runs once in sequence using the same space and constraints. Locked placements come first, followed by objects in saved order.</p>
        <div className="lab-sizes">{sizes.map(n => <span key={n}>{n} objects · {available.includes(n) ? 'Available' : 'Unavailable'}</span>)}</div>
        {!available.length && <p>No sample size fits this inventory while keeping all locked objects.</p>}
        {cancelled && !busy && <p role="status">Benchmark cancelled. Completed samples are shown below.</p>}
      </section>
      <BenchResults rows={rows}/>
    </> : analysis ? <Results analysis={analysis} report={report} rows={rows}/> :
      !busy && <Empty><FlaskConical size={30}/><h2>{report ? 'Run an analysis to generate a report' : 'Ready for analysis'}</h2>
        <p>{report ? 'Choose Run Analysis in Overview to create a validated preview.' : 'Run Analysis to inspect placement, utilization and constraints without changing the saved project.'}</p>
      </Empty>}
  </>;
}
