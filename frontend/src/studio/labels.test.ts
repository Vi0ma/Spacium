import {afterEach,it,expect} from 'vitest';
import {layoutLabels,type LabelCandidate} from './labels';
import {useEditor} from '../store';
import {previewProject} from '../optimization';
import {filterObjects} from './scene';
import type {Box,Project,OptimizationResult} from '../types';
const candidate=(id:string,x=200,y=200,distance=10):LabelCandidate=>({id,x,y,distance,compact:false});
const a:Box={id:'a',name:'Grandmother gift',instanceReference:'2446',description:'Gift shipment',sku:'BOX-40',size:{width:600,height:400,depth:300},weightGrams:1000,allowedOrientations:['XYZ'],orientation:'XYZ',position:{x:0,y:0,z:0},stackable:true,fragile:false};
const b:Box={...a,id:'b',name:'Documents',instanceReference:'2447',description:'Administrative documents',position:{x:600,y:0,z:0}};
const project={id:'p',name:'Identity',scenario:'TRUCK',objects:[a,b],space:{size:{width:2000,height:2000,depth:2000},maxWeightGrams:100000},version:0} as Project;
it('prioritizes the selected label and moves neighboring labels into nonoverlapping slots',()=>{
  const placed=layoutLabels([candidate('a'),candidate('b')],800,600,'b');expect(placed.map(p=>p.id)).toEqual(['b','a']);expect(Math.abs(placed[0].top-placed[1].top)).toBeGreaterThan(placed[0].height);
});
it('prioritizes nearest labels with stable ties and preserves separated labels',()=>{
  expect(layoutLabels([candidate('b'),candidate('a',200,200,5),candidate('c',500)],800,600,null).map(p=>p.id)).toEqual(['a','b','c']);
  expect(layoutLabels([candidate('b'),candidate('a')],800,600,null)[0].id).toBe('a');
});
it('rejects offscreen labels and uses compact dimensions at distance',()=>{
  expect(layoutLabels([candidate('x',-1),candidate('y',200,-1),candidate('z',900)],800,600,null)).toEqual([]);
  expect(layoutLabels([{...candidate('a'),compact:true}],800,600,null)[0]).toMatchObject({width:136,height:36});
});
it('handles 100 candidates deterministically without mutating their identities',()=>{
  const candidates=Array.from({length:100},(_,i)=>candidate(String(i),(i%10)*200+100,Math.floor(i/10)*60+60));
  expect(layoutLabels(candidates,2100,700,null)).toHaveLength(100);expect(candidates[0].x).toBe(100);
});
afterEach(()=>useEditor.setState({project:null,selected:null,dirty:false,hiddenIds:[],inspectorOpen:false,focusRequest:null}));
it('edits one UUID without changing an identical product instance or template data',()=>{
  useEditor.getState().load(project);useEditor.getState().updateBox('a',{name:'Updated gift',instanceReference:'2446-NEW',description:'Changed'});
  const objects=useEditor.getState().project!.objects;expect(objects[1]).toEqual(b);expect(objects[0].id).toBe('a');expect(a.name).toBe('Grandmother gift');
  expect(filterObjects(objects,'2446-new','all')).toEqual([objects[0]]);
});
it('preserves metadata through preview and rejects metadata loss',()=>{
  const result={placements:[{...b,position:{x:0,y:0,z:0}},{...a,position:{x:600,y:0,z:0}}],unplaced:[],validation:{valid:true}} as unknown as OptimizationResult;
  expect(previewProject(project,result).objects[0]).toMatchObject({id:'a',name:a.name,instanceReference:'2446',description:a.description,position:{x:600,y:0,z:0}});
  expect(()=>previewProject(project,{...result,placements:result.placements.map(o=>({...o,instanceReference:undefined}))})).toThrow('changed object identity');
});
