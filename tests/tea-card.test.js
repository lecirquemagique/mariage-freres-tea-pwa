'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),card=require('../tea-card'),sales=require('../sales-state');

test('card links use verified official hosts and reject unsafe or image URLs',()=>{
 for(const value of ['', 'javascript:alert(1)','https://mariagefreres.com.evil.test/a','https://evil.test','https://www.mariagefreres.com/media/catalog/product/a.jpg','https://user:pass@www.mariagefreres.com/a'])assert.equal(card.officialUrl({'公式商品ページURL':value}),'');
 for(const value of ['https://www.mariagefreres.com/fr/test.html','https://www.mariagefreres.co.jp/test.html'])assert.equal(card.officialUrl({'公式商品ページURL':value}),value);
 assert.deepEqual(card.missingInfo({}),['公式URLなし','現在公式説明なし','茶葉画像なし','水色画像なし']);
 assert.ok(card.missingInfo({'黒い本説明':'exists'}).includes('現在公式説明なし'));
});

for(const listing of ['未確認','掲載中','未掲載','公式掲載なし','公式掲載終了']){
 for(const status of ['販売中','一時欠品・入荷待ち','終売推定','終売確定'])test('card preserves independent sales and listing: '+listing+'/'+status,()=>{
  const row={VersionKey:'T900-C01','Primary Reference':'T900','公式掲載状態':listing,'現行ステータス':status},before=JSON.stringify(row);
  const label=card.statusLabel(row);assert.equal(label,status==='一時欠品・入荷待ち'?'SOLD OUT / 入荷待ち':status);
  assert.equal(sales.listing(row),listing);assert.equal(sales.badges(row,[])[0],listing==='掲載中'?'公式掲載中':listing);
  assert.equal(JSON.stringify(row),before);
 });
}
test('card unknown and legacy listing fallback uses canonical display without confirming discontinued sales',()=>{
 assert.equal(card.statusLabel({'公式掲載状態':'未掲載'}),'未掲載');
 for(const status of ['販売終了','終売',''])assert.equal(card.statusLabel({'現行ステータス':status}),'未確認');
 assert.equal(card.statusLabel({'公式掲載状態':'掲載未確認'}),'未確認');
});
test('card prefers thumbnails, falls back from invalid thumbnail, and preserves raw data',()=>{
 const row={'茶葉サムネイルURL':'javascript:alert(1)','茶葉画像URL':'https://image.test/leaf.jpg','水色画像URL':'data:text/html,x'},before=JSON.stringify(row);
 assert.deepEqual(card.images(row),{leaf:row['茶葉画像URL'],original:row['茶葉画像URL'],liquor:''});
 assert.equal(card.images({...row,'茶葉サムネイルURL':'https://image.test/thumb.jpg'}).leaf,'https://image.test/thumb.jpg');
 assert.equal(card.images({'茶葉画像URL':'a'.repeat(25)}).leaf,'a'.repeat(25));
 assert.equal(JSON.stringify(row),before);
});
test('card helper owns display only; complete_card payload comes from the existing client',()=>{
 const client=require('../research-request');
 for(const version of ['T900-B01','T900-C01']){
  const row={VersionKey:version,'Primary Reference':'T900','Tリファレンス番号':'T900','現在の公式名':'NAME'},p=client.payload(row);
  assert.equal(p.versionKey,version);assert.equal(p.primaryReference,'T900');assert.equal(p.requestType,'complete_card');assert(!Object.hasOwn(p,'missing_fields'));assert(!Object.hasOwn(p,'source'));
 }
 assert.equal(card.requestPayload,undefined);assert.throws(()=>client.payload({'Primary Reference':'T900'}));
});
