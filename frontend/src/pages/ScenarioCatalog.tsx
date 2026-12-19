import {DemoPicker} from './DemoPicker';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useScenarios } from '../api';
import { ErrorState, Loading, PageTitle } from '../components';
import { useCanEdit } from '../session';
import { customSpace } from '../spaces/model';
import type { Scenario } from '../types';
import { SpaceDrawing } from '../ui/SpaceDrawing';
import { presetSpace, scenarioPresets, type ScenarioPreset } from './scenarioPresets';
import './scenarioCatalog.css';

type Entry = {scenario:'TRUCK'|'CONTAINER'|'PALLET'|'CUSTOM'; name:string; description:string; preset?:ScenarioPreset};
const groups: {id:string; title:string; entries:Entry[]}[] = [
  {id:'loading-packing',title:'Loading & Packing',entries:[
    {scenario:'TRUCK',name:'Truck Loading',description:'Plan cargo placement within a truck while respecting its dimensions and loading capacity.'},
    {scenario:'CONTAINER',name:'Container Loading',description:'Organize packages inside a container and make efficient use of the available volume.'},
    {scenario:'PALLET',name:'Pallet Loading',description:'Arrange packages on a pallet with precise dimensions and placement constraints.'},
    {scenario:'CUSTOM',preset:'box',name:scenarioPresets.box.name,description:'Arrange items within a compact shipping box.'},
  ]},
  {id:'spatial-planning',title:'Spatial Planning',entries:[
    {scenario:'CUSTOM',preset:'room',name:scenarioPresets.room.name,description:'Design a room, position furniture, and work around walls and structural obstacles.'},
    {scenario:'CUSTOM',preset:'warehouse',name:scenarioPresets.warehouse.name,description:'Plan storage zones, equipment placement, and the use of warehouse floor space.'},
    {scenario:'CUSTOM',name:'Custom Space',description:'Create a space with custom geometry, dimensions, obstacles, and reusable objects.'},
  ]},
];

function ScenarioCard({entry, scenario, canEdit}: {entry:Entry;scenario?:Scenario;canEdit:boolean}) {
  const available = !!scenario?.available;
  const space = entry.preset ? presetSpace(entry.preset) : entry.scenario==='CUSTOM' ? customSpace() : scenario?.defaults;
  // Guided presets start as rectangles. Draw their full usable volume, using the
  // same project dimensions that will seed the editable floorplan.
  const illustration = space && (entry.preset ? {...space,definition:undefined} : space);
  const query = new URLSearchParams({scenario:entry.scenario});
  if(entry.preset)query.set('preset',entry.preset);

  return <article className="scenario-catalog-card">
    {illustration&&<figure className="scenario-catalog-drawing">
      <SpaceDrawing compact space={illustration} scenario={entry.scenario}/>
      <figcaption>{illustration.size.width.toLocaleString()} &times; {illustration.size.height.toLocaleString()} &times; {illustration.size.depth.toLocaleString()} mm</figcaption>
    </figure>}
    <div className="scenario-catalog-copy">
      <h3>{entry.name}</h3>
      <p>{entry.description}</p>
    </div>
    <div className="scenario-catalog-actions">
      <span className="scenario-kind" data-guided={available&&!!entry.preset}>{!available?'Unavailable':entry.preset?'Guided preset':'Available'}</span>
      {available&&canEdit&&<Link className="button" to={'/projects/new?'+query.toString()} aria-label={'Create project: '+entry.name}>
        Create project <ArrowUpRight size={15} aria-hidden="true"/>
      </Link>}
    </div>
  </article>;
}

export function Scenarios() {
  const query = useScenarios();
  const canEdit = useCanEdit();
  return <div className="scenario-catalog">
    <PageTitle eyebrow="" title="Explore scenarios" action={canEdit&&<DemoPicker/>} description="Choose a loading workflow or an editable starting point for spatial planning."/>
    {query.isPending ? <Loading/> : query.isError ? <ErrorState error={query.error} retry={()=>query.refetch()}/> : <>
      {!canEdit&&<p className="notice">You have view-only access. An editor or administrator can create projects.</p>}
      {groups.map(group=><section className="scenario-catalog-section" aria-labelledby={group.id} key={group.id}>
        <header>
          <h2 id={group.id}>{group.title}</h2>
          {group.id==='spatial-planning'&&<p>Guided presets start as editable Custom Space projects.</p>}
        </header>
        <div className="scenario-catalog-grid" data-group={group.id}>
          {group.entries.map(entry=><ScenarioCard key={entry.name} entry={entry} scenario={query.data.find(s=>s.id===entry.scenario)} canEdit={canEdit}/>)}
        </div>
      </section>)}
      <section className="scenario-coming-later" aria-labelledby="coming-later">
        <h2 id="coming-later">Coming Later</h2>
        <div>
          <h3>Shelf &amp; Rack Optimization <span className="scenario-kind">Planned</span></h3>
          <p>Plan the distribution of items across multiple shelf levels and rack compartments.</p>
        </div>
      </section>
    </>}
  </div>;
}
