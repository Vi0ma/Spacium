import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {request}=require('@playwright/test');
/** Real login and CSRF handshake. Test credentials are local tooling, never app frontend storage. */
export async function authenticatedOptions(){
  const account=JSON.parse(await readFile(new URL('../.local/e2e-account.json',import.meta.url),'utf8'));
  const api=await request.newContext({baseURL:process.env.BASE_URL||'http://127.0.0.1:5173'});
  let response=await api.get('/api/auth/csrf');let token=(await response.json()).token;
  response=await api.post('/api/auth/login',{data:{email:account.email,password:account.password},headers:{'X-CSRF-TOKEN':token}});
  if(response.status()!==200)throw new Error('Acceptance account login failed: '+response.status());
  token=(await(await api.get('/api/auth/csrf')).json()).token;
  response=await api.post('/api/organizations/40000000-0000-4000-8000-000000000001/select',{headers:{'X-CSRF-TOKEN':token}});
  if(response.status()!==204)throw new Error('Assign the acceptance account explicit Demo membership using the operator script');
  const storageState=await api.storageState();await api.dispose();
  return {storageState,extraHTTPHeaders:{'X-CSRF-TOKEN':token}};
}
