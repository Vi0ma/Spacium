import {create} from 'zustand';
/** Only a dirty bit crosses module boundaries, never private geometry or metadata. */
export const useShapeDraft=create<{dirty:boolean}>(()=>({dirty:false}));
