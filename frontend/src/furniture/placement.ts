import type {Box,Space} from '../types';
import {oriented} from '../geometry';
import {placementIssues} from '../studio/placement';
/** Bounded convenience placement for Add; not a replacement optimizer or proof of capacity. */
export function placeFurniture(space:Space,box:Box,objects:Box[]):Box {
 const w=box.size.width,d=box.size.depth,xs=new Set([0,space.size.width-w]),zs=new Set([0,space.size.depth-d]);
 for(const p of space.definition?.footprint||[]){xs.add(p.x);xs.add(p.x-w);zs.add(p.z);zs.add(p.z-d);}
 for(const b of objects.filter(b=>!b.unplaced)){const size=oriented(b.size,b.orientation);xs.add(b.position.x+size.width);xs.add(b.position.x-w);zs.add(b.position.z+size.depth);zs.add(b.position.z-d);}
 let checked=0;for(const z of [...zs].filter(z=>z>=0).sort((a,b)=>a-b))for(const x of [...xs].filter(x=>x>=0).sort((a,b)=>a-b)){if(++checked>256)return {...box,unplaced:true};const candidate={...box,position:{x,y:0,z}};if(!placementIssues(space,candidate,objects).length)return candidate;}
 return {...box,unplaced:true};
}
