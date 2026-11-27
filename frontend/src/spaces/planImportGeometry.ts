import {Parser} from '@dxfjs/parser';
import type {Vertex} from '../shapes/geometry';
import {MAX_VERTICES} from '../shapes/geometry';
import type {Space} from '../types';
import {spaceErrors} from './model';

export type PlanUnit = 'mm' | 'm';
export const unitMm = (unit: PlanUnit) => unit === 'm' ? 1000 : 1;
const dxfUnits: Record<number, [string, number]> = {
  1: ['inches', 25.4], 2: ['feet', 304.8], 4: ['millimeters', 1],
  5: ['centimeters', 10], 6: ['meters', 1000],
};
export const dxfUnit = (code: number) => Object.hasOwn(dxfUnits, code) ? dxfUnits[code] : undefined;

export function calibratedScale(points: Vertex[], distance: number, unit: PlanUnit) {
  if (points.length !== 2 || !(distance > 0)) return undefined;
  const [a,b] = points;
  const scale = distance * unitMm(unit) / Math.hypot(b.x-a.x,b.z-a.z);
  return Number.isFinite(scale) && scale > 0 ? scale : undefined;
}

export function importedSpace(space: Space, points: Vertex[], scale: number) {
  if (!space.definition || points.length < 3 || points.length > MAX_VERTICES ||
      points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.z)) ||
      !Number.isFinite(scale) || scale <= 0) {
    return {errors: ['A finite scale and a closed contour with 3–128 vertices are required.']};
  }
  const minX = Math.min(...points.map(p => p.x)), minZ = Math.min(...points.map(p => p.z));
  const footprint = points.map(p => ({x:Math.round((p.x-minX)*scale),z:Math.round((p.z-minZ)*scale)}));
  const width = Math.max(...footprint.map(p => p.x)), depth = Math.max(...footprint.map(p => p.z));
  const result = {...space, size:{...space.size,width,depth}, definition:{...space.definition,footprint,closed:true}};
  const errors = spaceErrors(result);
  if (!Number.isInteger(space.size.height) || space.size.height < 1 || space.size.height > 1_000_000) {
    errors.push('Room height must be a whole number from 1 to 1,000,000 mm.');
  }
  return {space:result,errors};
}

const invalidDxf = 'Invalid or unsupported DXF. Select an ASCII DXF with a complete ENTITIES section.';

// The parser does not retain extrusion groups. Track them by entity order so
// outlines in another coordinate plane cannot be flattened into a false room.
function inspectDxf(source: string) {
  const pairs = source.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  if (pairs.length % 2 || pairs.at(-2)?.trim() !== '0' || pairs.at(-1)?.trim() !== 'EOF')
    throw new Error(invalidDxf);
  let section = '', hasEntities = false, extrusion: number[] | undefined;
  const normals = {LWPOLYLINE:[] as number[][],POLYLINE:[] as number[][],LINE:[] as number[][]};
  for (let i=0;i<pairs.length;i+=2) {
    const code = pairs[i].trim();
    const value = pairs[i+1].trim();
    if (!/^\d{1,4}$/.test(code)) throw new Error(invalidDxf);
    if (Number(code)===0 && value==='SECTION') {
      if (section || pairs[i+2]?.trim()!=='2' || !pairs[i+3]?.trim()) throw new Error(invalidDxf);
      section = pairs[i+3].trim();
      if (section==='ENTITIES') {
        if (hasEntities) throw new Error(invalidDxf);
        hasEntities = true;
      }
      i+=2;
    } else if (Number(code)===0 && value==='ENDSEC') {
      if (!section) throw new Error(invalidDxf);
      section = '';
      extrusion = undefined;
    } else if (Number(code)===0 && value==='EOF') {
      if (section || i!==pairs.length-2) throw new Error(invalidDxf);
    } else if (section==='ENTITIES') {
      if (Number(code)===0) {
        extrusion = undefined;
        if (value==='LWPOLYLINE'||value==='POLYLINE'||value==='LINE') {
          extrusion = [0,0,1];
          normals[value].push(extrusion);
        }
      } else if (extrusion) {
        const axis = [210,220,230].indexOf(Number(code));
        if (axis>=0) extrusion[axis] = Number(value);
      }
    }
  }
  if (!hasEntities) throw new Error(invalidDxf);
  return {source:pairs.join('\n')+'\n',normals};
}

const standardPlane = (normal: number[] | undefined) => normal?.[0]===0 && normal[1]===0 && normal[2]===1;

export async function readDxf(source: string) {
  const inspected = inspectDxf(source);
  let drawing: Awaited<ReturnType<Parser['parse']>>;
  try {
    drawing = await new Parser().parse(inspected.source);
  } catch {
    throw new Error(invalidDxf);
  }
  const {lwPolylines,polylines,lines:segments} = drawing.entities;
  const paths: Vertex[][] = [];
  const contours: {vertices:Vertex[];layer:string}[] = [];
  let skipped = 0;
  const entities = [
    ...lwPolylines.map((entity,i)=>({entity,normal:inspected.normals.LWPOLYLINE[i]})),
    ...polylines.map((entity,i)=>({entity,normal:inspected.normals.POLYLINE[i]})),
  ];
  for (const {entity,normal} of entities) {
    if (entity.inPaperSpace || (entity.layoutTabName && entity.layoutTabName.toLowerCase() !== 'model')) continue;
    const closed = !!(entity.flag & 1);
    if (!standardPlane(normal) || (entity.flag & (2|4|8|16|32|64)) ||
        ('numberOfVertices' in entity && entity.numberOfVertices !== entity.vertices.length) ||
        entity.vertices.some(p => p.bulge || ('flag' in p && p.flag) ||
          ('z' in p && (p.z??0)!==0))) {
      skipped++;
      continue;
    }
    const vertices = entity.vertices.map(p => ({x:p.x,z:-p.y}));
    if (vertices.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.z))) { skipped++; continue; }
    const first = vertices[0], last = vertices.at(-1);
    const repeated = first && last && first.x === last.x && first.z === last.z;
    if (repeated) vertices.pop();
    if (closed || repeated) {
      if (vertices.length >= 3 && vertices.length <= MAX_VERTICES) contours.push({vertices,layer:entity.layerName || '0'});
      else skipped++;
    } else if (vertices.length >= 2) paths.push(vertices);
  }
  if (!contours.length) throw new Error('No supported closed DXF contours found. Export a closed, straight-edged 2D polyline with 3–128 vertices, or return to manual creation.');
  for (const [i,line] of segments.entries()) {
    if (standardPlane(inspected.normals.LINE[i]) && !line.inPaperSpace && (!line.layoutTabName || line.layoutTabName.toLowerCase() === 'model') &&
        [line.startX,line.startY,line.endX,line.endY].every(Number.isFinite) &&
        (line.startZ ?? 0) === (line.endZ ?? 0)) {
      paths.push([{x:line.startX,z:-line.startY},{x:line.endX,z:-line.endY}]);
    }
  }
  return {contours, paths, skipped, unit:dxfUnit(Number(drawing.header.$INSUNITS))};
}
