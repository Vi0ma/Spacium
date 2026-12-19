import { ThemeToggle } from './ui/theme';
import {useState,useEffect,type ReactNode} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useNavigate} from 'react-router-dom';
import {flushSync} from 'react-dom';
import {LogOut,Building2,Box} from 'lucide-react';
import {request,resetCsrf,csrf} from './http';
import {useSession,type Session} from './session';
import {useEditor} from './store';
import {useShapeDraft} from './shapes/draftState';
import {Loading,ErrorState} from './components';
export const auth={me:()=>request<Session>('/auth/me'),select:(id:string)=>request<void>('/organizations/'+id+'/select','POST')};
export type SessionGateMode='loading'|'authentication'|'application';
export function sessionGateMode(isPending:boolean,initialCheckResolved:boolean,session:Session|null):SessionGateMode{
  if(isPending&&!initialCheckResolved)return 'loading';
  return session?'application':'authentication';
}
export function SessionGate({children}:{children:ReactNode}){
  const session=useSession(s=>s.session),switching=useSession(s=>s.switching);
  const [initialCheckResolved,setInitialCheckResolved]=useState(false);
  const query=useQuery({queryKey:['session'],queryFn:auth.me,retry:false,refetchInterval:60000});
  useEffect(()=>{
    if(!query.isPending)setInitialCheckResolved(true);
    if(query.data)useSession.getState().setSession(query.data);
  },[query.data,query.isPending]);
  const mode=sessionGateMode(query.isPending,initialCheckResolved,session);
  if(mode==='loading')return <Loading/>;
  if(mode==='authentication'||!session)return <AuthPage/>;
  return <><div key={session.userId+':'+session.activeOrganizationId} style={switching?{visibility:'hidden',pointerEvents:'none'}:undefined}>{children}</div>{switching&&<div className="session-overlay"><Loading/></div>}</>;
}
function AuthPage(){
  const expired=useSession(s=>s.expired);
  const client=useQueryClient(),[register,setRegister]=useState(false),[email,setEmail]=useState(''),[displayName,setName]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState<Error|null>(null),[pending,setPending]=useState(false);
  async function submit(){setPending(true);setError(null);try{
    const session=await request<Session>(register?'/auth/register':'/auth/login','POST',register?{email,displayName,password}:{email,password});resetCsrf();await csrf();setPassword('');client.clear();useSession.getState().setSession(session);client.setQueryData(['session'],session);
  }catch(e){setError(e as Error);}finally{setPending(false);}}
  return <div className="auth-shell spatial-blueprint spatial-rollout"><ThemeToggle/><aside className="auth-context" aria-label="About SPACIUM"><div className="auth-context-brand"><Box aria-hidden="true"/> SPACIUM</div><p>3D spatial planning</p><small>Configure spaces, arrange objects, and review placement constraints in one workspace.</small></aside><form className="panel auth-card" onSubmit={e=>{e.preventDefault();void submit();}}><div className="auth-brand"><Box/> SPACIUM</div><h1>{register?'Create your account':'Sign in'}</h1><p>{register?'Start with your own private organization.':'Sign in to your secure planning workspace.'}</p>
    {expired&&<p className="notice" role="alert">Session expired. Sign in again.</p>}{register&&<label className="field">Display name<input required maxLength={80} autoComplete="name" value={displayName} onChange={e=>setName(e.target.value)}/></label>}
    <label className="field">Email<input required type="email" maxLength={254} autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label className="field">Password<input required type="password" minLength={register?12:1} maxLength={72} autoComplete={register?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)}/></label>
    {register&&<p className="muted">Use at least 12 characters and at most 72 UTF-8 bytes.</p>}{error&&<ErrorState error={error}/>}
    <button className="primary" disabled={pending}>{pending?'Please wait…':register?'Create account':'Sign in'}</button><button type="button" disabled={pending} onClick={()=>{setRegister(!register);setError(null);}}>{register?'Already registered? Sign in':'Create an account'}</button>
  </form></div>;
}
export function OrganizationSwitcher(){
  const session=useSession(s=>s.session)!,switching=useSession(s=>s.switching),client=useQueryClient(),navigate=useNavigate(),[error,setError]=useState<Error|null>(null);
  async function switchTo(id:string){
    if((useEditor.getState().project||useShapeDraft.getState().dirty)&&!window.confirm('Switch organization? Any open draft or preview will close.'))return;
    setError(null);useSession.setState({switching:true});
    try{
      await client.cancelQueries();await auth.select(id);const next=await auth.me();client.clear();
      flushSync(()=>{useEditor.getState().clear();useSession.getState().setSession(next);client.setQueryData(['session'],next);});
      await navigate('/',{replace:true,flushSync:true});
      useSession.setState({switching:false});
    }
    catch(e){useSession.setState({switching:false});setError(e as Error);}
  }
  async function logout(){
    if((useEditor.getState().dirty||useShapeDraft.getState().dirty)&&!window.confirm('Sign out and discard unsaved edits?'))return;
    try{await request('/auth/logout','POST');resetCsrf();await client.cancelQueries();client.clear();flushSync(()=>{useEditor.getState().clear();useSession.getState().setSession(null);});navigate('/',{replace:true});}
    catch(e){setError(e as Error);}
  }
  return <div className="organization-switcher"><label><Building2 size={14}/> Organization<select aria-label="Active organization" disabled={switching} value={session.activeOrganizationId||''} onChange={e=>void switchTo(e.target.value)}>{!session.activeOrganizationId&&<option value="">Select organization</option>}{session.organizations.map(o=><option key={o.id} value={o.id}>{o.name} · {o.role}</option>)}</select></label><small>{session.email}</small><button onClick={()=>void logout()} aria-label="Sign out"><LogOut size={13}/> Sign out</button>{error&&<p role="alert">{error.message}</p>}</div>;
}
