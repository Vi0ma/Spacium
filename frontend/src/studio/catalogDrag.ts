import {useTools} from './editorTools';
import {create} from 'zustand';
import type {Box,Item} from '../types';
import {shapeBounds,type ShapeTemplate} from '../shapes/geometry';
export function instanceFromTemplate(template:ShapeTemplate):Box{
  return {...structuredClone(template),id:crypto.randomUUID(),size:shapeBounds(template.geometry),instanceReference:'',orientation:template.allowedOrientations.includes('XYZ')?'XYZ':template.allowedOrientations[0],position:{x:0,y:0,z:0},locked:false,unplaced:false};
}
export function itemTemplate(item:Item):ShapeTemplate{return {name:item.name,sku:item.sku,description:'',geometry:{type:'BOX',...item.size},appearance:{color:'#dba968',finish:'MATTE'},weightGrams:item.weightGrams,allowedOrientations:item.allowedOrientations,stackable:item.stackable,fragile:item.fragile};}
interface CatalogDrag {object:Box|null;ghost:Box|null;errors:string[];start:(template:ShapeTemplate)=>void;startObject:(object:Box)=>void;preview:(ghost:Box|null,errors?:string[])=>void;clear:()=>void}
export const useCatalogDrag=create<CatalogDrag>(set=>({object:null,ghost:null,errors:[],startObject:object=>set({object:structuredClone(object),ghost:null,errors:[]}),start:template=>set({object:instanceFromTemplate(template),ghost:null,errors:[]}),preview:(ghost,errors=[])=>set({ghost,errors}),clear:()=>{set({object:null,ghost:null,errors:[]});useTools.getState().set({guides:[]});}}));
