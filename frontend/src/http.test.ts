import {afterEach, expect, it, vi} from 'vitest';
import {useSession} from './session';
import {request, resetCsrf} from './http';

afterEach(()=>{
  resetCsrf();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function waitForAbort(signal:AbortSignal):Promise<never>{
  return new Promise((_,reject)=>{
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  });
}

it.each([['/projects/truck','PUT'],['/optimizations/previews','POST']])(
  'rejects %s when CSRF stalls and allows a fresh attempt',
  async (path,method)=>{
    vi.useFakeTimers();
    const fetch=vi.fn()
      .mockImplementationOnce((_,{signal})=>waitForAbort(signal))
      .mockResolvedValueOnce(Response.json({token:'fresh'}))
      .mockResolvedValueOnce(Response.json({ok:true}));
    vi.stubGlobal('fetch',fetch);
    const failure=expect(request(path,method,{})).rejects.toThrow('Secure session initialization timed out');
    await vi.advanceTimersByTimeAsync(15_000);
    await failure;
    expect(fetch).toHaveBeenCalledTimes(1);
    await expect(request(path,method,{})).resolves.toEqual({ok:true});
    expect(fetch.mock.calls[2][1].headers['X-CSRF-TOKEN']).toBe('fresh');
  },
);

it('announces expiration only for a previously authenticated session',async()=>{
  vi.stubGlobal('fetch',vi.fn(async()=>Response.json({detail:'Authentication required'},{status:401})));
  await expect(request('/auth/me')).rejects.toThrow('Authentication required');
  expect(useSession.getState().expired).toBeFalsy();
  useSession.getState().setSession({userId:'a',displayName:'Ada',email:'a@example.test',activeOrganizationId:'org',organizations:[]});
  await expect(request('/projects')).rejects.toThrow('Authentication required');
  expect(useSession.getState()).toMatchObject({session:null,expired:true});
  useSession.getState().setSession(null);
  expect(useSession.getState().expired).toBe(false);
});

it.each(['','?before=older'])('stops a stalled chat read %s and allows a fresh request',async suffix=>{
  vi.useFakeTimers();
  const fetch=vi.fn()
    .mockImplementationOnce((_,{signal})=>waitForAbort(signal))
    .mockResolvedValueOnce(Response.json({messages:[],hasOlder:false}));
  vi.stubGlobal('fetch',fetch);
  const path='/organizations/current/chat/messages'+suffix;
  const failure=expect(request(path)).rejects.toThrow('Chat is taking too long');
  await vi.advanceTimersByTimeAsync(15_000);
  await failure;
  await expect(request(path)).resolves.toEqual({messages:[],hasOlder:false});
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('times out an incomplete write response without retrying the mutation',async()=>{
  vi.useFakeTimers();
  const fetch=vi.fn()
    .mockResolvedValueOnce(Response.json({token:'token'}))
    .mockImplementationOnce(async (_, {signal})=>({ok:true,text:()=>waitForAbort(signal)}));
  vi.stubGlobal('fetch',fetch);
  const failure=expect(request('/projects/truck','PUT',{})).rejects.toThrow('Check whether the operation completed');
  await vi.advanceTimersByTimeAsync(60_000);
  await failure;
  expect(fetch).toHaveBeenCalledTimes(2);
});
