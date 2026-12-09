import {useEffect} from 'react';
import {useEditor} from '../store';
import {useCatalogDrag} from './catalogDrag';
import {useTools} from './editorTools';
import {useMeasurement} from './measurement';
import {cancelInteraction} from './interaction';
export function EditorShortcuts({disabled}:{disabled:boolean}){
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.target instanceof Element&&e.target.closest('dialog[open]'))return;
   if(e.key==='Escape'){cancelInteraction();useEditor.getState().endDrag(true);useCatalogDrag.getState().clear();if(useTools.getState().mode==='measure'){useMeasurement.getState().clear();useTools.getState().set({mode:'select'});}return;}
   if(disabled)return;
   const typing=e.target instanceof Element&&!!e.target.closest('input,textarea,select,[contenteditable="true"]');
   const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),editor=useEditor.getState();
   if(editor.drag&&((mod&&['z','y','c','v','d'].includes(k))||k==='delete'||k==='backspace')){e.preventDefault();cancelInteraction();useEditor.getState().endDrag(true);return;}
   if(mod&&k==='z'){e.preventDefault();if(useCatalogDrag.getState().object){useCatalogDrag.getState().clear();return;}if(e.shiftKey)editor.redo();else editor.undo();}
   else if(mod&&k==='y'){e.preventDefault();editor.redo();}
   else if(typing)return;
   else if(mod&&k==='c'&&editor.selected){e.preventDefault();editor.copy();}
   else if(mod&&k==='v'&&editor.clipboard){e.preventDefault();editor.paste();}
   else if(mod&&k==='d'&&editor.selected){e.preventDefault();editor.duplicate();}
   else if((k==='delete'||k==='backspace')&&editor.selected){e.preventDefault();editor.remove();}
  };
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[disabled]);return null;
}
