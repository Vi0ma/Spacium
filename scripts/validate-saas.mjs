import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const require=createRequire(new URL('../.local/browser/package.json',import.meta.url));
const {chromium,expect:pwExpect}=require('@playwright/test'),expect=pwExpect.configure({timeout:20000});
const base=process.env.BASE_URL||'http://127.0.0.1:5173',output=new URL('../.local/saas-validation/',import.meta.url);await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',args:['--enable-unsafe-swiftshader']});
const results=[],errors=[],stamp=Date.now();
const a=await browser.newPage({viewport:{width:1600,height:1000}}),b=await browser.newPage({viewport:{width:1600,height:1000}});
for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));
const password=crypto.randomBytes(24).toString('base64url');let orgA,orgB,orgC,userB,idA,idB;
const accountA={email:`saas-a-${stamp}@example.test`,displayName:'SaaS A',password},accountB={email:`saas-b-${stamp}@example.test`,displayName:'SaaS B',password};
async function check(name,fn){try{await fn();results.push({name,status:'PASS'});console.log('PASS',name);}catch(e){results.push({name,status:'FAIL',error:e.message});await a.screenshot({path:fileURLToPath(new URL('failure-a.png',output)),fullPage:true});await b.screenshot({path:fileURLToPath(new URL('failure-b.png',output)),fullPage:true});throw e;}}
async function api(page,path,method='GET',data,headers={}){const token=(await(await page.request.get(base+'/api/auth/csrf')).json()).token;return page.request.fetch(base+'/api'+path,{method,data,headers:{...headers,'X-CSRF-TOKEN':token}});}
const body=name=>({name,scenario:'TRUCK',space:{size:{width:1200,height:1800,depth:800},maxWeightGrams:1000000},objects:[],version:0});
async function register(page,account){await page.goto(base);await page.getByRole('button',{name:'Create an account',exact:true}).click();await page.getByLabel('Display name',{exact:true}).fill(account.displayName);await page.getByLabel('Email',{exact:true}).fill(account.email);await page.getByLabel('Password',{exact:true}).fill(account.password);await page.getByRole('button',{name:'Create account',exact:true}).click();await expect(page.getByRole('heading',{name:'Your workspace, in perspective.'})).toBeVisible();return (await api(page,'/auth/me')).json();}
async function memberRole(role){await a.getByRole('link',{name:'Organization',exact:true}).click();const response=a.waitForResponse(r=>r.url().includes('/members/')&&r.request().method()==='PATCH');await a.getByLabel('Role for '+accountB.email,{exact:true}).selectOption(role);assert.equal((await response).status(),204);await expect(a.getByLabel('Role for '+accountB.email,{exact:true})).toHaveValue(role);}
try{
  if(process.argv.includes('--reopen')){
    const prior=JSON.parse(await readFile(new URL('results.json',output),'utf8'));
    for(const [label,session,tenant,ownId,foreign] of [['A','session-a.json',prior.orgA,prior.idA,prior.idB],['B','session-b.json',prior.orgB,prior.idB,prior.idA]]){
      await check(`Persistent session ${label}: backend restart keeps correct organization and isolation`,async()=>{
        const context=await browser.newContext({storageState:fileURLToPath(new URL(session,output))});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/projects');
        await expect(page.getByRole('heading',{name:'Projects',exact:true})).toBeVisible();const me=await(await api(page,'/auth/me')).json();assert.equal(me.activeOrganizationId,tenant);
        assert.equal((await api(page,'/projects/'+ownId)).status(),200);assert.equal((await api(page,'/projects/'+foreign)).status(),404);await context.close();
      });
    }
  }else{
    await check('Two users register through the UI into separate private organizations',async()=>{
      const meA=await register(a,accountA),meB=await register(b,accountB);orgA=meA.activeOrganizationId;orgB=meB.activeOrganizationId;userB=meB.userId;assert.notEqual(orgA,orgB);assert.equal(meA.organizations.length,1);assert.equal(meB.organizations.length,1);
      for(const page of [a,b]){const cookie=(await page.context().cookies()).find(c=>c.name==='SPACIUM_SESSION');assert.equal(cookie.httpOnly,true);assert.equal(cookie.sameSite,'Lax');}
    });
    await check('Owner A creates a real private project and library item',async()=>{
      await a.getByRole('link',{name:'New project',exact:true}).click();await a.getByLabel('Project name',{exact:true}).fill('SaaS A private '+stamp);await a.getByRole('button',{name:'Create & open studio'}).click();await expect(a).toHaveURL(/\/studio\/[0-9a-f-]+$/);idA=a.url().split('/').at(-1);
      const item={name:'SaaS A private carton',sku:'TENANT-A-ONLY',size:{width:200,height:300,depth:400},weightGrams:1000,quantity:1,category:'Private',allowedOrientations:['XYZ','YXZ'],stackable:true,fragile:false};
      assert.equal((await api(a,'/library','POST',item)).status(),201);await a.reload();await a.getByRole('button',{name:'Library',exact:true}).click();await expect(a.getByText('SaaS A private carton',{exact:true})).toBeVisible();
    });
    await check('B cannot access guessed foreign UUID, duplicate, delete or private library',async()=>{
      assert.equal((await api(b,'/projects/'+idA)).status(),404);assert.equal((await api(b,'/projects/'+idA+'/duplicate','POST')).status(),404);assert.equal((await api(b,'/projects/'+idA,'DELETE')).status(),404);
      assert.deepEqual(await(await api(b,'/library')).json(),[]);await b.goto(base+'/projects');await expect(b.getByText('SaaS A private '+stamp,{exact:true})).toHaveCount(0);
      const response=await api(b,'/projects','POST',body('SaaS B private '+stamp));assert.equal(response.status(),201);idB=(await response.json()).id;
    });
    await check('Forged organization identifiers and missing CSRF cannot bypass security',async()=>{
      assert.equal((await api(b,'/projects/'+idA,'GET',undefined,{'X-Organization-ID':orgA})).status(),403);
      assert.equal((await api(b,'/organizations/'+orgA+'/select','POST')).status(),403);
      assert.equal((await b.request.post(base+'/api/projects',{data:body('No CSRF')})).status(),403);
      assert.equal((await api(b,'/projects','POST',{...body('Forged'),tenantId:orgA})).status(),400);
    });
    await check('Owner adds registered B as VIEWER using organization management UI',async()=>{
      await a.getByRole('link',{name:'Organization',exact:true}).click();await a.getByLabel('Member email',{exact:true}).fill(accountB.email);await a.getByLabel('Initial role',{exact:true}).selectOption('VIEWER');await a.getByRole('button',{name:'Add member',exact:true}).click();await expect(a.getByRole('row').filter({hasText:accountB.email})).toContainText('VIEWER');
    });
    await check('B switches organization with VIEWER permissions and scoped cache',async()=>{
      await b.reload();await expect(b.getByLabel('Active organization')).toBeVisible();await b.getByLabel('Active organization').selectOption(orgA);await expect(b.getByRole('heading',{name:'Your workspace, in perspective.'})).toBeVisible();
      await b.getByRole('link',{name:'Projects',exact:true}).click();await expect(b.getByRole('link',{name:'SaaS A private '+stamp,exact:true})).toBeVisible();await expect(b.getByRole('link',{name:'SaaS B private '+stamp,exact:true})).toHaveCount(0);
      await b.getByRole('link',{name:'SaaS A private '+stamp,exact:true}).click();await expect(b.getByRole('button',{name:'Save project',exact:true})).toBeDisabled();await expect(b.getByRole('button',{name:'Optimize Space',exact:true})).toBeDisabled();
      assert.equal((await api(b,'/projects/'+idA,'PUT',body('Viewer modification'))).status(),403);
    });
    await check('EDITOR can edit but cannot manage members',async()=>{
      await memberRole('EDITOR');await b.reload();await expect(b.getByRole('button',{name:'Optimize Space',exact:true})).toBeEnabled();
      assert.equal((await api(b,'/organizations/current/members','POST',{email:accountA.email,role:'ADMIN'})).status(),403);
    });
    await check('ADMIN can manage ordinary members but cannot promote owners',async()=>{
      await memberRole('ADMIN');await b.reload();await b.getByRole('link',{name:'Organization',exact:true}).click();await expect(b.getByRole('button',{name:'Add member',exact:true})).toBeVisible();
      assert.equal((await api(b,'/organizations/current/members/'+userB,'PATCH',{role:'OWNER',active:true})).status(),403);
      await memberRole('EDITOR');
    });
    await check('Owner creates another organization without exposing prior scoped state',async()=>{
      await a.getByLabel('New organization name',{exact:true}).fill('SaaS A second '+stamp);await a.getByRole('button',{name:'Create organization',exact:true}).click();
      await expect(a.getByRole('heading',{name:'SaaS A second '+stamp,exact:true})).toBeVisible();orgC=(await(await api(a,'/auth/me')).json()).activeOrganizationId;assert.notEqual(orgC,orgA);
      assert.equal((await api(a,'/projects/'+idA)).status(),404);assert.deepEqual(await(await api(a,'/library')).json(),[]);await a.getByRole('link',{name:'Projects',exact:true}).click();await expect(a.getByRole('link',{name:'SaaS A private '+stamp,exact:true})).toHaveCount(0);
    });
    await check('Switching discards an explicitly confirmed unsaved editor draft and clears old data',async()=>{
      await a.getByLabel('Active organization').selectOption(orgA);await a.getByRole('link',{name:'Projects',exact:true}).click();await a.getByRole('link',{name:'SaaS A private '+stamp,exact:true}).click();await a.getByLabel('Project name',{exact:true}).fill('UNSAVED CROSS TENANT SECRET');
      a.once('dialog',dialog=>dialog.accept());await a.getByLabel('Active organization').selectOption(orgC);await expect(a.getByRole('heading',{name:'Your workspace, in perspective.'})).toBeVisible();await expect(a.getByText('UNSAVED CROSS TENANT SECRET',{exact:true})).toHaveCount(0);assert.equal((await api(a,'/projects/'+idA)).status(),404);
      await a.getByLabel('Active organization').selectOption(orgA);await a.getByRole('link',{name:'Projects',exact:true}).click();await a.getByRole('link',{name:'SaaS A private '+stamp,exact:true}).click();await expect(a.getByLabel('Project name',{exact:true})).toHaveValue('SaaS A private '+stamp);
    });
    await check('Browser refresh preserves active organization and authenticated project access',async()=>{
      await a.reload();await expect(a.getByLabel('Project name',{exact:true})).toHaveValue('SaaS A private '+stamp);assert.equal((await(await api(a,'/auth/me')).json()).activeOrganizationId,orgA);
      await a.screenshot({path:fileURLToPath(new URL('tenant-studio.png',output)),fullPage:true});
    });
    await check('Logout destroys session; login restores only authorized organization access',async()=>{
      await b.getByRole('button',{name:'Sign out',exact:true}).click();await expect(b.getByRole('heading',{name:'Welcome back'})).toBeVisible();assert.equal((await api(b,'/projects')).status(),401);
      await b.getByLabel('Email',{exact:true}).fill(accountB.email);await b.getByLabel('Password',{exact:true}).fill(password);await b.getByRole('button',{name:'Sign in',exact:true}).click();await expect(b.getByLabel('Active organization')).toBeVisible();await b.getByLabel('Active organization').selectOption(orgB);assert.equal((await api(b,'/projects/'+idB)).status(),200);assert.equal((await api(b,'/projects/'+idA)).status(),404);
    });
    await a.context().storageState({path:fileURLToPath(new URL('session-a.json',output))});await b.context().storageState({path:fileURLToPath(new URL('session-b.json',output))});
  }
  await check('No unhandled browser errors in SaaS workflow',async()=>assert.deepEqual(errors,[]));
}catch(e){console.error(e);process.exitCode=1;}finally{
  await writeFile(new URL(process.argv.includes('--reopen')?'restart-results.json':'results.json',output),JSON.stringify({runAt:new Date().toISOString(),orgA,orgB,orgC,idA,idB,results,errors},null,2));await browser.close();console.log(`${results.filter(r=>r.status==='PASS').length} PASS; ${results.filter(r=>r.status==='FAIL').length} FAIL`);
}
