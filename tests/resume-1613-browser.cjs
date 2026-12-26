/* Actual DOM/CSS acceptance: run on DOT's complete same-origin preview.
   Do not confuse this with the local VM tests. */
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const context=await browser.newContext({viewport:{width:390,height:844}});
 const origin=process.env.RESUME_TEST_ORIGIN||'http://127.0.0.1:8765';
 await context.addInitScript(()=>{if(!location.pathname.startsWith('/resume/'))return;const k='goldy.resume.interface-language';localStorage.setItem(k+'.explicit-choice','1');if(!localStorage.getItem(k))localStorage.setItem(k,'zh')});
 const p=await context.newPage();
 const counts={settings:5,account:5,backup:3,ai:4,security:2,angel:4};
 const navLabels=lang=>lang==='en'?['Gem','Templates','Resume','Me']:['Gem','模板','简历','我的'];
 for(const w of [320,375,390,430]){
  await p.setViewportSize({width:w,height:844});
  await p.goto(origin+'/resume/?view=me');
  await p.waitForSelector('.shared-loaded',{timeout:40000});
  const frame=p.frameLocator('.memory-scene iframe');
  const header=p.locator('#account-header #goldy-onboarding');
  await header.locator('.goldy-header-brand').waitFor();
  for(const lng of ['zh','en']){
   const language=header.locator('.goldy-header-languages button').filter({hasText:lng==='en'?'English':'简体中文'});
   await language.click();
   await p.waitForFunction(l=>document.documentElement.lang.toLowerCase().startsWith(l),lng);
   assert.deepEqual(await p.locator('#resume-nav > a > span:last-child').allTextContents(),navLabels(lng));
   const bounds=await header.evaluate(e=>{
     const rect=s=>{const r=e.querySelector(s)?.getBoundingClientRect();return r?{left:r.left,right:r.right,width:r.width,height:r.height}:null};
     return {brand:rect('.goldy-header-brand'),logo:rect('.goldy-header-logo'),icons:rect('.goldy-header-icons'),labels:[...e.querySelectorAll('.goldy-header-languages button')].map(b=>{const r=b.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,height:r.height}})}
   });
   assert.ok(bounds.brand.width>80&&bounds.brand.height>0,JSON.stringify({w,lng,bounds}));
   assert.ok(bounds.logo.right<=bounds.brand.left+1);
   if(bounds.icons?.width)assert.ok(bounds.brand.right<=bounds.icons.left+1);
   assert.ok(bounds.labels.every(r=>r.width>0&&r.left>=0&&r.right<=w+1));assert.equal(bounds.labels.length,2);
   assert.equal(await header.locator('.goldy-header-brand').textContent(),lng==='en'?'Goldy AI Resume':'金耀AI简历');
   for(const [group,n] of Object.entries(counts)){
     await p.evaluate(g=>GoldySharedHomeMenu.open(g),group);
     const rail=frame.locator('#goldy-home-skills');await rail.locator('.go-card').first().waitFor();
     assert.equal(await rail.locator('.go-card').count(),n);
     const expected=await p.evaluate(()=>GoldySharedHomeMenu.lowerRows.map(r=>r[document.documentElement.lang.startsWith('en')?2:1]));
     const labels=await rail.locator('.go-label').allTextContents();assert.deepEqual(labels,expected);
     for(const card of await rail.locator('.go-card').all()){
       assert.ok(await card.locator('svg path, svg circle, svg rect').count(),'empty SVG');
       const icon=await card.locator('svg').evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility==='visible'&&s.display!=='none'});
       assert.ok(icon,'hidden icon');
     }
     await rail.locator('.go-card').last().click();
     assert.equal(await rail.locator('.go-card[aria-current=true]').count(),1);
     assert.equal(await rail.locator('.go-card').last().getAttribute('aria-current'),'true');
   }
   assert.equal(await frame.locator('.v48-stats').evaluate(e=>getComputedStyle(e).display),'none');
   assert.equal(await frame.locator('.side-tools').evaluate(e=>getComputedStyle(e).visibility),'hidden');
   // Real body ancestor + descendant selector check for every route.
   for(const view of ['templates','final']){
     await p.goto(origin+'/resume/?view='+view);
     assert.equal(await p.locator('body').getAttribute('data-view'),view);
     assert.deepEqual(await p.locator('#resume-nav > a > span:last-child').allTextContents(),navLabels(lng));
   }
   await p.goto(origin+'/resume/resume-gem.html');
   await p.waitForFunction(l=>document.documentElement.lang.toLowerCase().startsWith(l),lng);
   assert.deepEqual(await p.locator('#goldy-nav > a > span:last-child').allTextContents(),navLabels(lng));
   await p.goto(origin+'/resume/?view=me');await p.waitForSelector('.shared-loaded',{timeout:40000});
   console.log('PASS',w,lng,'Brand, Gem all routes, 23 icons, group selection');
  }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
