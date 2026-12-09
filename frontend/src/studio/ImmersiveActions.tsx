import { ThemeToggle } from '../ui/theme';
import {useEffect} from 'react';
import {Minimize,Maximize,EyeOff} from 'lucide-react';
export function FullscreenButton({active,disabled,enter,exit}:{active:boolean;disabled:boolean;enter:()=>void;exit:()=>void}){
 return <button className="fullscreen-toggle" aria-label={active?'Exit Fullscreen':'Fullscreen'} title="Fullscreen (Alt+Shift+F)" disabled={disabled} onClick={active?exit:enter}>{active?<Minimize size={17}/>:<Maximize size={17}/>} {active?'Exit Fullscreen':'Fullscreen'}</button>;
}
export function ImmersiveActions({active,fallback,clean,setClean,save,saveDisabled}:{active:boolean;fallback:boolean;clean:boolean;setClean:(clean:boolean)=>void;save:()=>void;saveDisabled:boolean}){
 useEffect(()=>{if(!active)return;const key=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(!saveDisabled)save();}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[active,saveDisabled,save]);
 if(!active)return null;
 return <div className="fullscreen-actions" role="group" aria-label="Fullscreen workspace actions">
  <button aria-label="Clean View" aria-pressed={clean} onClick={()=>setClean(!clean)}><EyeOff size={16}/>Clean View</button>
  <ThemeToggle compact/>
  {fallback&&<small role="status">In-page fullscreen · Browser fullscreen unavailable</small>}
 </div>;
}
