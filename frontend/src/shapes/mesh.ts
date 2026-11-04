import {BoxGeometry,BufferGeometry,CylinderGeometry,ExtrudeGeometry,Shape,Vector2} from 'three';
import type {Orientation} from '../types';
import {shapeBounds,shapeErrors,type GeometryDefinition} from './geometry';
/** Actual source mesh, centered in its derived envelope. Local Y is always vertical. */
export function buildGeometry(shape:GeometryDefinition,orientation:Orientation='XYZ'):BufferGeometry {
  if(shapeErrors(shape).length)return new BufferGeometry();
  const size=shapeBounds(shape);
  if(shape.type==='BOX'){
    const axes={X:size.width,Y:size.height,Z:size.depth};
    return new BoxGeometry(axes[orientation[0] as 'X'|'Y'|'Z']/1000,axes[orientation[1] as 'X'|'Y'|'Z']/1000,axes[orientation[2] as 'X'|'Y'|'Z']/1000);
  }
  let geometry:BufferGeometry;
  if(shape.type==='CYLINDER')geometry=new CylinderGeometry(shape.radius/1000,shape.radius/1000,shape.height/1000,shape.segments,1,false);
  else{
    const contour=new Shape(shape.vertices.map(p=>new Vector2(p.x/1000,-p.z/1000)));
    geometry=new ExtrudeGeometry(contour,{depth:shape.height/1000,bevelEnabled:false,steps:1,curveSegments:1});
    geometry.rotateX(-Math.PI/2);geometry.translate(-size.width/2000,-size.height/2000,-size.depth/2000);
  }
  if(orientation==='ZYX')geometry.rotateY(Math.PI/2);
  geometry.computeVertexNormals();geometry.computeBoundingBox();return geometry;
}
