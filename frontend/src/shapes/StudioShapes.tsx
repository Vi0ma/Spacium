import {useCatalogDrag} from '../studio/catalogDrag';
import {Link} from 'react-router-dom';
import {useShapes} from '../api';
import {Loading,ErrorState} from '../components';
import {shapeBounds,shapeNames,type ShapeTemplate} from './geometry';
export function StudioShapes({readOnly,add}:{readOnly:boolean;add:(template:ShapeTemplate)=>void}){
  const query=useShapes();
  return <div className="studio-library">{query.isPending?<Loading/>:query.isError?<ErrorState error={query.error}/>:query.data.map(shape=><div className="library-mini" key={shape.id} data-template-id={shape.id} draggable={!readOnly} title="Drag one shape into the viewport" onDragStart={e=>{if(readOnly){e.preventDefault();return;}useCatalogDrag.getState().start(shape.template);e.dataTransfer.setData('application/x-spacium-template','local');e.dataTransfer.effectAllowed='copy';}} onDragEnd={()=>useCatalogDrag.getState().clear()}><strong>{shape.template.name}</strong><small>{shapeNames[shape.template.geometry.type]} · {Object.values(shapeBounds(shape.template.geometry)).join(' × ')} mm</small><button disabled={readOnly} onClick={()=>add(shape.template)}>Add shape instance</button></div>)}{query.data?.length===0&&<p>No saved shapes in this organization.</p>}<p className="muted">Instances start at the floor origin. Move overlaps manually or use mixed-shape optimization. Custom shapes remain upright and floor-only.</p><Link to="/shapes">Open Shape Studio →</Link></div>;
}
