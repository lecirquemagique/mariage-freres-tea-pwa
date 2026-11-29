const test=require('node:test'),assert=require('node:assert/strict');
const search=require('../tea-search');
const fields=['VersionKey','現在の公式名','茶種タグ','香味詳細タグ','時間帯タグ','産地・地域／茶園','黒い本説明'];
const row={VersionKey:'T900-C01','Primary Reference':'T900','Tリファレンス番号':'T900','現在の公式名':'THÉ VANILLE','茶種タグ':'青茶','香味詳細タグ':'chocolat','ミルクティー推奨':'はい','時間帯タグ':'午後','産地・地域／茶園':'ダージリン'};
test('multilingual aliases, AND, spaces, accents and existing reference search',()=>{
 for(const query of ['ヴァニラ','バニラ','vanilla','vanille','チョコレート','cacao','青茶 ヴァニラ','ダージリン 午後','チョコレート ミルク','T900','the vanille','青茶　バニラ'])assert.equal(search.matches(row,query,fields),true,query);
 for(const query of ['緑茶 ヴァニラ','青茶 ミント','T901'])assert.equal(search.matches(row,query,fields),false,query);
 for(const group of search.synonyms)for(const alias of group)assert.ok(search.matches({'黒い本説明':group[0]},alias,fields),alias);
 assert.equal(search.matches({},'',fields),true);
});
test('reference, names and existing tag fields do not merge Versions or mutate rows',()=>{
 const allFields=fields.concat(['Primary Reference','Tリファレンス番号','銘柄名（黒い本）','カタカナ表記','TBリファレンス']);
 const rows=[{...row,'銘柄名（黒い本）':'OLD NAME','TBリファレンス':'TB900'},{...row,VersionKey:'T900-B01','現在の公式名':'HISTORIC VANILLA'}],before=JSON.stringify(rows);
 assert.equal(rows.filter(r=>search.matches(r,'T900',allFields)).length,2);
 assert.deepEqual(rows.filter(r=>search.matches(r,'T900-B01',allFields)).map(r=>r.VersionKey),['T900-B01']);
 for(const q of ['TB900','OLD NAME','青茶','chocolat','ダージリン 午後'])assert.equal(search.matches(rows[0],q,allFields),true,q);
 assert.equal(JSON.stringify(rows),before);
});
