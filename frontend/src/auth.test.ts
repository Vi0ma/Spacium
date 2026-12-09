import {afterEach,expect,it,vi} from 'vitest';
import {auth,sessionGateMode} from './auth';
import {useSession,type Session} from './session';

const session:Session={userId:'user',email:'user@example.test',displayName:'User',activeOrganizationId:'org',organizations:[{id:'org',name:'Workspace',role:'OWNER'}]};

afterEach(()=>{vi.unstubAllGlobals();useSession.setState({session:null,switching:false});});

it('shows the loading gate only during the first session check',()=>{
  expect(sessionGateMode(true,false,null)).toBe('loading');
  expect(sessionGateMode(false,false,null)).toBe('authentication');
});

it('keeps the authentication page mounted during a background session refetch',()=>{
  expect(sessionGateMode(true,true,null)).toBe('authentication');
});

it('keeps an authenticated application mounted while its session is revalidated',()=>{
  useSession.getState().setSession(session);
  expect(sessionGateMode(true,true,useSession.getState().session)).toBe('application');
});

it('still clears an authenticated session when the server explicitly returns 401',async()=>{
  useSession.getState().setSession(session);
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:false,status:401,json:async()=>({detail:'Unauthenticated'})}));
  await expect(auth.me()).rejects.toMatchObject({status:401});
  expect(useSession.getState().session).toBeNull();
});
