import {organizationId,useSession} from './session';
let token:string|null=null;
export function resetCsrf(){token=null;}
export async function csrf(){
  if(!token){const response=await fetch('/api/auth/csrf',{credentials:'same-origin'});if(!response.ok)throw new Error('Cannot initialize secure session');token=(await response.json()).token;}
  return token!;
}
export class HttpError extends Error {constructor(public status:number,message:string){super(message);}}
export async function request<T>(path:string,method='GET',data?:unknown):Promise<T>{
  const global=path.startsWith('/auth/')||path==='/organizations'||/^\/organizations\/[0-9a-f-]+\/select$/.test(path);
  const tenant=organizationId();const headers:Record<string,string>={'Content-Type':'application/json'};
  if(!global&&tenant)headers['X-Organization-ID']=tenant;
  if(!['GET','HEAD','OPTIONS'].includes(method))headers['X-CSRF-TOKEN']=await csrf();
  const response=await fetch('/api'+path,{method,credentials:'same-origin',headers,body:data===undefined?undefined:JSON.stringify(data)});
  if(!global&&organizationId()!==tenant)throw new Error('Organization changed; the previous request result was discarded');
  if(!response.ok){if(response.status===401)useSession.getState().setSession(null);const body=await response.json().catch(()=>null);throw new HttpError(response.status,body?.detail||`Request failed (${response.status})`);}
  const text=await response.text();
  return text?JSON.parse(text) as T:undefined as T;
}
