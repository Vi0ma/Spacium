import { useId } from 'react';
import { oriented } from '../geometry';
import type { Box, Space } from '../types';

type Point = {x: number; y: number; z: number};

export function SpaceDrawing({space, scenario, objects = [], compact = false}: {
  space: Space;
  scenario: string;
  objects?: Box[];
  compact?: boolean;
}) {
  const id = useId();
  const {width, height, depth} = space.size;
  const projection = ({x,y,z}: Point) => [x * .84 - z * .70, x * .36 + z * .28 - y * .95];
  const framingHeight = compact && (space.definition || scenario === 'PALLET') ? 0 : height;
  const corners = Array.from({length: 8}, (_, mask) => projection({
    x: mask & 1 ? width : 0, y: mask & 2 ? framingHeight : 0, z: mask & 4 ? depth : 0,
  }));
  const xs = corners.map(([x]) => x), ys = corners.map(([, y]) => y);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  const spanX = Math.max(...xs) - x0, spanY = Math.max(...ys) - y0;
  const scale = Math.min(454 / Math.max(spanX, 1), 224 / Math.max(spanY, 1));
  const point = (x:number,y:number,z:number) => {
    const [u,v] = projection({x,y,z});
    return [Math.round(310 + (u - x0 - spanX / 2) * scale), Math.round(151 + (v - y0 - spanY / 2) * scale)];
  };
  const at = (x:number,y:number,z:number) => point(x,y,z).join(',');
  const level = (y:number) => [at(0,y,0),at(width,y,0),at(width,y,depth),at(0,y,depth)].join(' ');
  const footprint = space.definition?.footprint;
  const floor = footprint?.length ? footprint.map(v => at(v.x,0,v.z)).join(' ') : level(0);
  const painted = objects.filter(item => !item.unplaced).slice(0, 24)
    .sort((a,b) => a.position.x + a.position.z - b.position.x - b.position.z);

  return <svg className={compact ? 'space-drawing compact-drawing' : 'space-drawing'} viewBox="0 0 620 320" aria-hidden="true">
    <defs>
      <linearGradient id={id+'floor'} x2="1" y2=".8">
        <stop stopColor="#ccc3ff"/><stop offset=".48" stopColor="#8e9ff7"/><stop offset="1" stopColor="#9be6d0"/>
      </linearGradient>
      <linearGradient id={id+'side'} x2=".75" y2="1">
        <stop stopColor="#b2a3ff"/><stop offset=".56" stopColor="#566be3"/><stop offset="1" stopColor="#2e42ae"/>
      </linearGradient>
      <linearGradient id={id+'edge'} x2=".28" y2="1">
        <stop stopColor="#e0dcff"/><stop offset="1" stopColor="#8070df"/>
      </linearGradient>
    </defs>
    <polygon points={floor} fill={`url(#${id}floor)`} className="drawing-floor"/>
    {!footprint && <g className="drawing-wire">
      {Array.from({length: 5}, (_, i) => {
        const z = depth * (i + 1) / 6;
        return <polyline key={i} points={`${at(0,0,z)} ${at(width,0,z)}`}/>;
      })}
      {scenario !== 'PALLET' && <>
        <polygon points={level(height)}/>
        {[[0,0],[width,0],[width,depth],[0,depth]].map(([x,z]) =>
          <polyline key={`${x}-${z}`} points={`${at(x,0,z)} ${at(x,height,z)}`}/>)}
      </>}
      {scenario === 'CONTAINER' && Array.from({length: 7}, (_, i) => {
        const z = depth * (i + 1) / 8;
        return <polyline key={i} points={`${at(width,0,z)} ${at(width,height,z)}`}/>;
      })}
      {scenario === 'PALLET' && [1,2,3,4,5].map(i => <polyline key={i}
        points={`${at(width*i/6,0,0)} ${at(width*i/6,0,depth)}`}/>)}
    </g>}
    {painted.map(item => {
      const {x,y,z} = item.position;
      const size = oriented(item.size, item.orientation);
      const u = x + size.width, v = y + size.height, w = z + size.depth;
      const top = [at(x,v,z),at(u,v,z),at(u,v,w),at(x,v,w)].join(' ');
      return <g key={item.id} className="drawing-object">
        <polygon points={[at(x,v,w),at(u,v,w),at(u,y,w),at(x,y,w)].join(' ')} fill={`url(#${id}side)`}/>
        <polygon points={[at(u,v,z),at(u,v,w),at(u,y,w),at(u,y,z)].join(' ')} fill={`url(#${id}edge)`}/>
        <polygon points={top} fill={`url(#${id}floor)`}/>
      </g>;
    })}
    {!compact && <g className="drawing-axes">
      <path d="M45 273h29m-29 0v-25m0 25-19 11M39 248h-6m-7 36v6m48-17v6"/>
      <text x="78" y="278">X</text><text x="41" y="241">Y</text><text x="15" y="298">Z</text>
    </g>}
  </svg>;
}
