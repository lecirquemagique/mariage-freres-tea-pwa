(function(root) {
  'use strict';
  // One group per concept. Add aliases here; HTML does not own the dictionary.
  const synonyms = [
    ['ヴァニラ','バニラ','vanilla','vanille'],
    ['チョコレート','chocolate','chocolat','カカオ','cacao'],
    ['ベルガモット','bergamot','bergamote'],
    ['ローズ','バラ','rose'],
    ['ジャスミン','jasmine','jasmin'],
    ['ラヴェンダー','ラベンダー'],
    ['ミント','mint','menthe'],
    ['キャラメル','カラメル','caramel'],
    ['モルト','麦芽','malt'],
    ['アーモンド','almond','amande'],
    ['マロン','chestnut','marron'],
    ['ジンジャー','ショウガ','ginger','gingembre'],
    ['ヘーゼルナッツ','ノワゼット'],
    ['蜂蜜','ハニー'],
    ['クローブ','クローヴ'],
    ['ペッパー','胡椒','こしょう'],
    ['菊','キク'],
    ['クレームブリュレ','クレーム・ブリュレ'],
    ['ミルク','milk','lait']
  ];
  const normalize = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  const aliases = new Map(synonyms.flatMap(group => group.map(term => [normalize(term), group.map(normalize)])));
  function matches(row, query, fields) {
    const terms = normalize(query).replace(/\b(?:black tea|the noir)\b/g,'紅茶').trim().split(/\s+/u).filter(Boolean);
    const values = fields.map(field => normalize(row[field]));
    if (['はい','yes','true','1','推奨'].includes(normalize(row['ミルクティー推奨']))) values.push('ミルク');
    return terms.every(term => (aliases.get(term) || [term]).some(alias => values.some(value => value.includes(alias))));
  }
  const api = { synonyms, normalize, matches };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MFTeaSearch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
