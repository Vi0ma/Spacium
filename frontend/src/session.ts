import {create} from 'zustand';
export type Role='OWNER'|'ADMIN'|'EDITOR'|'VIEWER';
export interface Organization {id:string;name:string;role:Role}
export interface Session {userId:string;email:string;displayName:string;organizations:Organization[];activeOrganizationId:string|null}
export const useSession=create<{session:Session|null;switching:boolean;setSession:(s:Session|null)=>void}>((set)=>({session:null,switching:false,setSession:session=>set({session})}));
export const organizationId=()=>useSession.getState().session?.activeOrganizationId||null;
export const scopedKey=(...parts:unknown[])=>['organization',organizationId(),...parts];
export const useCanEdit=()=>useSession(s=>{const role=s.session?.organizations.find(o=>o.id===s.session?.activeOrganizationId)?.role;return !!role&&role!=='VIEWER';});
