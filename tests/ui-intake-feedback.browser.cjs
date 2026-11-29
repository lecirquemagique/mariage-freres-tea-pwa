'use strict';
// Every request is intercepted. No real GAS, Master, or image job creation.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),out=path.join(root,'logs/ui-cleanup-phase2-20261129');
const cases=[
 ['queued','pending',/調査依頼を登録しました.*画像取得依頼/],
 ['already_queued','not_needed',/すでに調査待ち.*画像取得は不要/],
 ['queued','deferred',/登録しました.*画像取得は保留/],
 ['queued','not_needed',/登録しました.*画像取得は不要/],
 ['queued','failed',/登録しました.*画像取得は失敗/],
 ['network',null,/通信に失敗/],
 ['rejected',null,/REFが登録情報と一致/],
 ['recently_completed','not_needed',/最近調査済み.*画像取得は不要/]
];
const rows=cases.map((_,i)=>({VersionKey:'T'+(700+i)+'-C01','Primary Reference':'T'+(700+i),'Tリファレンス番号':'T'+(700+i),'現在の公式名':'FIXTURE '+i,'公式掲載状態':'掲載中','現行ステータス':'販売中'}));
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await context.newPage(),posts=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin!=='https://mf.test')return route.abort();
  if(u.pathname==='/app-config.js')return route.fulfill({contentType:'application/javascript',body:'window.MF_APP_CONFIG={GAS_API_URL:"https://mf.test/api"};'});
  if(u.pathname==='/api'&&req.method()==='GET')return route.fulfill({contentType:'application/javascript',body:u.searchParams.get('callback')+'('+JSON.stringify({ok:true,rows})+');'});
  if(u.pathname==='/api'&&req.method()==='POST'){
   const p=JSON.parse(req.postData()),i=rows.findIndex(r=>r.VersionKey===p.versionKey);assert(i>=0);posts.push(p);assert.equal(p.requestType,'complete_card');assert.equal(p.primaryReference,rows[i]['Primary Reference']);assert(p.operationId);
   const [status,imageStatus]=cases[i];if(status==='network')return route.abort();
   if(status==='rejected')return route.fulfill({contentType:'application/json',body:JSON.stringify({ok:false,status:'conflict',reason:'reference_mismatch'})});
   const image=imageStatus==='deferred'?{status:imageStatus,reason:'official_url_missing',writePerformed:false}:imageStatus==='not_needed'?{status:imageStatus}:{status:imageStatus,verified:true,job_id:'fixture-job-'+i,operation_id:p.operationId};
   return route.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,status,versionKey:p.versionKey,image})});
  }
  const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
  return ['index.html','sales-state.js','tea-search.js','tea-card.js','aroma-filter.js','research-request.js'].includes(file)?route.fulfill({path:path.join(root,file)}):route.fulfill({status:404,body:''});
 });
 await page.goto('https://mf.test/');await page.waitForFunction(()=>document.querySelectorAll('.card').length===8);const before=await page.evaluate(()=>JSON.stringify(R));
 for(let i=0;i<cases.length;i++){
  const card=page.locator('.card[data-version-key="'+rows[i].VersionKey+'"]');await card.locator('.research-button').click();await page.click('#confirmResearch');
  await card.locator('.research-feedback').filter({hasText:cases[i][2]}).waitFor();
  assert.equal(await card.locator('.research-button').isEnabled(),['failed',null].includes(cases[i][1]));
 }
 assert.equal(posts.length,8);assert.equal(await page.evaluate(()=>JSON.stringify(R)),before);assert.deepEqual(errors,[]);
 fs.mkdirSync(out,{recursive:true});for(const width of [390,1280]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:path.join(out,'intake-'+width+'.png'),fullPage:true});}
 console.log('PASS UI intake: queued, already queued, deferred, not needed, failed, network, rejection, recent; 390/1280px; fixture POST only; Master/image-job writes 0.');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
