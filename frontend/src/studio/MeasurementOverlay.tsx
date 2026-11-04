import {Html,Line} from '@react-three/drei';
import {useMeasurement,displayDistance,measuredDistance} from './measurement';
import {useTools} from './editorTools';
export function MeasurementPanel(){
 const m=useMeasurement(),mode=useTools(s=>s.mode),distance=measuredDistance(m.points,m.kind);
 if(mode!=='measure'&&!m.points.length)return null;
 return <section className="measurement-panel" aria-label="Measurement">
  <strong>{m.kind==='2d'?'Horizontal X/Z':'3D point-to-point'}</strong><output aria-label="Measured distance">{distance===null?(m.points.length?'Choose ending point':'Choose starting point'):displayDistance(distance,m.unit)}</output>
  <label>Units<select aria-label="Measurement units" value={m.unit} onChange={e=>m.setUnit(e.target.value as typeof m.unit)}><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option></select></label>
  <button onClick={m.clear} aria-label="Clear measurement">Clear</button>{mode==='measure'&&<button aria-label="Exit measurement" onClick={()=>useTools.getState().set({mode:'select'})}>Exit</button>}
  <small>{m.kind==='2d'?'Click two plan points; Y is excluded.':'Click visible mesh or floor points. Picking uses the rendered surface; distance uses world coordinates.'}</small>
  <details><summary>Picked coordinates (mm)</summary>{m.points.map((p,i)=><div key={i} data-measure-point={i}>X {p.x.toFixed(2)}, Y {p.y.toFixed(2)}, Z {p.z.toFixed(2)}</div>)}</details>
 </section>;
}
export function Measurement3D({extent}:{extent:number}){
 const m=useMeasurement(),points=m.points.map(p=>[p.x/1000,p.y/1000,p.z/1000] as [number,number,number]),distance=measuredDistance(m.points,m.kind),radius=Math.max(.005,Math.min(.04,extent*.006));
 return <>{points.map((p,i)=><mesh key={i} position={p} raycast={()=>{}} renderOrder={10}><sphereGeometry args={[radius,12,8]}/><meshBasicMaterial color="#b444b8" depthTest={false}/></mesh>)}{points.length===2&&<><Line points={points} color="#aa33ad" lineWidth={2} depthTest={false} raycast={()=>{}}/><Html center position={[(points[0][0]+points[1][0])/2,(points[0][1]+points[1][1])/2+radius*3,(points[0][2]+points[1][2])/2]} style={{pointerEvents:'none'}}><span className="measurement-label">{displayDistance(distance!,m.unit)}</span></Html></>}</>;
}
