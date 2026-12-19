import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import * as session from '../session';
import type { Box, Project } from '../types';
import { projectDrawing } from '../ui/projectProjection';
import { ProjectList, SelectedProject } from './ProjectIndex';
import { filterProjects, selectedProject } from './projectSelection';

const baseSpace = {size:{width:2800,height:3600,depth:2400},maxWeightGrams:100000};
const project = (id: string, patch: Partial<Project> = {}): Project => ({
  id, name:'Shared name', scenario:'PALLET', space:baseSpace, objects:[], version:0,
  createdAt:'2025-01-01T00:00:00Z', updatedAt:'2025-01-01T00:00:00Z', ...patch,
});
const box = (id:string, patch:Partial<Box> = {}): Box => ({
  id,name:id,sku:id,size:{width:550,height:950,depth:400},weightGrams:1600,stackable:true,fragile:false,
  position:{x:60,y:0,z:80},orientation:'XYZ',allowedOrientations:['XYZ','ZYX'],...patch,
});
const older = project('older', {scenario:'TRUCK'});
const newer = project('newer', {updatedAt:'2025-02-01T00:00:00Z'});
const projects = [older,newer];
const markup = (selection?:Project) => renderToStaticMarkup(<MemoryRouter><SelectedProject project={selection}/></MemoryRouter>);

it('links the Projects header New project action to scenario selection', () => {
  const edit = vi.spyOn(session, 'useCanEdit').mockReturnValue(true);
  try {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/projects']}><ProjectList/></MemoryRouter>
      </QueryClientProvider>
    );
    expect(html).toMatch(/<a [^>]*href="\/scenarios"[^>]*>[^]*?New project<\/a>/);
  } finally {
    edit.mockRestore();
  }
});

it('filters scenarios and sorts deterministically without changing the source',()=>{
  expect(filterProjects(projects,'','TRUCK')).toEqual([older]);
  expect(filterProjects(projects,'','','oldest')).toEqual(projects);
  const z=project('z',{name:'Zulu'});
  expect(filterProjects([z,...projects],'','','az')).toEqual([newer,older,z]);
  expect(filterProjects([z,...projects],'','','za')).toEqual([z,newer,older]);
});

describe('project inspector selection', () => {
  it('selects the latest timestamp from an unsorted response without mutating it', () => {
    expect(selectedProject(filterProjects(projects,''),null)).toBe(newer);
    expect(projects).toEqual([older,newer]);
  });

  it('selects by ID even when names are identical and renders that project metadata and Studio path', () => {
    const selected = selectedProject(filterProjects(projects,''),older.id);
    expect(selected).toBe(older);
    const html = markup(selected);
    expect(html).toContain('Shared name');
    expect(html).toContain('Truck');
    expect(html).toContain('0 inventory objects');
    expect(html).toContain('0 placed');
    expect(html).toContain('href="/studio/older"');
    expect(html).not.toContain('/studio/newer');
  });

  it('keeps a matching selection, falls back to a visible match, and retains that selection on clear', () => {
    expect(selectedProject(filterProjects(projects,' shared '),older.id)).toBe(older);
    const fallback = selectedProject(filterProjects(projects,'truck'),newer.id);
    expect(fallback).toBe(older);
    expect(selectedProject(filterProjects(projects,''),fallback?.id ?? null)).toBe(older);
  });

  it('shows an empty inspector with no project actions or drawing for zero matches', () => {
    const selection = selectedProject(filterProjects(projects,'nothing'),newer.id);
    expect(selection).toBeUndefined();
    const html = markup(selection);
    expect(html).toContain('No project matches your search.');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('Resume in Studio');
  });

  it('uses the remaining project after deletion and only the new dataset after a scope change', () => {
    expect(selectedProject(filterProjects([older],''),newer.id)).toBe(older);
    expect(selectedProject([],newer.id)).toBeUndefined();
    const other = project('organization-2', {name:'New workspace'});
    expect(selectedProject(filterProjects([other],''),older.id)).toBe(other);
  });
});

function expectFramed(drawing: ReturnType<typeof projectDrawing>) {
  const vertices = [
    ...drawing.floor,
    ...drawing.wire.flatMap(line=>line.points),
    ...drawing.solids.flatMap(solid=>[...solid.base,...solid.top]),
  ];
  for (const [x,y] of vertices) {
    expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
    expect(x).toBeGreaterThanOrEqual(drawing.margin - 1e-7);
    expect(y).toBeGreaterThanOrEqual(drawing.margin - 1e-7);
    expect(x).toBeLessThanOrEqual(drawing.width - drawing.margin + 1e-7);
    expect(y).toBeLessThanOrEqual(drawing.height - drawing.margin + 1e-7);
  }
  const ys=vertices.map(([,y])=>y);
  const xs=vertices.map(([x])=>x);
  expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(drawing.height);
  expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(drawing.width);
}

it('centers the selected preview viewBox on the projected L-shaped floor and raised cargo', () => {
  const footprint = [{x:0,z:0},{x:2800,z:0},{x:2800,z:900},{x:900,z:900},{x:900,z:2400},{x:0,z:2400}];
  const room = project('room', {scenario:'CUSTOM',space:{...baseSpace,definition:{
    version:1,name:'L',description:'',footprint,wallThickness:100,obstacles:[],zones:[],
  }},objects:[box('tower',{size:{width:400,height:3400,depth:400}})]});
  const drawing = projectDrawing(room,false);
  const points = [...drawing.floor, ...drawing.solids[0].base, ...drawing.solids[0].top];
  const xs = points.map(([x])=>x), ys = points.map(([,y])=>y);
  const html = markup(room);
  expect(html).toContain('preserveAspectRatio="xMidYMid meet"');
  const [left,top,width,height] = html.match(/class="project-drawing" viewBox="([^"]+)"/)![1].split(' ').map(Number);
  expect(left).toBeCloseTo(Math.min(...xs));
  expect(top).toBeCloseTo(Math.min(...ys));
  expect(left + width).toBeCloseTo(Math.max(...xs));
  expect(top + height).toBeCloseTo(Math.max(...ys));
  expect(left + width / 2).toBeCloseTo(drawing.width / 2);
  expect(top + height / 2).toBeCloseTo(drawing.height / 2);
});

describe.each([false,true])('orthographic project fit (compact=%s)', compact => {
  it('shows the empty pallet floor without inventing cargo', () => {
    const drawing = projectDrawing(newer,compact);
    expect(drawing.floor).toHaveLength(4);
    expect(drawing.solids).toHaveLength(0);
    expectFramed(drawing);
  });

  it('fits a very tall rotated object and a flat object with one shared scale', () => {
    const tall = box('tall',{size:{width:550,height:3500,depth:400},rotationYDegrees:33});
    const flat = box('flat',{size:{width:550,height:70,depth:400},position:{x:800,y:0,z:690}});
    const drawing = projectDrawing(project('tall-scene',{objects:[tall,flat]}),compact);
    expectFramed(drawing);
    const height = (id:string) => {
      const solid = drawing.solids.find(item=>item.id===id)!;
      return solid.base[0][1]-solid.top[0][1];
    };
    expect(height('tall') / height('flat')).toBeCloseTo(50);
    expect(drawing.solids.find(item=>item.id==='tall')!.sides).toHaveLength(2);
  });

  it('fits a long container including its complete roof and packages at opposite ends', () => {
    const container = project('container',{scenario:'CONTAINER',space:{...baseSpace,size:{width:2350,height:2390,depth:13600}},
      objects:[box('front'),box('back',{position:{x:1500,y:0,z:12900}})]});
    const drawing = projectDrawing(container,compact);
    expect(drawing.wire.some(line=>line.closed)).toBe(true);
    expectFramed(drawing);
  });

  it('fits stacked objects and excludes an unplaced outlier from both drawing and fit', () => {
    const base=box('base');
    const stack=box('stack',{position:{...base.position,y:950}});
    const unplaced=box('unplaced',{unplaced:true,position:{x:99999,y:99999,z:99999}});
    const stacked=project('stacked',{objects:[base,stack]});
    const drawing=projectDrawing(stacked,compact);
    expect(drawing.solids.map(solid=>solid.id)).toEqual(['base','stack']);
    expect(drawing.solids[0].top).toEqual(drawing.solids[1].base);
    expect(projectDrawing({...stacked,objects:[base,stack,unplaced]},compact)).toEqual(drawing);
    expectFramed(drawing);
  });

  it('keeps a concave floor and a nonrectangular object footprint', () => {
    const polygon=[{x:0,z:0},{x:2800,z:0},{x:2800,z:800},{x:1000,z:800},{x:1000,z:2400},{x:0,z:2400}];
    const triangular = box('prism',{geometry:{type:'PRISM',height:950,vertices:[{x:0,z:0},{x:550,z:0},{x:270,z:400}],closed:true}});
    const custom = project('custom',{scenario:'CUSTOM',space:{...baseSpace,definition:{
      version:1,name:'Floor',description:'',footprint:polygon,wallThickness:100,obstacles:[],zones:[],
    }},objects:[triangular]});
    const drawing = projectDrawing(custom,compact);
    expect(drawing.floor).toHaveLength(6);
    expect(drawing.solids[0].top).toHaveLength(3);
    expectFramed(drawing);
  });
});
