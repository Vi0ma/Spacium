import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import crypto from 'node:crypto';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {request}=require('@playwright/test');
const file=new URL('../.local/e2e-account.json',import.meta.url);
let account;try{account=JSON.parse(await readFile(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const env=await readFile(new URL('../.env',import.meta.url),'utf8');
const email=process.env.E2E_EMAIL||env.match(/^E2E_EMAIL=(.+)$/m)?.[1]?.trim()||'acceptance-owner@spacium.test';
if(account&&account.email!==email)throw new Error('Existing local acceptance credentials do not match E2E_EMAIL');
const exists=!!account;account??={email,password:crypto.randomBytes(24).toString('base64url')};
const api=await request.newContext({baseURL:process.env.BASE_URL||'http://127.0.0.1:5173'});
try{
  let csrf=(await(await api.get('/api/auth/csrf')).json()).token;
  const response=await api.post(exists?'/api/auth/login':'/api/auth/register',{headers:{'X-CSRF-TOKEN':csrf},data:exists?account:{...account,displayName:'Acceptance owner'}});
  if(response.status()!==(exists?200:201))throw new Error('Cannot provision acceptance account; choose an unused E2E_EMAIL for a new fixture or retain the existing local credential file');
  await writeFile(file,JSON.stringify(account,null,2)+'\n',{mode:0o600});
  console.log('Verified acceptance account through normal authentication. Run the explicit operator Demo-access fixture next.');
}finally{await api.dispose();}
