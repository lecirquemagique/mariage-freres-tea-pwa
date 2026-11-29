'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),client=require('../research-request');
for(const [status,expected]of [['queued','登録しました'],['already_queued','すでに調査待ち'],['requeued_after_expiry','再調査依頼'],['recently_completed','最近調査済み']]){
 for(const image of [{status:'not_needed'},{status:'deferred',reason:'official_url_missing',writePerformed:false},{status:'pending'},{status:'completed'},{status:'failed'}])test('feedback preserves '+status+' alongside image '+image.status,()=>{
  const result={status,image},before=JSON.stringify(result),f=client.feedback(result);assert.match(f.message,new RegExp(expected));
  assert.match(f.message,new RegExp(image.status==='not_needed'?'画像取得は不要':image.status==='deferred'?'画像取得は保留':image.status==='completed'?'画像取得は完了済み':image.status==='failed'?'画像取得は失敗':'画像取得依頼'));
  assert.equal(f.kind,image.status==='failed'?'error':status==='recently_completed'?'recent':'done');assert.equal(JSON.stringify(result),before);
 });
}
test('dry run cannot announce a successful queue/image request',()=>{
 const f=client.feedback({status:'dry_run',image:{status:'pending'}});assert.equal(f.kind,'dry_run');assert.match(f.message,/書き込んでいません/);assert.doesNotMatch(f.message,/受け付けました/);
});
