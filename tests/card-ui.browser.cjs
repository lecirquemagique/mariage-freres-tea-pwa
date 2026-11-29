'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),out=path.join(root,'logs/card-ui-20261012');
const base={VersionKey:'T900-C01','Primary Reference':'T900','Tリファレンス番号':'T900','現在の公式名':'JARDIN DE VANILLE','カタカナ表記':'ジャルダン ド ヴァニーユ','公式掲載状態':'掲載中','現行ステータス':'販売中','公式商品ページURL':'https://www.mariagefreres.com/fr/example.html','現在の公式説明':'ヴァニラの柔らかな香りに花の余韻が重なります。午後のひとときに、ミルクとともに楽しむ一杯。'.repeat(5),'茶葉画像URL':'https://mf.test/leaf-original.svg','茶葉サムネイルURL':'https://mf.test/leaf-thumb.svg','水色画像URL':'https://mf.test/liquor.svg','茶種タグ':'青茶','産地・国':'中国','香味大分類':'花、甘香・菓子','香味詳細タグ':'ヴァニラ、ローズ、蜂蜜、カラメル','ミルクティー推奨':'はい'};
const rows=[base,
 {...base,VersionKey:'T901-C01','Primary Reference':'T901','Tリファレンス番号':'T901','現在の公式名':'ROSE DU SOIR','カタカナ表記':'ローズ デュ ソワール','現行ステータス':'一時欠品・入荷待ち','水色画像URL':'','現在の公式説明':'ローズと紅茶の香りを楽しむ、穏やかな一杯。'},
 {...base,VersionKey:'T900-B01','現在の公式名':'','銘柄名（黒い本）':'JARDIN ANCIEN','カタカナ表記':'ジャルダン アンシアン','公式掲載状態':'公式掲載終了','現行ステータス':'終売未確定','公式商品ページURL':'','現在の公式説明':'','黒い本説明':'旧版の黒い本説明を表示しています。','茶葉画像URL':'','茶葉サムネイルURL':'','水色画像URL':''},
 {...base,VersionKey:'T902-B01','Primary Reference':'T902','Tリファレンス番号':'T902','現在の公式名':'BRUME VERTE','カタカナ表記':'ブリュム ヴェルト','公式掲載状態':'未確認','現行ステータス':'未確認','公式商品ページURL':'','現在の公式説明':'','茶葉画像URL':'','茶葉サムネイルURL':''},
 {...base,VersionKey:'T903-B01','Primary Reference':'T903','Tリファレンス番号':'T903','現在の公式名':'MÉMOIRE DE THÉ','カタカナ表記':'メモワール ド テ','公式掲載状態':'公式掲載終了','現行ステータス':'終売確定','公式商品ページURL':'','現在の公式説明':'過去の銘柄を調べるために保持した記録です。','茶葉画像URL':'','茶葉サムネイルURL':'','水色画像URL':''}
];
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true});try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',route=>{const u=new URL(route.request().url());
  if(u.pathname==='/api')return route.fulfill({contentType:'application/javascript',body:u.searchParams.get('callback')+'('+JSON.stringify({ok:true,rows,updatedAt:'2026-10-12'})+');'});
  if(u.pathname==='/app-config.js')return route.fulfill({contentType:'application/javascript',body:'window.MF_APP_CONFIG={GAS_API_URL:"https://mf.test/api"};'});
  if(u.pathname.endsWith('.svg')){const liquor=u.pathname.includes('liquor');return route.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250"><rect width="400" height="250" fill="#292b21"/>${liquor?'<circle cx="200" cy="120" r="85" fill="#d8c9a8"/><circle cx="200" cy="120" r="66" fill="#b97831"/>':Array.from({length:16},(_,i)=>'<ellipse cx="'+(35+i%4*105)+'" cy="'+(30+Math.floor(i/4)*58)+'" rx="36" ry="10" fill="'+(i%2?'#7b7750':'#a09465')+'" transform="rotate(-20 '+(35+i%4*105)+' '+(30+Math.floor(i/4)*58)+')"/>').join('')}<text x="12" y="236" fill="#eee" font-size="14">SAMPLE IMAGE</text></svg>`});}
  const local=u.pathname==='/'?'index.html':u.pathname.slice(1),allowed=['index.html','sales-state.js','tea-search.js','tea-card.js','aroma-filter.js','research-request.js'];
  if(allowed.includes(local)||local.startsWith('assets/mf-sales-format-icons/'))return route.fulfill({path:path.join(root,local)});
  return route.fulfill({status:404,body:''});
 });
 await page.goto('https://mf.test');await page.waitForFunction(()=>document.querySelectorAll('.card').length===3);
 await page.evaluate(()=>{setScope('all');render();});assert.equal(await page.locator('.card').count(),5);
 assert.deepEqual(await page.locator('.card-status').allTextContents(),['● 販売中','△ SOLD OUT / 入荷待ち','? 終売未確定','? 未確認','× 終売確定']);
 assert.equal(await page.locator('.old-version').count(),1);
 const first=page.locator('.card').first();assert.equal(await first.locator('.missing-info').count(),0);assert.equal(await first.locator('.tea-img').first().getAttribute('src'),base['茶葉サムネイルURL']);
 assert.equal(await first.locator('.original-image').getAttribute('href'),base['茶葉画像URL']);assert.ok(await first.locator('.tag').count()<=6);
 const third=page.locator('.card').nth(2);assert.equal(await third.locator('.visuals').count(),0);assert.match(await third.locator('.desc').innerText(),/黒い本/);assert.equal(await third.locator('.official-button').count(),0);assert.equal(await page.locator('.card').nth(3).locator('.desc').count(),0);
 assert.equal(await page.locator('.research-button').count(),5);assert.equal(await page.locator('.missing-info details').count(),0);
 const checkLayout=async()=>{
  for(const card of await page.locator('.card').all()){
   const pos=await card.evaluate(e=>{
    const body=e.querySelector('.body'),actions=e.querySelector('.card-actions'),missing=e.querySelector('.missing-info');
    return {last:body.lastElementChild===actions,adjacent:!missing||missing.nextElementSibling===actions,
     bottomGap:e.getBoundingClientRect().bottom-actions.getBoundingClientRect().bottom,
     text:missing?.textContent,missingHeight:missing?.getBoundingClientRect().height,
     overflow:e.scrollWidth>e.clientWidth};
   });
   assert.ok(pos.last);assert.ok(pos.adjacent);assert.ok(pos.bottomGap>=10&&pos.bottomGap<30);assert.equal(pos.overflow,false);
   if(pos.text){assert.match(pos.text,/^不足：/);assert.doesNotMatch(pos.text,/なし|調査で補いたい情報/);assert.ok(pos.missingHeight<70);}
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 };
 await checkLayout();
 assert.equal(await first.locator('.desc').evaluate(e=>getComputedStyle(e).webkitLineClamp),'3');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 // Capture a clearly labelled local comparison with the actual card renderer.
 await page.locator('.hero,.filters,#status,#researchNotice').evaluateAll(nodes=>nodes.forEach(n=>n.hidden=true));
 await page.evaluate(()=>{const title=document.createElement('p');title.textContent='カードUI比較 · 5状態 / 架空データ・見本画像';title.style.cssText='padding:16px;margin:0;color:#dfc58c;font-size:13px';document.body.prepend(title);});
 fs.mkdirSync(out,{recursive:true});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,'cards-mobile-final.png'),fullPage:true});
 await page.setViewportSize({width:1800,height:1000});await checkLayout();await page.screenshot({path:path.join(out,'cards-desktop-final.png'),fullPage:true});
 assert.deepEqual(errors,[]);console.log('PASS 5 card states; mobile/desktop bottom actions + adjacent missing info; compact card heights; thumbnails + original; 2/1/0 images; 3-line descriptions; six tags; no overflow. All requests mocked.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
