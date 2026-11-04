import type {Box,Size} from '../types';
export type Vertex={x:number;z:number};
export type GeometryDefinition={type:'BOX';width:number;height:number;depth:number}|{type:'CYLINDER';radius:number;height:number;segments:number}|{type:'PRISM'|'EXTRUDED_POLYGON';vertices:Vertex[];height:number;closed:boolean};
export interface Appearance {color:string;finish:'MATTE'|'GLOSS'}
export interface ShapeTemplate {name:string;sku:string;description:string;geometry:GeometryDefinition;appearance:Appearance;weightGrams:number;allowedOrientations:Box['allowedOrientations'];stackable:boolean;fragile:boolean}
export interface SavedShape {id:string;template:ShapeTemplate;version:number;createdAt:string;updatedAt:string}
export const MAX_VERTICES=128;
export const shapeNames={BOX:'Rectangular box',CYLINDER:'Cylinder',PRISM:'Prism',EXTRUDED_POLYGON:'Extruded polygon'};
export const definitionFor=(box:Pick<Box,'size'|'geometry'>):GeometryDefinition=>box.geometry||{type:'BOX',...box.size};
export const isBox=(box:Pick<Box,'size'|'geometry'>)=>definitionFor(box).type==='BOX';
export function shapeBounds(shape:GeometryDefinition):Size {
  if(shape.type==='BOX')return {width:shape.width,height:shape.height,depth:shape.depth};
  if(shape.type==='CYLINDER')return {width:shape.radius*2,height:shape.height,depth:shape.radius*2};
  return {width:Math.max(0,...shape.vertices.map(p=>p.x)),height:shape.height,depth:Math.max(0,...shape.vertices.map(p=>p.z))};
}
export const normalizeVertices=(vertices:Vertex[])=>{const x=Math.min(...vertices.map(p=>p.x)),z=Math.min(...vertices.map(p=>p.z));return vertices.map(p=>({x:p.x-x,z:p.z-z}));};
const cross=(a:Vertex,b:Vertex,c:Vertex)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const on=(a:Vertex,b:Vertex,p:Vertex)=>cross(a,b,p)===0&&p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.z>=Math.min(a.z,b.z)&&p.z<=Math.max(a.z,b.z);
const intersects=(a:Vertex,b:Vertex,c:Vertex,d:Vertex)=>Math.sign(cross(a,b,c))*Math.sign(cross(a,b,d))<0&&Math.sign(cross(c,d,a))*Math.sign(cross(c,d,b))<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b);
export const twiceArea=(vertices:Vertex[])=>vertices.reduce((sum,p,i)=>{const q=vertices[(i+1)%vertices.length];return sum+p.x*q.z-q.x*p.z;},0);
export function shapeVolume(shape:GeometryDefinition):number {
  if(shape.type==='BOX')return shape.width*shape.height*shape.depth;
  if(shape.type==='CYLINDER')return Math.PI*shape.radius**2*shape.height;
  return Math.abs(twiceArea(shape.vertices))/2*shape.height;
}
export function shapeErrors(shape:GeometryDefinition):string[]{
  const errors:string[]=[],positive=(v:number)=>Number.isInteger(v)&&v>=1&&v<=2147483647;
  if(!positive(shape.height))errors.push('Height must be 1–1,000,000 mm.');
  if(shape.type==='BOX'){if(!positive(shape.width)||!positive(shape.depth))errors.push('Box dimensions must be positive integer millimeters.');return errors;}
  if(shape.type==='CYLINDER'){if(!positive(shape.radius)||shape.radius>1073741823)errors.push('Radius must be 1–500,000 mm.');if(!Number.isInteger(shape.segments)||shape.segments<8||shape.segments>128)errors.push('Tessellation must be 8–128 segments.');return errors;}
  if(!shape.closed)errors.push('Close the polygon before saving.');const p=shape.vertices,n=p.length;
  if(n<3||n>MAX_VERTICES)return [...errors,`Polygon needs 3–${MAX_VERTICES} vertices.`];
  if(p.some(v=>![v.x,v.z].every(c=>Number.isInteger(c)&&c>=0&&c<=2147483647)))return [...errors,'Coordinates must be finite integer millimeters from 0 to 1,000,000.'];
  if(Math.min(...p.map(v=>v.x))!==0||Math.min(...p.map(v=>v.z))!==0)errors.push('Normalize the footprint so minimum X and Z are zero.');
  if(new Set(p.map(v=>`${v.x},${v.z}`)).size!==n)errors.push('Vertices must be distinct; do not repeat the closing vertex.');
  if(twiceArea(p)===0)errors.push('Polygon must have nonzero area.');
  for(let i=0;i<n;i++){
    const a=p[i],b=p[(i+1)%n],c=p[(i+2)%n];if(a.x===b.x&&a.z===b.z||cross(a,b,c)===0)errors.push('Remove zero-length or collinear polygon segments.');
    for(let j=i+1;j<n;j++)if(j!==i+1&&!(i===0&&j===n-1)&&intersects(a,b,p[j],p[(j+1)%n]))errors.push('Polygon edges must not intersect or touch.');
  }
  return [...new Set(errors)];
}
export function preset(type:GeometryDefinition['type']):GeometryDefinition {
  switch(type){case 'BOX':return {type,width:600,height:400,depth:300};case 'CYLINDER':return {type,radius:250,height:600,segments:32};case 'PRISM':return {type,vertices:[{x:0,z:0},{x:800,z:0},{x:0,z:600}],height:400,closed:true};default:return {type,vertices:[{x:0,z:0},{x:1000,z:0},{x:1000,z:300},{x:300,z:300},{x:300,z:1000},{x:0,z:1000}],height:400,closed:true};}
}
export function newTemplate(type:GeometryDefinition['type']):ShapeTemplate{return {name:shapeNames[type],sku:'CUSTOM-'+type,description:'',geometry:preset(type),appearance:{color:'#328b96',finish:'MATTE'},weightGrams:1000,allowedOrientations:type==='BOX'?['XYZ','XZY','YXZ','YZX','ZXY','ZYX']:['XYZ','ZYX'],stackable:type==='BOX',fragile:false};}
