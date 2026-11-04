import {describe,it,expect} from 'vitest';
import {Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {definitionFor,normalizeVertices,preset,shapeBounds,shapeErrors,shapeVolume} from './geometry';
import {buildGeometry} from './mesh';
import {useEditor} from '../store';
import {validate} from '../geometry';
import type {Box,Project} from '../types';
describe('typed geometry and true source meshes',()=>{
  it('validates all implemented source types with analytic bounds and volume',()=>{
    for(const type of ['BOX','CYLINDER','PRISM','EXTRUDED_POLYGON'] as const)expect(shapeErrors(preset(type))).toEqual([]);
    expect(shapeBounds(preset('CYLINDER'))).toEqual({width:500,height:600,depth:500});expect(shapeVolume(preset('EXTRUDED_POLYGON'))).toBe(204000000);
  });
  it('rejects intersecting, open, repeated, degenerate, nonfinite and excessive contours',()=>{
    const base={type:'EXTRUDED_POLYGON' as const,height:400,closed:true};
    for(const vertices of [[{x:0,z:0},{x:100,z:100},{x:0,z:100},{x:100,z:0}],[{x:0,z:0},{x:100,z:0},{x:200,z:0}],[{x:0,z:0},{x:NaN,z:100},{x:100,z:0}],Array.from({length:129},()=>({x:0,z:0}))])expect(shapeErrors({...base,vertices})).not.toEqual([]);
    expect(shapeErrors({...preset('EXTRUDED_POLYGON'),type:'EXTRUDED_POLYGON',closed:false,vertices:[{x:0,z:0},{x:1,z:0},{x:0,z:1}]})).not.toEqual([]);
    expect(shapeErrors({type:'CYLINDER',radius:0,height:-1,segments:300})).toHaveLength(3);
  });
  it('normalizes source coordinates without changing relative contour shape',()=>expect(normalizeVertices([{x:100,z:200},{x:200,z:200},{x:100,z:300}])).toEqual([{x:0,z:0},{x:100,z:0},{x:0,z:100}]));
  it('extrudes an L as a closed real mesh with correct volume and finite normals',()=>{
    const shape=preset('EXTRUDED_POLYGON'),geometry=buildGeometry(shape),positions=geometry.getAttribute('position'),normals=geometry.getAttribute('normal');let volume=0;
    for(let i=0;i<positions.count;i+=3){const a=new Vector3().fromBufferAttribute(positions,i),b=new Vector3().fromBufferAttribute(positions,i+1),c=new Vector3().fromBufferAttribute(positions,i+2);volume+=a.dot(b.cross(c))/6;}
    expect(Math.abs(volume)).toBeCloseTo(shapeVolume(shape)/1e9,6);expect([...normals.array].every(Number.isFinite)).toBe(true);expect(positions.count).toBeGreaterThan(30);geometry.dispose();
  });
  it('renders a genuine concavity rather than its bounding box',()=>{
    const geometry=buildGeometry(preset('EXTRUDED_POLYGON')),material=new MeshBasicMaterial(),mesh=new Mesh(geometry,material);mesh.updateMatrixWorld(true);
    expect(new Raycaster(new Vector3(.2,2,.2),new Vector3(0,-1,0)).intersectObject(mesh)).toHaveLength(0);
    expect(new Raycaster(new Vector3(-.4,2,-.4),new Vector3(0,-1,0)).intersectObject(mesh).length).toBeGreaterThan(0);geometry.dispose();material.dispose();
  });
  it('keeps source meshes inside their upright and yaw-rotated bounds',()=>{
    for(const type of ['BOX','CYLINDER','PRISM','EXTRUDED_POLYGON'] as const)for(const orientation of ['XYZ','ZYX'] as const){const shape=preset(type),g=buildGeometry(shape,orientation);g.computeBoundingBox();const size=g.boundingBox!.getSize(new Vector3()),bounds=shapeBounds(shape);expect(size.x).toBeCloseTo((orientation==='XYZ'?bounds.width:bounds.depth)/1000,5);expect(size.y).toBeCloseTo(bounds.height/1000,5);expect(size.z).toBeCloseTo((orientation==='XYZ'?bounds.depth:bounds.width)/1000,5);g.dispose();}
  });
  it('returns empty geometry for invalid contours instead of broken triangles',()=>{const g=buildGeometry({type:'EXTRUDED_POLYGON',vertices:[],height:400,closed:false});expect(g.getAttribute('position')).toBeUndefined();g.dispose();});
  it('retains legacy definitions and updates derived bounds while preserving instance identity',()=>{
    const old:Box={id:'a',name:'Old',sku:'B',size:{width:100,height:200,depth:300},weightGrams:1000,allowedOrientations:['XYZ'],orientation:'XYZ',position:{x:0,y:0,z:0},stackable:true,fragile:false};expect(definitionFor(old)).toEqual({type:'BOX',...old.size});
    const project={id:'p',objects:[old]} as Project;useEditor.getState().load(project);useEditor.getState().updateBox('a',{size:{width:400,height:200,depth:300}});expect(useEditor.getState().project!.objects[0].geometry).toEqual({type:'BOX',width:400,height:200,depth:300});useEditor.setState({project:null});
  });
  it('uses enclosing volumes and floor-only restrictions explicitly for custom objects',()=>{
    const geometry=preset('CYLINDER');const object:Box={id:'custom',name:'Cylinder',sku:'C',geometry,size:shapeBounds(geometry),weightGrams:1000,allowedOrientations:['XYZ','ZYX'],orientation:'XYZ',position:{x:0,y:100,z:0},stackable:false,fragile:false};expect(validate({size:{width:3000,height:2000,depth:3000},maxWeightGrams:10000},[object])).toEqual(expect.arrayContaining([expect.stringContaining('support')]));
  });
});
