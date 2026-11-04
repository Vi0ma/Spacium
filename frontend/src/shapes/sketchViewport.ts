import type {Vertex} from './geometry';
export interface SketchViewport {x:number;z:number;width:number;height:number;unitsPerPixel:number}
/** Display-only fit. Open contours retain the full drawing grid; closed contours fit
 * their source bounds. Padding includes the handle and a three-digit vertex label. */
export function fitSketchViewport(vertices:Vertex[],extent:number,width:number,height:number,closed:boolean):SketchViewport {
  width=Math.max(1,width);height=Math.max(1,height);
  const points=vertices.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z));
  const fitPolygon=closed&&points.length>0;
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
  const minX=fitPolygon?Math.min(...xs):Math.min(0,...xs),minZ=fitPolygon?Math.min(...zs):Math.min(0,...zs);
  const maxX=fitPolygon?Math.max(...xs):Math.max(extent,...xs),maxZ=fitPolygon?Math.max(...zs):Math.max(extent,...zs);
  const padding=Math.min(44,width/4,height/4);
  const unitsPerPixel=Math.max(Math.max(1,maxX-minX)/(width-2*padding),Math.max(1,maxZ-minZ)/(height-2*padding));
  return {x:(minX+maxX)/2-width*unitsPerPixel/2,z:(minZ+maxZ)/2-height*unitsPerPixel/2,width:width*unitsPerPixel,height:height*unitsPerPixel,unitsPerPixel};
}
