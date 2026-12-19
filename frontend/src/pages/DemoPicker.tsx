import {notify} from '../ui/Feedback';
import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useMutation,useQueryClient} from '@tanstack/react-query';
import {api} from '../api';
import {scopedKey} from '../session';
import {SpaceDrawing} from '../ui/SpaceDrawing';
import {Modal} from '../ui/Modal';
import {ErrorState} from '../components';
import {presetSpace} from './scenarioPresets';
import type {Box,ProjectWrite} from '../types';

function box(name:string,width:number,height:number,depth:number,x:number,z:number):Box {
  return {id:crypto.randomUUID(),name,sku:name.toUpperCase().replaceAll(' ','-'),
    size:{width,height,depth},weightGrams:15000,allowedOrientations:['XYZ','ZYX'],
    stackable:true,fragile:false,orientation:'XYZ',position:{x,y:0,z}};
}

const demos = {
  truck:['Truck Loading Demo','Eight cartons in two sizes inside a 6 m truck.'],
  room:['Room & Furniture Demo','Plan a bedroom using simple bed, desk and wardrobe blocks.'],
  warehouse:['Warehouse Layout Demo','Six pallet loads with a reserved central aisle.'],
};

export function demo(kind:keyof typeof demos):ProjectWrite {
  const base={name:demos[kind][0],version:0};
  if(kind==='truck')return {...base,scenario:'TRUCK',
    space:{size:{width:2400,height:2500,depth:6000},maxWeightGrams:8000000},
    objects:Array.from({length:8},(_,i)=>box('Carton '+(i+1),i%2?600:800,i%2?400:650,600,200+i%2*1100,200+Math.floor(i/2)*900))};
  const space=presetSpace(kind);
  if(kind==='warehouse')space.definition!.zones.push({
    id:crypto.randomUUID(),name:'Central aisle',description:'Keep clear',type:'NO_PLACEMENT',
    color:'#3366cc',closed:true,footprint:[{x:10500,z:0},{x:13500,z:0},{x:13500,z:16000},{x:10500,z:16000}]
  });
  return {...base,scenario:'CUSTOM',space,objects:kind==='room'?
    [box('Bed',1600,550,2100,250,250),box('Desk',1400,750,700,3400,3100),box('Wardrobe',1800,2200,600,3000,250)].map(o=>({...o,stackable:false})):
    Array.from({length:6},(_,i)=>box('Pallet load '+(i+1),1200,1600,1000,8000+i%2*6500,2000+Math.floor(i/2)*4500))};
}

function DemoDrawing({kind}:{kind:keyof typeof demos}){
  const [preview]=useState(()=>demo(kind));
  return <div aria-hidden="true" className="blueprint-field"><SpaceDrawing {...preview}/></div>;
}

export function DemoPicker(){
  const [open,setOpen]=useState(false);
  const navigate=useNavigate(),client=useQueryClient();
  const create=useMutation({
    mutationFn:(kind:keyof typeof demos)=>api.create(demo(kind)),retry:false,networkMode:'always',
    onSuccess:p=>{
      void client.invalidateQueries({queryKey:scopedKey('projects')});
      notify('Project created');navigate('/studio/'+p.id);
    }
  });
  const close=()=>{if(!create.isPending)setOpen(false)};
  return <>
    <button onClick={()=>setOpen(true)}>Try a Demo Project</button>
    {open&&<Modal className="demo-chooser" label="Try a Demo Project" onClose={close}>
      <h2>Try a Demo Project</h2>
      <p>Choose a demo to save a new project in this organization and open it in Studio.</p>
      {(Object.keys(demos) as (keyof typeof demos)[]).map(kind=>
        <div key={kind} className="demo-option">
          <DemoDrawing kind={kind}/>
          <div><button disabled={create.isPending} onClick={()=>create.mutate(kind)}>{demos[kind][0]}</button>
          <p>{demos[kind][1]}</p></div>
        </div>)}
      {create.isPending&&<p role="status">Creating project...</p>}
      {create.isError&&<ErrorState title="Project creation failed" error={create.error}/>}
      <button disabled={create.isPending} onClick={close}>Cancel</button>
    </Modal>}
  </>;
}
