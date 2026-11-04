import type {Box,Space} from '../types';
import {oriented} from '../geometry';
import {isBox} from '../shapes/geometry';
import type {SnapSettings} from './editorTools';
import {placementIssues} from './placement';
export type Guide={axis:'x'|'y'|'z';value:number};
export function snapPosition(space:Space,box:Box,raw:Box['position'],objects:Box[],settings:SnapSettings,axes:('x'|'y'|'z')[]=['x','y','z']):{position:Box['position'];guides:Guide[]}{
  const position={...raw},s=oriented(box.size,box.orientation),step=settings.grid?settings.step:1;
  for(const axis of axes)position[axis]=Math.round(raw[axis]/step)*step;
  if(axes.includes('y')&&settings.floor&&Math.abs(position.y)<=settings.threshold)position.y=0;
  if(!settings.align)return {position,guides:[]};
  const contacts:(Guide&{position:number})[]=[];
  for(const axis of axes){
    const length=axis==='x'?s.width:axis==='y'?s.height:s.depth,extent=axis==='x'?space.size.width:axis==='y'?space.size.height:space.size.depth;
    const candidates=[{position:0,line:0},{position:extent-length,line:extent}];
    for(const other of objects){
      if(other.id===box.id||other.unplaced)continue;
      const d=oriented(other.size,other.orientation),size=axis==='x'?d.width:axis==='y'?d.height:d.depth;
      if(axis==='y'){
        if(isBox(box)&&!box.furniture&&!box.fragile&&isBox(other)&&!other.furniture&&other.stackable&&!other.fragile)candidates.push({position:other.position.y+d.height,line:other.position.y+d.height});
      }else if(position.y<other.position.y+d.height&&other.position.y<position.y+s.height)candidates.push({position:other.position[axis],line:other.position[axis]},{position:other.position[axis]+size,line:other.position[axis]+size},{position:other.position[axis]-length,line:other.position[axis]},{position:other.position[axis]+size-length,line:other.position[axis]+size});
    }
    const close=candidates.filter(v=>Math.abs(v.position-position[axis])<=settings.threshold).sort((a,b)=>Math.abs(a.position-position[axis])-Math.abs(b.position-position[axis])||a.position-b.position||a.line-b.line);
    if(close.length)contacts.push({axis,value:close[0].line,position:close[0].position});
  }
  // Alignment must not introduce a collision or invalid support. Try combined then individual contacts.
  const variants=[contacts,...contacts.map(c=>[c])];
  for(const guides of variants){if(!guides.length)continue;const snapped={...position};for(const g of guides)snapped[g.axis]=g.position;
    if(!placementIssues(space,{...box,position:snapped},objects).length)return {position:snapped,guides:guides.map(({axis,value})=>({axis,value}))};
  }
  return {position,guides:[]};
}
