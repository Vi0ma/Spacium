import type { ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import type { Size, Space } from './types';
export function PageTitle({eyebrow,title,description,action}:{eyebrow:string;title:string;description:string;action?:ReactNode}) {return <header className="page-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</header>}
export function ErrorState({error,retry,title='Unable to complete request'}:{title?:string;error:Error;retry?:()=>void}) {return <div className="notice error" role="alert"><strong>{title}</strong><p>{error.message}</p>{retry&&<button onClick={retry}><RefreshCw size={15}/> Try again</button>}</div>}
export function Loading(){return <div className="loading" role="status"><RefreshCw className="spin" size={20}/> Loading your workspace…</div>}
export function Empty({children}:{children:ReactNode}) {return <div className="empty">{children}</div>}
export function NumberField({label,value,onChange,min=1,max=1000000,unit='mm'}:{label:string;value:number;onChange:(n:number)=>void;min?:number;max?:number;unit?:string}) {
  return <label className="field">{label}<div className="number-input"><input required type="number" step="1" min={min} max={max} value={value} onChange={e=>onChange(e.target.valueAsNumber||0)}/><span>{unit}</span></div></label>;
}
export function SizeFields({size,onChange,maximum=1000000}:{size:Size;onChange:(s:Size)=>void;maximum?:number}) {return <div className="dimensions">{(['width','height','depth'] as const).map(axis=><NumberField key={axis} max={maximum} label={axis[0].toUpperCase()+axis.slice(1)} value={size[axis]} onChange={n=>onChange({...size,[axis]:n})}/>)}</div>}
export function SpaceFields({space,onChange}:{space:Space;onChange:(s:Space)=>void}) {return <><SizeFields size={space.size} onChange={size=>onChange({...space,size})}/><NumberField label="Maximum loaded weight" value={space.maxWeightGrams} max={1e12} unit="g" onChange={maxWeightGrams=>onChange({...space,maxWeightGrams})}/></>}
export const formatDate=(date:string)=>new Date(date).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
