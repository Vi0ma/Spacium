import { oriented } from '../geometry';
import { footprint } from '../shapes/footprints';
import type { Vertex } from '../shapes/geometry';
import { twiceArea } from '../shapes/geometry';
import { obstacleBox, rectangle } from '../spaces/model';
import type { Box, Project } from '../types';

type Point = readonly [number, number];
type Plane = {base: Point[]; top: Point[]};
type Solid = Plane & {id: string; depth: number; profile: Vertex[]; structure: boolean};
type Wire = {points: Point[]; closed?: boolean; detail?: boolean};

const azimuth = Math.PI * 37 / 180;
const elevation = Math.PI * 28 / 180;
const cameraX = Math.sin(azimuth), cameraZ = Math.cos(azimuth);
const sinElevation = Math.sin(elevation), cosElevation = Math.cos(elevation);

function project({x,z}: Vertex, y: number): Point {
  return [x * cameraZ - z * cameraX, (x * cameraX + z * cameraZ) * sinElevation - y * cosElevation];
}

function solidFor(box: Box, structure: boolean): Solid {
  const raw = footprint(box);
  const profile = twiceArea(raw) < 0 ? raw.reverse() : raw;
  const bottom = box.position.y;
  const top = bottom + oriented(box.size, box.orientation).height;
  const depth = profile.reduce((sum, v) => sum + v.x * cameraX + v.z * cameraZ, 0) / profile.length;
  return {
    id: box.id, profile, structure,
    depth: depth * cosElevation + (bottom + top) / 2 * sinElevation,
    base: profile.map(v => project(v, bottom)),
    top: profile.map(v => project(v, top)),
  };
}

function visibleSides(solid: Solid) {
  return solid.profile.flatMap((a, i) => {
    const j = (i + 1) % solid.profile.length;
    const b = solid.profile[j];
    const outwardX = b.z - a.z, outwardZ = a.x - b.x;
    const facing = outwardX * cameraX + outwardZ * cameraZ;
    if (facing <= 0) return [];
    // The light comes from the upper left of the drawing.
    return [{points: [solid.base[i], solid.base[j], solid.top[j], solid.top[i]],
      shade: outwardX * cameraZ - outwardZ * cameraX <= 0 ? 'light' as const : 'dark' as const}];
  });
}

function projectGeometry(projectData: Project) {
  const {space, scenario, objects} = projectData;
  const {width, height, depth} = space.size;
  const definition = space.definition;
  const outline = definition && definition.footprint.length >= 3 ? definition.footprint : rectangle(width, depth);
  const floor = outline.map(vertex => project(vertex, 0));
  const wire: Wire[] = [];
  if (!definition && scenario !== 'PALLET') {
    const roof = outline.map(vertex => project(vertex, height));
    wire.push({points: roof, closed: true}, ...roof.map((point, i) => ({points: [floor[i], point]})));
  }
  if (!definition) {
    const divisions = scenario === 'CONTAINER' ? 8 : 6;
    for (let i = 1; i < divisions; i++) {
      const z = depth * i / divisions;
      wire.push({points: [project({x:0,z},0), project({x:width,z},0)], detail: true});
      if (scenario === 'CONTAINER') {
        wire.push({points: [project({x:width,z},0), project({x:width,z},height)], detail: true});
      }
    }
  }
  const solids = [
    ...(definition?.obstacles ?? []).map(obstacle => solidFor(obstacleBox(obstacle), true)),
    ...objects.filter(object => !object.unplaced).map(object => solidFor(object, false)),
  ].sort((a, b) => a.depth - b.depth);
  return {floor, wire, solids};
}

// Both presentations reuse the same projected geometry. The query supplies
// immutable project snapshots, so replacing one naturally invalidates its entry.
const drawings = new WeakMap<Project, ReturnType<typeof projectGeometry>>();

export function projectDrawing(projectData: Project, compact: boolean) {
  let drawing = drawings.get(projectData);
  if (!drawing) {
    drawing = projectGeometry(projectData);
    drawings.set(projectData, drawing);
  }

  const width = compact ? 128 : 480;
  const height = compact ? 80 : 292;
  const margin = compact ? 7 : 24;
  const points = [
    ...drawing.floor,
    ...drawing.wire.flatMap(line => line.points),
    ...drawing.solids.flatMap(({base, top}) => [...base, ...top]),
  ];
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const [x,y] of points) {
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  const scale = Math.min((width - 2 * margin) / Math.max(right - left, 1),
    (height - 2 * margin) / Math.max(bottom - top, 1));
  const fit = (vertices: Point[]): Point[] => vertices.map(([x,y]) => [
    width / 2 + (x - (left + right) / 2) * scale,
    height / 2 + (y - (top + bottom) / 2) * scale,
  ]);
  return {
    width, height, margin,
    // Bounds in the same coordinates as the fitted vertices, before viewport padding.
    bounds: {
      x: (width - (right - left) * scale) / 2,
      y: (height - (bottom - top) * scale) / 2,
      width: (right - left) * scale,
      height: (bottom - top) * scale,
    },
    floor: fit(drawing.floor),
    wire: drawing.wire.filter(line => !compact || !line.detail).map(line => ({...line, points: fit(line.points)})),
    solids: drawing.solids.map(solid => ({
      id: solid.id, structure: solid.structure, base: fit(solid.base), top: fit(solid.top),
      sides: visibleSides(solid).map(side => ({...side, points: fit(side.points)})),
    })),
  };
}
