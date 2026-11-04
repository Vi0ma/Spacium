import type {Box,Space} from '../types';
import {shapeErrors,shapeBounds,normalizeVertices,twiceArea,type Vertex,type GeometryDefinition} from '../shapes/geometry';
import {footprint,polygonIntersectionArea} from '../shapes/footprints';
export interface Obstacle {id:string;name:string;description:string;type:'RECTANGULAR_COLUMN'|'CIRCULAR_COLUMN'|'BLOCK'|'WALL';geometry:GeometryDefinition;position:Box['position'];orientation:'XYZ'|'ZYX';locked:boolean}
export interface Zone {id:string;name:string;description:string;type:'NO_PLACEMENT'|'VISUAL_ZONE';footprint:Vertex[];color:string;closed?:boolean}
export interface SpaceDefinition {version:1;closed?:boolean;name:string;description:string;footprint:Vertex[];wallThickness:number;obstacles:Obstacle[];zones:Zone[]}
export const rectangle=(w:number,d:number):Vertex[]=>[{x:0,z:0},{x:w,z:0},{x:w,z:d},{x:0,z:d}];
export function customSpace():Space{return {size:{width:6000,height:2800,depth:5000},maxWeightGrams:1e9,definition:{version:1,name:'Custom space',description:'',footprint:rectangle(6000,5000),wallThickness:100,obstacles:[],zones:[]}};}
export const floorArea=(s:Space)=>s.definition?Math.abs(twiceArea(s.definition.footprint))/2:s.size.width*s.size.depth;
export const floorVolume=(s:Space)=>floorArea(s)*s.size.height;
export const obstacleBox=(o:Obstacle):Box=>({id:o.id,name:o.name,sku:'STRUCTURE',description:o.description,size:shapeBounds(o.geometry),geometry:o.geometry,weightGrams:1,allowedOrientations:['XYZ','ZYX'],stackable:false,fragile:false,position:o.position,orientation:o.orientation,locked:o.locked,unplaced:false});
export function polygonErrors(vertices:Vertex[],normalized=false){if(vertices.some(p=>!Number.isInteger(p.x)||!Number.isInteger(p.z)||p.x<0||p.z<0||p.x>1000000||p.z>1000000))return ['Polygon coordinates must be whole millimeters from 0 to 1,000,000'];return shapeErrors({type:'EXTRUDED_POLYGON',vertices:normalized?vertices:normalizeVertices(vertices),height:1,closed:true});}
const outside=(a:Vertex[],b:Vertex[])=>Math.abs(twiceArea(a))/2-polygonIntersectionArea(a,b)>1e-6;
export function spaceErrors(space:Space):string[]{
 const d=space.definition;if(!d)return [];const errors:string[]=[];
 if(d.version!==1)errors.push('Unsupported space definition version');
 if(!d.name.trim()||d.name.length>120||d.description.length>2000)errors.push('Space needs a name (120 characters) and description (2000 characters)');
 if(d.closed===false)errors.push('Close the floorplan before applying');
 errors.push(...polygonErrors(d.footprint,true));
 if(!Number.isInteger(d.wallThickness)||d.wallThickness<1||d.wallThickness>1000)errors.push('Visual wall thickness must be 1?1000 mm');
 if(d.obstacles.length>100||d.zones.length>100)errors.push('At most 100 obstacles and 100 zones');
 if(errors.length)return errors;
 if(Math.max(...d.footprint.map(v=>v.x))!==space.size.width||Math.max(...d.footprint.map(v=>v.z))!==space.size.depth)errors.push('Space envelope must match the floorplan bounds');
 const ids=new Set<string>();
 for(const o of d.obstacles){if(!o.id||ids.has(o.id))errors.push('Duplicate structural ID');ids.add(o.id);if(!o.name.trim()||o.name.length>120||o.description.length>2000)errors.push('Invalid obstacle metadata');const es=shapeErrors(o.geometry);errors.push(...es);if(!['XYZ','ZYX'].includes(o.orientation))errors.push('Obstacles must be upright');if((o.type==='CIRCULAR_COLUMN')!==(o.geometry.type==='CYLINDER')||o.type!=='CIRCULAR_COLUMN'&&o.geometry.type!=='BOX')errors.push('Obstacle type does not match geometry');if(!es.length){const b=obstacleBox(o);if(Object.values(o.position).some(n=>!Number.isInteger(n)||n<0)||o.position.y+shapeBounds(o.geometry).height>space.size.height||outside(footprint(b),d.footprint))errors.push(o.name+': obstacle outside usable space');}}
 for(const z of d.zones){if(!z.id||ids.has(z.id))errors.push('Duplicate structural ID');ids.add(z.id);if(!z.name.trim()||z.name.length>120||z.description.length>2000||!/^#[0-9a-f]{6}$/i.test(z.color)||!['NO_PLACEMENT','VISUAL_ZONE'].includes(z.type))errors.push('Invalid zone metadata');if(z.closed===false)errors.push('Close the zone before applying');const es=polygonErrors(z.footprint);errors.push(...es);if(!es.length&&outside(z.footprint,d.footprint))errors.push(z.name+': zone outside usable space');}
 return errors;
}
export function spacePlacementErrors(space:Space,b:Box):string[]{
 const d=space.definition;if(!d)return [];if(spaceErrorsCached(space).length)return ['Invalid space definition'];
 const structure=preparedSpace(space);
 const errors:string[]=[],p=footprint(b);if(outside(p,d.footprint))errors.push('Outside the actual floorplan');
 const dims={X:b.size.width,Y:b.size.height,Z:b.size.depth},height=dims[b.orientation[1] as 'X'|'Y'|'Z'];
 for(const o of structure.obstacles){const q=o.box;if(b.position.y<q.position.y+q.size.height&&q.position.y<b.position.y+height&&polygonIntersectionArea(p,o.footprint)>1e-6)errors.push('Collision with structural obstacle '+q.name);}
 for(const z of d.zones)if(z.type==='NO_PLACEMENT'&&polygonIntersectionArea(p,z.footprint)>1e-6)errors.push('Occupies prohibited zone '+z.name);
 return errors;
}
const cache=new WeakMap<Space,string[]>();export function spaceErrorsCached(s:Space){let e=cache.get(s);if(!e){e=spaceErrors(s);cache.set(s,e);}return e;}

const preparedCache=new WeakMap<Space,{obstacles:{box:Box;footprint:Vertex[]}[]}>();function preparedSpace(s:Space){let p=preparedCache.get(s);if(!p){p={obstacles:(s.definition?.obstacles||[]).map(o=>{const box=obstacleBox(o);return {box,footprint:footprint(box)};})};preparedCache.set(s,p);}return p;}
