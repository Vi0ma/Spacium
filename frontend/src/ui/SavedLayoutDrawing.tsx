import { memo } from 'react';
import type { Project } from '../types';
import { projectDrawing } from './projectProjection';

function points(vertices: readonly (readonly [number, number])[]) {
  return vertices.map(([x,y]) => x.toFixed(2) + ',' + y.toFixed(2)).join(' ');
}

export const ProjectDrawing = memo(function ProjectDrawing({project, compact = false, fitBounds = false}: {
  project: Project;
  compact?: boolean;
  fitBounds?: boolean;
}) {
  const drawing = projectDrawing(project, compact);
  const {x, y, width, height} = drawing.bounds;
  const viewBox = fitBounds && width > 0 && height > 0
    ? `${x} ${y} ${width} ${height}`
    : `0 0 ${drawing.width} ${drawing.height}`;
  return <svg className="project-drawing" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <polygon className="project-drawing-floor" points={points(drawing.floor)}/>
    <g className="project-drawing-wire">{drawing.wire.map((line, index) => line.closed
      ? <polygon key={index} points={points(line.points)}/>
      : <polyline key={index} className={line.detail ? 'project-drawing-detail' : undefined} points={points(line.points)}/>)}</g>
    {drawing.solids.map(solid => <g key={(solid.structure ? 'structure-' : 'object-') + solid.id}
      className={solid.structure ? 'project-drawing-structure' : 'project-drawing-object'}
      data-object-id={solid.structure ? undefined : solid.id}>
      {(['light','dark'] as const).map(shade => {
        const path = solid.sides.filter(side => side.shade === shade).map(side => 'M' + points(side.points) + 'Z').join('');
        return path ? <path key={shade} className={'project-face-' + shade} d={path}/> : null;
      })}
      <polygon className="project-face-top" points={points(solid.top)}/>
    </g>)}
  </svg>;
});
