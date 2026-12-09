import {useEffect,useRef,useState,useCallback} from 'react';
import {FullscreenSession,type FullscreenMode} from './fullscreenSession';
import {useEditor} from '../store';
import {cancelInteraction} from './interaction';
import {useCatalogDrag} from './catalogDrag';

/** Browser fullscreen belongs to the complete Studio, never to a replacement editor. */
export function useStudioImmersion(){
 const [root,setRoot]=useState<HTMLDivElement|null>(null),[mode,setMode]=useState<FullscreenMode>('off'),[clean,setClean]=useState(false);
 const session=useRef<FullscreenSession|null>(null),previousFocus=useRef<HTMLElement|null>(null),scroll=useRef({x:0,y:0}),active=mode!=='off';
 useEffect(()=>{if(!root)return;const current=new FullscreenSession(root,document,setMode);session.current=current;return()=>{current.dispose();session.current=null;setMode('off');};},[root]);
 const enter=useCallback(()=>{if(useEditor.getState().drag||useCatalogDrag.getState().object)return;previousFocus.current=document.activeElement as HTMLElement;scroll.current={x:window.scrollX,y:window.scrollY};void session.current?.enter();},[]);
 const exit=useCallback(()=>{cancelInteraction();useEditor.getState().endDrag(true);void session.current?.exit();},[]);
 useEffect(()=>{
  if(!active){previousFocus.current?.focus({preventScroll:true});if(previousFocus.current)window.scrollTo(scroll.current.x,scroll.current.y);return;}
  const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
  const outside:Array<{element:HTMLElement;inert:boolean}>=[];let branch:HTMLElement|null=root;
  while(branch?.parentElement){for(const sibling of branch.parentElement.children)if(sibling!==branch&&sibling instanceof HTMLElement){outside.push({element:sibling,inert:sibling.inert});sibling.inert=true;}branch=branch.parentElement;}
  root?.focus({preventScroll:true});return()=>{document.body.style.overflow=overflow;outside.forEach(({element,inert})=>{element.inert=inert;});};
 },[active,root]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{
  if(e.altKey&&e.shiftKey&&e.code==='KeyF'){e.preventDefault();if(active)exit();else enter();}
  else if(active&&e.key==='Escape'&&!root?.querySelector('dialog[open]'))exit();
 };window.addEventListener('keydown',key,true);return()=>window.removeEventListener('keydown',key,true);},[active,exit,enter,root]);
 return {root,ref:setRoot,mode,active,clean,setClean,enter,exit};
}
