'use strict';
// Route every request locally. No production API, queue or Sheets writes.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const current={VersionKey:'T900-C01','Primary Reference':'T900','Tリファレンス番号':'T900','現在の公式名':'VANILLE BLEUE','カタカナ表記':'ヴァニーユ ブルー','茶種タグ':'青茶','産地・国':'インド','産地・地域／茶園':'ダージリン','香味大分類':'甘香・菓子','香味詳細タグ':'vanille、chocolat','時間帯タグ':'午後','ミルクティー推奨':'はい','公式掲載状態':'掲載中','現行ステータス':'販売中','公式商品ページURL':'https://www.mariagefreres.com/fr/example-t900.html','現在の公式説明':'ヴァニラとチョコレートの香り。ミルクにも合う青茶。'};
const old={...current,VersionKey:'T900-B01','現在の公式名':'OLD VANILLA','公式掲載状態':'公式掲載終了','現行ステータス':'終売未確定','公式商品ページURL':'','現在の公式説明':''};
const mint={...current,VersionKey:'T901-C01','Primary Reference':'T901','Tリファレンス番号':'T901','現在の公式名':'MINT','時間帯タグ':'朝','産地・地域／茶園':'浙江','香味詳細タグ':'mint','茶種タグ':'緑茶','現在の公式説明':'爽やかなミント','ミルクティー推奨':'いいえ','公式商品ページURL':'javascript:alert(1)'};
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await context.newPage(),errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url());requests.push({url:req.url(),method:req.method()});
   if(u.pathname==='/api')return route.fulfill({contentType:'application/javascript',body:u.searchParams.get('callback')+'('+JSON.stringify({ok:true,rows:[current,old,mint],updatedAt:'2026-10-11'})+');'});
   if(u.pathname==='/app-config.js')return route.fulfill({contentType:'application/javascript',body:'window.MF_APP_CONFIG={GAS_API_URL:"https://mf.test/api"};'});
   const files={'/':'index.html','/sales-state.js':'sales-state.js','/tea-search.js':'tea-search.js','/tea-card.js':'tea-card.js','/aroma-filter.js':'aroma-filter.js','/research-request.js':'research-request.js'};
   return files[u.pathname]?route.fulfill({contentType:u.pathname.endsWith('.js')?'application/javascript':'text/html',body:fs.readFileSync(path.join(root,files[u.pathname]))}):route.fulfill({status:404,body:''});
  });
  await page.goto('https://mf.test/');await page.waitForFunction(()=>document.querySelectorAll('.card').length===2);
  const scope=async value=>page.locator('.scope-segments label').filter({has:page.locator('[value='+value+']')}).click();
  for(const q of ['ヴァニラ','バニラ','vanilla','vanille','チョコレート','cacao','青茶 ヴァニラ','ダージリン 午後','チョコレート ミルク','T900','VANILLE BLEUE']){
   await page.fill('#q',q);assert.equal(await page.locator('.card').count(),1,q);assert.equal(await page.locator('.card').getAttribute('data-version-key'),'T900-C01');
  }
  await page.fill('#q','ヴァニラ');await page.locator('.advanced-filters > summary').click();
  await page.selectOption('#tea','青茶');await page.selectOption('#origin','ダージリン');await page.locator('.feature-chip').filter({has:page.locator('#milk')}).click();
  await page.locator('#timeChips button').filter({hasText:'午後'}).click();
  await page.locator('#aromaChips button').filter({hasText:'甘香・菓子'}).click();
  await page.locator('#detailChips button').filter({hasText:'ヴァニラ'}).click();
  assert.equal(await page.locator('.card').count(),1);
  await page.selectOption('#tea','緑茶');assert.equal(await page.locator('.card').count(),0);await page.click('#reset');
  assert.equal(await page.locator('.card').count(),2);assert.equal(await page.locator('#q').inputValue(),'');
  await page.fill('#q','T900');await scope('all');assert.equal(await page.locator('.card').count(),2);
  const beforeRequests=requests.length;
  await page.locator('[data-version-key="T900-B01"] .research-button').click();
  assert.equal(await page.locator('#researchDialog').isVisible(),true);assert.equal(await page.locator('#researchDialogName').innerText(),'OLD VANILLA');
  await page.click('#cancelResearch');
  await page.locator('[data-version-key="T900-C01"] .research-button').click();
  assert.equal(await page.locator('#researchDialogName').innerText(),'VANILLE BLEUE');await page.keyboard.press('Escape');
  // Scrolling to a card may load an existing lazy format icon; no request submission is allowed.
  assert.ok(requests.slice(beforeRequests).every(r=>r.method==='GET'&&new URL(r.url).pathname.startsWith('/assets/')));
  assert.equal(await page.locator('#researchDialog').isVisible(),false);
  const link=page.locator('[data-version-key="T900-C01"] a.card-button');assert.equal(await link.getAttribute('target'),'_blank');assert.match(await link.getAttribute('rel'),/noopener/);
  assert.equal(await page.locator('[data-version-key="T900-B01"] a.card-button').count(),0);
  await scope('past');assert.equal(await page.locator('.card').count(),1);assert.match(await page.locator('.card').innerText(),/旧版/);
  await page.click('#reset');await page.fill('#q','T901');assert.equal(await page.locator('.card a.card-button').count(),0);
  const aromaRows=[
   ['A','花','バラ、ジャスミン'],['B','ベリー','カシス'],['C','花、ベリー','ローズ、カシス'],
   ['D','甘香・菓子','バニラ、ハニー'],['E','スパイス','ショウガ'],['F','果実・フルーツ','ピーチ']
  ].map(([id,major,detail])=>({VersionKey:id,'現在の公式名':id,'香味大分類':major,'香味詳細タグ':detail,'公式掲載状態':'掲載中'}));
  await page.click('#reset');await page.evaluate(rows=>initData({ok:true,rows,updatedAt:'2026-10-12'}),aromaRows);
  await page.locator('.advanced-filters').evaluate(e=>e.open=false);
  assert.ok(await page.locator('#aromaChips').isVisible());assert.equal(await page.locator('#detailAromaArea').isVisible(),false);
  const pickMajor=label=>page.locator('#aromaChips button').filter({hasText:new RegExp('^'+label+'$')}).click();
  const pickDetail=label=>page.locator('#detailChips button').filter({hasText:label}).click();
  await pickMajor('花');assert.ok(await page.locator('#detailAromaArea').isVisible());assert.match(await page.locator('#detailChips').innerText(),/ジャスミン/);
  assert.equal(await page.locator('#detailChips button').first().getAttribute('data-tag'),'ローズ');
  await pickDetail('ローズ');assert.equal(await page.locator('.card').count(),2);
  await pickMajor('ベリー');assert.match(await page.locator('#detailChips').innerText(),/ジャスミン/);assert.match(await page.locator('#detailChips').innerText(),/カシス/);
  await pickDetail('カシス');assert.equal(await page.locator('.card').count(),1);
  await page.click('#reset');await pickMajor('花');await pickDetail('ジャスミン');await pickMajor('ベリー');await pickMajor('花');
  assert.deepEqual(await page.evaluate(()=>[...detailSel]),[]);assert.equal(await page.locator('.card').count(),2);
  await page.click('#reset');await pickMajor('甘香・菓子');assert.match(await page.locator('#detailChips').innerText(),/ヴァニラ/);
  assert.equal(await page.locator('#showAromaCounts').count(),0);assert.equal(await page.locator('#detailChips .aroma-count').count(),0);
  await page.click('#reset');await pickMajor('スパイス');await pickDetail('ジンジャー');assert.equal(await page.locator('.card').count(),1);
  await pickMajor('スパイス');assert.deepEqual(await page.evaluate(()=>[...detailSel]),[]);assert.equal(await page.locator('#detailAromaArea').isVisible(),false);
  await pickMajor('果実');assert.equal(await page.locator('.card').count(),1);assert.doesNotMatch(await page.locator('#aromaChips').innerText(),/果実・フルーツ/);
  await page.click('#reset');await pickMajor('花');await pickMajor('ベリー');
  fs.mkdirSync(path.join(root,'logs/pwa-aroma-20261012'),{recursive:true});
  await pickMajor('花');
  assert.deepEqual(await page.locator('#detailChips button').allTextContents(),['カシス']);
  await pickMajor('花');
  await page.click('#reset');
  const snap=path.join(root,'logs/listing-batch01-20261011/master.json');
  if(fs.existsSync(snap)){
   const {values}=JSON.parse(fs.readFileSync(snap,'utf8').replace(/^\uFEFF/,'')),rows=values.slice(1).filter(r=>r[0]).map(r=>Object.fromEntries(values[0].map((h,i)=>[h,r[i]??''])));
   await page.fill('#q','');await page.evaluate(rows=>initData({ok:true,rows,updatedAt:'2026-10-11'}),rows);
   assert.equal(await page.locator('.card').count(),759);await scope('all');assert.equal(await page.locator('.card').count(),768);await scope('past');assert.equal(await page.locator('.card').count(),3);
   await scope('shopping');await page.fill('#q','ヴァニラ');const vanilla=await page.locator('.card').count();assert.ok(vanilla>0);
   for(const q of ['バニラ','vanilla','vanille']){await page.fill('#q',q);assert.equal(await page.locator('.card').count(),vanilla);}
   console.log('768 snapshot: scopes759/768/3; vanilla synonyms='+vanilla);
   await page.click('#reset');await pickMajor('ベリー');
   const berry=await page.locator('#detailChips button').allTextContents();
   assert.ok(berry.includes('カシス'));assert.ok(!berry.includes('ローズ'));assert.ok(!berry.includes('ジャスミン'));
   await pickMajor('花');
   const combined=await page.locator('#detailChips button').allTextContents();
   assert.ok(combined.includes('ローズ'));assert.ok(combined.includes('ジャスミン'));assert.ok(combined.includes('カシス'));
   assert.ok(!combined.includes('ヴァニラ'));assert.ok(!combined.includes('ジンジャー'));
   await page.locator('.advanced-filters').evaluate(e=>e.open=false);
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.setViewportSize({width:390,height:1100});
   await page.screenshot({path:path.join(root,'logs/pwa-aroma-20261012/berry-flower-final.png')});
  }
  await page.locator('.advanced-filters').evaluate(e=>e.open=false);
  fs.mkdirSync(path.join(root,'logs/pwa-ui-20261011'),{recursive:true});
  for(const width of [390,1280]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:path.join(root,`logs/pwa-ui-20261011/ui-${width}.png`)});}
  assert.deepEqual(errors,[]);assert.ok(requests.every(x=>x.method==='GET'));console.log('PASS UI: synonyms/AND, filters, reset, Version-scoped confirmation/cancel with zero POST, safe links, mobile/desktop; all network intercepted.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
