import {afterEach,it,expect,vi} from 'vitest';
import {request,resetCsrf} from './http';
import {scopedKey,useSession,type Session} from './session';
const session=(org:string):Session=>({userId:'user',email:'user@example.test',displayName:'User',activeOrganizationId:org,organizations:[{id:org,name:org,role:'OWNER'}]});
afterEach(()=>{vi.unstubAllGlobals();resetCsrf();useSession.setState({session:null,switching:false});});
it('scopes the same resource key independently for each organization',()=>{
  useSession.setState({session:session('a')});const a=scopedKey('project','same-resource');
  useSession.setState({session:session('b')});expect(scopedKey('project','same-resource')).not.toEqual(a);
});
it('discards an in-flight tenant response when the organization changes',async()=>{
  useSession.setState({session:session('a')});let resolve!:(v:unknown)=>void;
  const pending=new Promise(r=>{resolve=r;});vi.stubGlobal('fetch',vi.fn().mockReturnValue(pending));
  const result=request('/projects');useSession.setState({session:session('b')});resolve({ok:true,status:200,text:async()=>JSON.stringify([{name:'Old tenant secret'}])});
  await expect(result).rejects.toThrow('Organization changed');
});
it('handles successful empty mutation responses without skipping cache-refresh callbacks',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockImplementation(async(url:string)=>url.endsWith('/csrf')?{ok:true,json:async()=>({token:'csrf'})}:{ok:true,status:201,text:async()=>''}));
  await expect(request('/organizations/current/members','POST',{email:'member@example.test',role:'VIEWER'})).resolves.toBeUndefined();
});
