const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const origin=process.env.RESUME_TEST_ORIGIN||'http://127.0.0.1:8765',context=await browser.newContext({viewport:{width:390,height:844}});
 await context.addInitScript(()=>{if(!location.pathname.startsWith('/resume/'))return;let k='goldy.resume.interface-language';if(!localStorage.getItem(k)){localStorage.setItem(k,'zh');localStorage.setItem(k+'.explicit-choice','1')}});
 const p=await context.newPage(),missing=[];p.on('response',r=>{const u=new URL(r.url());if(r.status()===404&&(/\/resume\/(angel-layers|v64-magic-system|v39-scene)|\/english\/(angel-layers|v39-scene)/.test(u.pathname)))missing.push(u.pathname)});
 await p.goto(origin+'/resume/?view=me');await p.waitForSelector('.shared-loaded',{timeout:40000});
 const frame=p.frameLocator('.memory-scene iframe');
 assert.equal(await frame.locator('.side-tools').evaluate(e=>getComputedStyle(e).visibility),'hidden');
 assert.equal(await frame.locator('.v48-stats').evaluate(e=>getComputedStyle(e).display),'none');
 assert.equal(await frame.locator('#goldy-home-skills .go-card').count(),4);
 await p.evaluate(()=>GoldySharedHomeMenu.open('angel'));await p.waitForSelector('.memory-angel-gallery img');
 await p.waitForFunction(()=>[...document.querySelectorAll('.memory-angel-gallery img')].every(i=>i.complete&&i.naturalWidth>0),{},{timeout:30000});
 assert.equal(await p.locator('.memory-angel-gallery img').count(),6);
 const urls=await p.locator('.memory-angel-gallery img').evaluateAll(images=>images.map(i=>i.getAttribute('src')));
 assert.ok(urls.every(u=>u.startsWith('data:')||new URL(u).pathname.startsWith('/english/')));
 for(const group of ['angel-select','dress','pet']){await p.evaluate(g=>GoldySharedHomeMenu.open(g),group);await p.waitForFunction(()=>{const a=[...document.querySelectorAll('.memory-angel-gallery img')];return a.length&&a.every(i=>i.complete&&i.naturalWidth>0)},null,{timeout:30000})}
 await p.evaluate(()=>GoldySharedHomeMenu.open('settings'));assert.equal(await frame.locator('#goldy-home-skills .go-card').count(),5);
 await p.evaluate(()=>GoldySharedHomeMenu.open('language'));await p.getByRole('button',{name:'English',exact:true}).last().click();
 await p.waitForFunction(()=>document.documentElement.lang==='en');
 assert.equal(await p.locator('#resume-nav [data-view=templates] span').last().textContent(),'Templates');
 assert.equal(await p.locator('#account-header #goldy-onboarding .goldy-header-brand').count(),1);
 assert.equal(await p.locator('#account-header #goldy-onboarding .goldy-header-brand').textContent(),'Goldy AI Resume');
 assert.equal(await frame.locator('#goldy-home-skills .go-card').first().textContent(),'Theme');
 await p.screenshot({path:'test-my-en.png'});assert.deepEqual(missing,[]);
 await p.goto(origin+'/resume/?view=templates');await p.waitForSelector('.template-card');assert.equal(await p.locator('.template-card').count(),12);assert.equal(await p.locator('.resume-categories button').first().textContent(),'Gallery');
 await p.goto(origin+'/resume/?view=final');assert.equal(await p.locator('#resume-nav [data-view=final] span').last().textContent(),'Resume');
 console.log('PASS: actual mobile viewport shared home, six scene assets, wardrobe, single second-level row, locale, 12 templates');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
