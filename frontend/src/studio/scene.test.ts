import {afterEach,describe,it,expect} from 'vitest';
import type {Box,Project} from '../types';
import {supportingObject} from '../geometry';
import {filterObjects,geometryType,objectCenter,objectErrors,placementStatus,supportHierarchy} from './scene';
import {useEditor} from '../store';
const base:Box={id:'base',name:'Carton',sku:'BASE',size:{width:1000,height:200,depth:1000},weightGrams:1000,allowedOrientations:['XYZ','YXZ'],orientation:'XYZ',position:{x:0,y:0,z:0},stackable:true,fragile:false};
const top:Box={...base,id:'top',sku:'TOP',size:{width:200,height:200,depth:200},position:{x:100,y:200,z:100}};
const space={size:{width:3000,height:2000,depth:3000},maxWeightGrams:100000};
describe('scene inventory and support relationships',()=>{
  it('includes unplaced inventory; searches names/SKUs and filters actual statuses',()=>{
    const unplaced={...top,id:'unplaced',unplaced:true},locked={...base,id:'locked',locked:true,fragile:true};const boxes=[base,top,unplaced,locked];
    expect(filterObjects(boxes,'','all')).toHaveLength(4);expect(filterObjects(boxes,' top ','all')).toEqual([top,unplaced]);
    expect(filterObjects(boxes,'','unplaced')).toEqual([unplaced]);expect(filterObjects(boxes,'','placed')).toHaveLength(3);
    expect(filterObjects(boxes,'','stacked')).toEqual([top]);expect(filterObjects(boxes,'','locked')).toEqual([locked]);expect(filterObjects(boxes,'','fragile')).toEqual([locked]);
  });
  it('requires exact top face and full rotated footprint, not proximity',()=>{
    expect(supportingObject(top,[base,top])).toBe(base);
    expect(supportingObject({...top,position:{...top.position,y:201}},[base])).toBeUndefined();
    expect(supportingObject({...top,position:{...top.position,x:900}},[base])).toBeUndefined();
    expect(supportingObject({...top,size:{width:200,height:1200,depth:200},orientation:'YXZ'},[base])).toBeUndefined();
  });
  it('excludes fragile/non-stackable/unplaced support and fragile elevated cargo',()=>{
    for(const patch of [{fragile:true},{stackable:false},{unplaced:true}])expect(supportingObject(top,[{...base,...patch}])).toBeUndefined();
    expect(supportingObject({...top,fragile:true},[base])).toBeUndefined();expect(supportingObject({...top,unplaced:true},[base])).toBeUndefined();
  });
  it('builds ascending trees, marks floating roots, and recomputes after movement',()=>{
    const third={...top,id:'third',position:{...top.position,y:400}},floating={...top,id:'floating',position:{...top.position,y:900}};
    const tree=supportHierarchy([base,top,third,floating]);expect(tree.parents.get('third')).toBe('top');expect(tree.roots.map(b=>b.id)).toEqual(['base','floating']);expect(placementStatus(floating,[base])).toBe('Unsupported');
    expect(supportHierarchy([base,{...top,position:{...top.position,x:2000}},third]).parents.size).toBe(0);
  });
  it('attributes errors by stable ID even when names are identical',()=>{
    const invalid={...top,position:{...top.position,y:900}};
    expect(objectErrors(base,space,[base,invalid])).toEqual([]);expect(objectErrors(invalid,space,[base,invalid])[0]).toContain('requires full support');
  });
  it('describes only the implemented box and computes volume and rotated focus center',()=>{
    expect(geometryType(top).label).toBe('Rectangular box');expect(geometryType(top).volume(top)).toBe(8000000);expect(objectCenter(top)).toEqual([.2,.3,.2]);
  });
});
afterEach(()=>useEditor.setState({project:null,selected:null,dirty:false,hiddenIds:[],inspectorOpen:false,focusRequest:null}));
it('keeps visibility out of persisted geometry, preserves IDs, and clears workspace state on load',()=>{
  const project={id:'project-a',name:'A',scenario:'TRUCK',space,objects:[base],version:0} as Project;
  useEditor.getState().load(project);useEditor.getState().toggleVisibility(base.id);useEditor.getState().inspect(base.id);useEditor.getState().focus(base.id);
  expect(useEditor.getState().dirty).toBe(false);expect(useEditor.getState().project?.objects).toEqual([base]);
  useEditor.getState().updateBox(base.id,{name:'Changed'});expect(useEditor.getState().project?.objects[0].id).toBe('base');
  useEditor.getState().load({...project,id:'project-b'});expect(useEditor.getState().hiddenIds).toEqual([]);expect(useEditor.getState().selected).toBeNull();expect(useEditor.getState().inspectorOpen).toBe(false);expect(useEditor.getState().focusRequest).toBeNull();
});
