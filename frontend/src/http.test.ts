import {afterEach, expect, it, vi} from 'vitest';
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
