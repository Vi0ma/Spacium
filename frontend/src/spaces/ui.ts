import {create} from 'zustand';
export const useSpaceUI=create<{selected:string;serial:number;zones:boolean;select:(id:string)=>void;toggle:()=>void;reset:()=>void}>(set=>({selected:'floor',serial:0,zones:true,select:selected=>set(s=>({selected,serial:s.serial+1})),toggle:()=>set(s=>({zones:!s.zones})),reset:()=>set({selected:'floor',serial:0,zones:true})}));
