import rawFixture from '../../../samples/plan-import-l-room.dxf?raw';
import {describe,expect,it} from 'vitest';
import {calibratedScale,dxfUnit,importedSpace,readDxf} from './planImportGeometry';
import {customSpace,floorArea,spaceErrors} from './model';

const fixture=rawFixture.replace(/\r/g,'');
describe('floor plan import',()=>{
  it('reads closed DXF candidates and preview lines, preserving the recess and room height',async()=>{
    const drawing=await readDxf(fixture);
    expect(drawing.contours.map(c=>c.layer)).toEqual(['ROOM','ANNOTATION']);
    expect(drawing.paths).toHaveLength(1);
    expect(drawing.unit).toEqual(['millimeters',1]);
    const space=customSpace();
    space.size.height=3200;
    const result=importedSpace(space,drawing.contours[0].vertices,1);
    expect(result.errors).toEqual([]);
    expect(result.space?.size).toEqual({width:6000,depth:5000,height:3200});
    expect(result.space?.definition?.footprint).toEqual([
      {x:0,z:0},{x:6000,z:0},{x:6000,z:3000},{x:3000,z:3000},{x:3000,z:5000},{x:0,z:5000},
    ]);
    expect(floorArea(result.space!)).toBe(24_000_000);
    expect(spaceErrors(JSON.parse(JSON.stringify(result.space)))).toEqual([]);
  });

  it('reads legacy closed 2D POLYLINE vertices and leaves unspecified units unresolved',async()=>{
    const drawing=await readDxf([
      '0','SECTION','2','ENTITIES','0','POLYLINE','8','ROOM','70','1',
      ...[[1,1],[5,1],[5,4]].flatMap(([x,y])=>['0','VERTEX','10',x,'20',y]),
      '0','SEQEND','0','ENDSEC','0','EOF',
    ].join('\n'));
    expect(drawing.contours[0].vertices).toEqual([{x:1,z:-1},{x:5,z:-1},{x:5,z:-4}]);
    expect(drawing.unit).toBeUndefined();
    expect(dxfUnit(6)).toEqual(['meters',1000]);
    expect(dxfUnit(1)).toEqual(['inches',25.4]);
    expect(dxfUnit(0)).toBeUndefined();
  });

  it('rejects corrupt drawings and open or curved DXF contours',async()=>{
    await expect(readDxf('fake DXF')).rejects.toThrow(/Invalid/);
    await expect(readDxf(fixture.replace('0\nENDSEC\n0\nEOF','0\nEOF'))).rejects.toThrow(/Invalid/);
    const tilted=fixture.replaceAll('0\nLWPOLYLINE\n8','0\nLWPOLYLINE\n230\n-1\n8');
    await expect(readDxf(tilted)).rejects.toThrow(/No supported closed/);
    const open=fixture.replaceAll('70\n1\n10','70\n0\n10');
    await expect(readDxf(open)).rejects.toThrow(/No supported closed/);
    const curved=fixture.replaceAll('20\n0\n10','20\n0\n42\n1\n10')
      .replace('20\n-700\n10','20\n-700\n42\n1\n10');
    await expect(readDxf(curved)).rejects.toThrow(/No supported closed/);
  });

  it('calibrates in meters or millimeters with two distinct PDF points',()=>{
    const points=[{x:100,z:120},{x:500,z:120}];
    expect(calibratedScale(points,4,'m')).toBe(10);
    expect(calibratedScale(points,4000,'mm')).toBe(10);
    for(const distance of [0,-1,NaN,Infinity])expect(calibratedScale(points,distance,'m')).toBeUndefined();
    expect(calibratedScale([points[0],points[0]],4,'m')).toBeUndefined();
  });

  it('rejects crossing, collapsed and oversized geometry through existing validation',()=>{
    const bow=[{x:0,z:0},{x:10,z:10},{x:10,z:0},{x:0,z:10}];
    const square=[bow[0],bow[2],bow[1],bow[3]];
    expect(importedSpace(customSpace(),bow,100).errors.length).toBeGreaterThan(0);
    for(const scale of [.01,1e6,Infinity,0])expect(importedSpace(customSpace(),square,scale).errors.length).toBeGreaterThan(0);
  });
});
