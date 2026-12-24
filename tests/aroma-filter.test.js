const {test}=require('node:test'),assert=require('node:assert/strict'),aroma=require('../aroma-filter');
const rows=[
 {'香味大分類':'花','香味詳細タグ':'ローズ、バラ、ジャスミン'},
 {'香味大分類':'ベリー','香味詳細タグ':'カシス'},
 {'香味大分類':'花、ベリー','香味詳細タグ':'バラ、カシス'},
 {'香味大分類':'甘香・菓子','香味詳細タグ':'バニラ、蜂蜜、ハニー'},
 {'香味大分類':'スパイス','香味詳細タグ':'ショウガ'},
 {'香味大分類':'果実・フルーツ','香味詳細タグ':'ピーチ'}
];
test('candidate union, count once per Version, descending counts; no parent no details',()=>{
 assert.deepEqual(aroma.details(rows,new Set()),[]);
 const result=aroma.details(rows,new Set(['花','ベリー']));
 assert.equal(result.find(x=>x.label==='ローズ').count,2);assert.equal(result.find(x=>x.label==='カシス').count,2);assert.equal(result.at(-1).label,'ジャスミン');
 assert.ok(aroma.details(rows,new Set(['甘香・菓子'])).some(x=>x.label==='ヴァニラ'));
 assert.equal(aroma.details(rows,new Set(['甘香・菓子'])).find(x=>x.label==='蜂蜜').count,1);
});
test('AND filters independently of union candidates; fruit alias',()=>{
 assert.equal(aroma.matches('花',new Set(['花','ベリー']),'major'),false);
 assert.equal(aroma.matches('花、ベリー',new Set(['花','ベリー']),'major'),true);
 assert.equal(aroma.matches('バラ、カシス',new Set(['ローズ','カシス']),'detail'),true);
 assert.equal(aroma.matches('バラ',new Set(['ローズ','カシス']),'detail'),false);
 assert.equal(aroma.matches('果実・フルーツ',new Set(['果実']),'major'),true);
 assert.equal(aroma.details(rows,new Set(['果実']))[0].label,'ピーチ');
});
test('all requested aliases collapse and match without modifying row data',()=>{
 const before=JSON.stringify(rows);
 for(const group of [['ローズ','バラ'],['ジンジャー','ショウガ'],['キャラメル','カラメル'],['ヘーゼルナッツ','ノワゼット'],['蜂蜜','ハニー'],['クローブ','クローヴ'],['ペッパー','胡椒','こしょう'],['菊','キク'],['クレームブリュレ','クレーム・ブリュレ']]){
  for(const alias of group){assert.equal(aroma.detail(alias),group[0]);assert.ok(aroma.matches(alias,new Set([group[0]]),'detail'));}
 }
 aroma.details(rows,new Set(['花']));assert.equal(JSON.stringify(rows),before);
});
test('explicit taxonomy excludes co-occurring tags from unrelated categories',()=>{
 const mixed=[{'香味大分類':'花、ベリー、甘香・菓子','香味詳細タグ':'バラ、ジャスミン、蘭、ブルーベリー、カシス、バニラ、カラメル、ハニー、未知タグ'}];
 const labels=selected=>aroma.details(mixed,new Set(selected)).map(x=>x.label).sort();
 assert.deepEqual(labels(['ベリー']),['カシス','ブルーベリー'].sort());
 assert.deepEqual(labels(['花']),['ジャスミン','ローズ','蘭'].sort());
 assert.deepEqual(labels(['甘香・菓子']),['ヴァニラ','キャラメル','蜂蜜'].sort());
 assert.deepEqual(labels(['花','ベリー']),['カシス','ブルーベリー','ジャスミン','ローズ','蘭'].sort());
 assert.deepEqual(labels(['未定義分類']),[]);
});
test('direct details match explicit tags independently of the parent and retain AND semantics',()=>{
 const mint={'香味大分類':'ハーブ','香味詳細タグ':'ミント'};
 const mixed={'香味大分類':'柑橘、ハーブ','香味詳細タグ':'ベルガモット、ミント'};
 const match=(row,major,detail)=>aroma.matches(row['香味大分類'],new Set(major),'major') &&
   aroma.matches(row['香味詳細タグ'],new Set(detail),'detail');
 assert.deepEqual(aroma.directDetails,['ミント','ベルガモット']);
 assert.equal(match(mint,[],['ミント']),true);
 assert.equal(match({'香味大分類':'ハーブ'},[],['ミント']),false);
 assert.equal(match({'香味大分類':'ミント'},[],['ミント']),false);
 assert.equal(match(mixed,[],['ベルガモット']),true);
 assert.equal(match({'香味大分類':'柑橘','香味詳細タグ':'レモン'},[],['ベルガモット']),false);
 assert.equal(match(mint,['ハーブ'],['ミント']),true);
 assert.equal(match(mint,['柑橘'],['ミント']),false);
 assert.equal(match(mixed,['柑橘'],['ベルガモット','ミント']),true);
 assert.equal(match(mint,[],['ベルガモット','ミント']),false);
});
