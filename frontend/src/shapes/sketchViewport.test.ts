import {it,expect} from 'vitest';
import {fitSketchViewport} from './sketchViewport';
const corners=[{x:0,z:0},{x:1000,z:0},{x:1000,z:1000},{x:0,z:1000}];
it('centers a closed polygon and reserves pixel padding at every boundary',()=>{
  for(const [width,height] of [[500,350],[240,350],[900,280]]){
    const view=fitSketchViewport(corners,2000,width,height,true);
    expect(view.x+view.width/2).toBeCloseTo(500);expect(view.z+view.height/2).toBeCloseTo(500);
    for(const p of corners){const x=(p.x-view.x)/view.unitsPerPixel,z=(p.z-view.z)/view.unitsPerPixel;expect(x).toBeGreaterThanOrEqual(43.99);expect(z).toBeGreaterThanOrEqual(43.99);expect(width-x).toBeGreaterThanOrEqual(43.99);expect(height-z).toBeGreaterThanOrEqual(43.99);}
  }
});
it('fits the complete drawing grid for open contours and includes vertices beyond a changed extent',()=>{
  const view=fitSketchViewport(corners,2000,500,350,false);expect(view.x+view.width/2).toBeCloseTo(1000);
  const smaller=fitSketchViewport(corners,100,500,350,false);expect(smaller.x+smaller.width/2).toBeCloseTo(500);
  expect(fitSketchViewport([],5000,500,350,false).x+fitSketchViewport([],5000,500,350,false).width/2).toBeCloseTo(2500);
});
it('does not mutate millimeter coordinates when fitting or resizing',()=>{
  const original=structuredClone(corners);for(const extent of [100,2000,1000000])fitSketchViewport(corners,extent,320,350,true);expect(corners).toEqual(original);
});
it('handles empty, degenerate and nonfinite drafts without an invalid viewBox',()=>{
  for(const points of [[],[{x:0,z:0}],[{x:NaN,z:Infinity}]])expect(Object.values(fitSketchViewport(points,2000,400,350,true)).every(Number.isFinite)).toBe(true);
});
