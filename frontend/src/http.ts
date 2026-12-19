import {organizationId,useSession} from './session';
let token:string|null=null;
let csrfGeneration=0;
export function resetCsrf(){token=null;csrfGeneration++;}

const csrfTimeoutMs=15_000;
const writeTimeoutMs=60_000;

async function withDeadline<T>(timeoutMs:number,message:string,run:(signal:AbortSignal)=>Promise<T>):Promise<T>{
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    return await run(controller.signal);
  }catch(error){
    if(controller.signal.aborted)throw new Error(message);
    throw error;
  }finally{
    clearTimeout(timer);
  }
}

export async function csrf(){
  if(token)return token;
  const generation=csrfGeneration;
  const next=await withDeadline(csrfTimeoutMs,'Secure session initialization timed out. Try again.',async signal=>{
    const response=await fetch('/api/auth/csrf',{credentials:'same-origin',signal});
    if(!response.ok)throw new Error('Cannot initialize secure session. Try again.');
    const body=await response.json();
    if(typeof body?.token!=='string'||!body.token)throw new Error('The server did not return a secure session token. Try again.');
    return body.token as string;
  });
  if(generation!==csrfGeneration)throw new Error('The session changed. Try again.');
  token=next;
  return next;
}
export class HttpError extends Error {constructor(public status:number,message:string){super(message);}}
export async function request<T>(path:string,method='GET',data?:unknown):Promise<T>{
  const global=path.startsWith('/auth/')||path==='/organizations'||/^\/organizations\/[0-9a-f-]+\/select$/.test(path);
  const tenant=organizationId();const headers:Record<string,string>={'Content-Type':'application/json'};
  if(!global&&tenant)headers['X-Organization-ID']=tenant;
  const writes=!['GET','HEAD','OPTIONS'].includes(method);
  function checkScope(){
    if(!global&&organizationId()!==tenant)throw new Error('Organization changed; the previous request result was discarded');
  }
  if(writes)headers['X-CSRF-TOKEN']=await csrf();
  checkScope();
  async function send(signal?:AbortSignal){
    const response=await fetch('/api'+path,{method,credentials:'same-origin',headers,body:data===undefined?undefined:JSON.stringify(data),signal});
    checkScope();
    if(!response.ok){
      if(response.status===401){resetCsrf();if(useSession.getState().session)useSession.setState({session:null,expired:true});}
      const body=await response.json().catch(error=>{
        if(signal?.aborted)throw error;
        return null;
      });
      throw new HttpError(response.status,body?.detail||`Request failed (${response.status})`);
    }
    const text=await response.text();
    checkScope();
    return text?JSON.parse(text) as T:undefined as T;
  }
  if(method==='GET'&&path.split('?')[0]==='/organizations/current/chat/messages'){
    return withDeadline(15_000,'Chat is taking too long to respond. Check your connection and try again.',send);
  }
  return writes?withDeadline(writeTimeoutMs,'The server did not respond in time. Check whether the operation completed before retrying.',send):send();
}
