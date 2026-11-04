import {rotationPatch} from './studio/rotation';
import {create} from 'zustand';
import type {Project,Box} from './types';
import {definitionFor,shapeBounds} from './shapes/geometry';
import {placementIssues} from './studio/placement';
import {cancelInteraction} from './studio/interaction';
import {organizationId} from './session';
import {useTools} from './studio/editorTools';
import {useCatalogDrag} from './studio/catalogDrag';
export interface DragPreview {object:Box;position:Box['position'];rotationYDegrees?:number}
interface Entry {project:Project;selected:string|null;scope:string|null;bytes:number}
interface EditorState {
 project:Project|null;selected:string|null;dirty:boolean;hiddenIds:string[];inspectorOpen:boolean;focusRequest:{id:string;serial:number}|null;
 drag:DragPreview|null;notice:string|null;past:Entry[];future:Entry[];scope:string|null;clipboard:Box|null;baseline:Project|null;lastEdit:{key:string;at:number}|null;
 previewRotation:(degrees:number)=>void;beginDrag:(id:string)=>void;previewPosition:(position:Box['position'])=>void;endDrag:(cancel?:boolean,allowInvalid?:boolean)=>void;
 toggleVisibility:(id:string)=>void;inspect:(id:string)=>void;focus:(id:string)=>void;load:(p:Project)=>void;patch:(p:Partial<Project>,key?:string)=>void;select:(id:string|null)=>void;updateBox:(id:string,patch:Partial<Box>)=>void;
 undo:()=>void;redo:()=>void;clear:()=>void;rebaseVersion:(version:number)=>void;duplicate:()=>void;remove:()=>void;copy:()=>void;paste:()=>void;
}
const LIMIT=100,BUDGET=8*1024*1024;
const entry=(s:EditorState):Entry=>({project:s.project!,selected:s.selected,scope:s.scope,bytes:JSON.stringify(s.project).length*2});
function bounded(entries:Entry[]){let bytes=entries.reduce((n,e)=>n+e.bytes,0);while(entries.length>LIMIT||bytes>BUDGET){bytes-=entries.shift()!.bytes;}return entries;}
const empty=()=>({project:null,selected:null,dirty:false,hiddenIds:[],inspectorOpen:false,focusRequest:null,drag:null,notice:null,past:[],future:[],scope:organizationId(),clipboard:null,baseline:null,lastEdit:null});
export const useEditor=create<EditorState>((set,get)=>({
 ...empty(),
 clear:()=>{cancelInteraction();useTools.getState().reset();useCatalogDrag.getState().clear();set(empty());},
 load:project=>{cancelInteraction();set(s=>({...empty(),project:structuredClone(project),baseline:project,scope:organizationId(),hiddenIds:s.project?.id===project.id&&s.scope===organizationId()?s.hiddenIds:[]}));},
 rebaseVersion:version=>set(s=>({project:s.project?{...s.project,version}:null,past:[],future:[],drag:null,lastEdit:null})),
 patch:(patch,key)=>{
  const s=get();if(!s.project||s.scope!==organizationId())return;
  if(Object.entries(patch).every(([k,v])=>JSON.stringify(s.project![k as keyof Project])===JSON.stringify(v)))return;
  const coalesce=!!key&&s.lastEdit?.key===key&&Date.now()-s.lastEdit.at<900;
  set({project:{...s.project,...patch},dirty:true,past:coalesce?s.past:bounded([...s.past,entry(s)]),future:[],lastEdit:key?{key,at:Date.now()}:null});
 },
 beginDrag:id=>{const s=get(),b=s.project?.objects.find(b=>b.id===id);if(b&&!b.locked&&!b.unplaced&&s.scope===organizationId())set({drag:{object:b,position:b.position,rotationYDegrees:b.rotationYDegrees},selected:id,lastEdit:null});},
 previewRotation:degrees=>set(s=>s.drag&&s.drag.object.furniture&&Number.isFinite(degrees)?{drag:{...s.drag,...rotationPatch(s.drag.object,degrees)}}:{}),
 previewPosition:position=>set(s=>s.drag?{drag:{...s.drag,position}}:{}),
 endDrag:(cancel=false,allowInvalid=false)=>{const s=get();if(!s.drag||!s.project)return;const b={...s.drag.object,position:s.drag.position,rotationYDegrees:s.drag.rotationYDegrees};const errors=cancel?[]:placementIssues(s.project.space,b,s.project.objects);set({drag:null,notice:errors.length&&!allowInvalid?'Placement cancelled: '+errors[0]:null});if(!cancel&&(!errors.length||allowInvalid)&&(JSON.stringify(b.position)!==JSON.stringify(s.drag.object.position)||b.rotationYDegrees!==s.drag.object.rotationYDegrees))get().updateBox(b.id,{position:b.position,rotationYDegrees:b.rotationYDegrees});},
 toggleVisibility:id=>set(s=>({hiddenIds:s.hiddenIds.includes(id)?s.hiddenIds.filter(i=>i!==id):[...s.hiddenIds,id]})),
 inspect:selected=>set({selected,inspectorOpen:true,lastEdit:null}),
 focus:id=>set(s=>({focusRequest:{id,serial:(s.focusRequest?.serial||0)+1},selected:id})),
 select:selected=>set({selected,lastEdit:null}),
 updateBox:(id,patch)=>{const s=get();if(!s.project)return;const textKey=Object.keys(patch).length===1&&['name','instanceReference','description','sku'].includes(Object.keys(patch)[0])?id+':'+Object.keys(patch)[0]:undefined;
  get().patch({objects:s.project.objects.map(b=>{if(b.id!==id)return b;if(b.locked&&Object.keys(patch).some(k=>['rotationYDegrees','position','orientation','size','geometry','furniture'].includes(k)))return b;const next={...b,...patch};if(patch.geometry)next.size=shapeBounds(patch.geometry);else if(patch.size&&definitionFor(b).type==='BOX')next.geometry={type:'BOX',...patch.size};return next;})},textKey);
 },
 undo:()=>{
  const s=get();if(s.drag){cancelInteraction();get().endDrag(true);return;}const e=s.past.at(-1);if(!s.project||!e)return;
  if(s.scope!==organizationId()||e.scope!==s.scope||e.project.id!==s.project.id){set({past:[],future:[],clipboard:null});return;}
  const project={...s.project,name:e.project.name,space:e.project.space,objects:e.project.objects};
  set({project,past:s.past.slice(0,-1),future:bounded([...s.future,entry(s)]),selected:e.selected&&project.objects.some(b=>b.id===e.selected)?e.selected:null,hiddenIds:s.hiddenIds.filter(id=>project.objects.some(b=>b.id===id)),dirty:JSON.stringify(project)!==JSON.stringify(s.baseline),lastEdit:null,notice:null});
 },
 redo:()=>{
  const s=get(),e=s.future.at(-1);if(s.drag||!s.project||!e)return;
  if(s.scope!==organizationId()||e.scope!==s.scope||e.project.id!==s.project.id){set({past:[],future:[],clipboard:null});return;}
  const project={...s.project,name:e.project.name,space:e.project.space,objects:e.project.objects};
  set({project,future:s.future.slice(0,-1),past:bounded([...s.past,entry(s)]),selected:e.selected&&project.objects.some(b=>b.id===e.selected)?e.selected:null,dirty:JSON.stringify(project)!==JSON.stringify(s.baseline),lastEdit:null,notice:null});
 },
 remove:()=>{const s=get(),b=s.project?.objects.find(b=>b.id===s.selected);if(b&&!b.locked){get().patch({objects:s.project!.objects.filter(o=>o.id!==b.id)});set({selected:null,inspectorOpen:false});}},
 copy:()=>{const s=get(),b=s.project?.objects.find(b=>b.id===s.selected);if(b)set({clipboard:structuredClone(b),notice:'Object copied for this editing session.'});},
 duplicate:()=>{const s=get(),b=s.project?.objects.find(b=>b.id===s.selected);if(!b)return;const previous=s.clipboard;set({clipboard:structuredClone(b)});get().paste();set({clipboard:previous});},
 paste:()=>{const s=get();if(!s.project||!s.clipboard||s.scope!==organizationId())return;if(s.clipboard.furniture&&s.project.objects.filter(b=>b.furniture).length>=100){set({notice:'A project supports at most 100 furniture instances'});return;}if(s.project.objects.length>=500){set({notice:'At most 500 inventory objects are supported'});return;}const b={...structuredClone(s.clipboard),id:crypto.randomUUID(),name:s.clipboard.name.slice(0,113)+' (copy)',instanceReference:'',locked:false,unplaced:true,position:{x:0,y:0,z:0}};get().patch({objects:[...s.project.objects,b]});set({selected:b.id,notice:'Independent copy added unplaced. Tracking reference cleared; place manually or optimize.'});}
}));
