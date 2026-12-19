import type {ComparisonPlanFrame,ComparedFootprint} from './comparisonModel';

interface Props {
  frame:ComparisonPlanFrame;
  objects:readonly ComparedFootprint[];
  label:string;
}

export function ComparisonPlan({frame,objects,label}:Props) {
  return <svg className="comparison-plan" role="img" aria-label={label}
    viewBox={frame.viewBox} preserveAspectRatio="xMidYMid meet">
    <polygon className="comparison-floor" data-comparison-floor="" points={frame.floor} vectorEffect="non-scaling-stroke"/>
    {frame.zones.map(zone=><polygon key={zone.id} className="comparison-zone" data-comparison-zone={zone.id}
      points={zone.points} vectorEffect="non-scaling-stroke"><title>{zone.label+' · No placement'}</title></polygon>)}
    {frame.obstacles.map(obstacle=><polygon key={obstacle.id} className="comparison-obstacle" data-comparison-obstacle={obstacle.id}
      points={obstacle.points} vectorEffect="non-scaling-stroke"><title>{obstacle.label+' · Obstacle'}</title></polygon>)}
    {objects.map(object=><polygon key={object.id} className="comparison-object" data-comparison-object={object.id}
      data-locked={object.locked?'true':undefined} fill={object.color} points={object.points} vectorEffect="non-scaling-stroke">
      <title>{object.label+(object.locked?' · Locked':'')}</title>
    </polygon>)}
  </svg>;
}
