import {Canvas} from '@react-three/fiber';
import {Edges,OrbitControls} from '@react-three/drei';
import {useShapeGeometry} from './ShapeMesh';
import {shapeBounds,shapeErrors,type Appearance,type GeometryDefinition} from './geometry';
function PreviewMesh({shape,appearance}:{shape:GeometryDefinition;appearance:Appearance}){const geometry=useShapeGeometry(shape);return <mesh geometry={geometry}><meshStandardMaterial color={appearance.color} roughness={appearance.finish==='GLOSS'?.18:.7}/><Edges color="#1a545d"/></mesh>;}
export function ShapePreview({shape,appearance}:{shape:GeometryDefinition;appearance:Appearance}){
  const errors=shapeErrors(shape),b=shapeBounds(shape),extent=Math.max(b.width,b.height,b.depth,100)/1000;
  if(errors.length)return <div className="shape-preview invalid" role="status"><strong>Fix the contour to preview</strong><ul>{errors.map(e=><li key={e}>{e}</li>)}</ul></div>;
  return <div className="shape-preview" aria-label="Live shape preview"><Canvas key={extent} camera={{position:[extent*1.6,extent*1.1,extent*1.8],near:.001,far:extent*30,fov:42}}><color attach="background" args={['#edf3f4']}/><ambientLight intensity={1.5}/><directionalLight position={[5,8,5]} intensity={2}/><PreviewMesh shape={shape} appearance={appearance}/><gridHelper args={[extent*3,12,'#a8c8c8','#d8e5e5']} position={[0,-b.height/2000-.005,0]}/><OrbitControls makeDefault minDistance={extent*.2} maxDistance={extent*8}/></Canvas><span>Actual source mesh · orbit / zoom</span></div>;
}
