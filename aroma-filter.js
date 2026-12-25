(function(root) {
  'use strict';
  const search = typeof module !== 'undefined' && module.exports ? require('./tea-search') : root.MFTeaSearch;
  const aliases = new Map(search.synonyms.flatMap(group => group.map(value => [search.normalize(value), group[0]])));
  const split = value => String(value || '').split(/[、,;／|]/).map(x => x.trim()).filter(Boolean);
  // Explicit search families do not rewrite the stored detail.
  const caramelDetails = new Set(['ブロンドキャラメル','ブラウンキャラメル']);
  const detail = value => {
    const tag = String(value || '').normalize('NFKC').trim();
    return caramelDetails.has(tag) ? 'キャラメル' : aliases.get(search.normalize(tag)) || tag;
  };
  const major = value => String(value || '').trim() === '果実・フルーツ' ? '果実' : String(value || '').trim();
  const tags = (value, kind) => [...new Set(split(value).map(kind === 'major' ? major : detail))];
  const directDetails = ['ミント','ベルガモット','キャラメル','モルト'];
  // Explicit UI taxonomy; this never updates Master values.
  const categoryDetails = {
    '花': ['ジャスミン','ローズ','バラ','蘭','ラヴェンダー','ラベンダー','白い花','菊','キク','蓮','桜','木蓮','モーヴ','イランイラン','牡丹','青い花','矢車菊','ポピー','キンセンカ','ハイビスカス','ヴァイオレット'],
    'ベリー': ['赤い果実','ブルーベリー','カシス','ストロベリー','フランボワーズ','すぐり','桑の実'],
    '柑橘': ['ベルガモット','オレンジ','マンダリン','レモン','ユズ','グレープフルーツ','ライム','クムクワット','カラマンシー'],
    '甘香・菓子': ['ヴァニラ','キャラメル','カラメル','蜂蜜','ハニー','ブリオッシュ','ショートブレッド','クレームブリュレ','クレーム・ブリュレ','ざらめ','トンカ豆'],
    'カカオ': ['チョコレート','カカオ','カカオ豆','キャラメルチョコレート'],
    'ナッツ': ['アーモンド','ヘーゼルナッツ','ノワゼット','ピスタチオ'],
    'スパイス': ['シナモン','カルダモン','クローブ','クローヴ','ショウガ','ジンジャー','ペッパー','胡椒','こしょう','ピンクペッパー','アニス','サフラン'],
    '果実': ['マスカット','アプリコット','ピーチ','チェリー','ライチ','パイナップル','アップル','イチジク','グアバ','ザクロ','カリン','メロン','果実'],
    'ハーブ': ['ヴァーベナ','アンジェリカ','カンゾウ','植物香'],
    'ウッディ': ['木質','黒檀','白檀','竹','シダー'],
    '植物・青葉': ['植物香','青葉']
  };
  function matches(value, selected, kind) {
    const present = new Set(tags(value, kind));
    return [...selected].every(tag => present.has((kind === 'major' ? major : detail)(tag)));
  }
  function matchesDetails(row, selected) {
    const present = new Set(tags(row['香味詳細タグ'],'detail'));
    if (tags(row['香味大分類'],'major').includes('モルト')) present.add('モルト');
    return [...selected].every(tag => present.has(detail(tag)));
  }
  function details(rows, selected) {
    if (!selected.size) return [];
    const parents = new Set([...selected].map(major)), counts = new Map();
    const allowed = new Set([...parents].flatMap(parent => categoryDetails[parent] || []).map(detail));
    for (const row of rows) {
      // Candidate union; result filtering still requires all selected parents.
      if (!tags(row['香味大分類'], 'major').some(tag => parents.has(tag))) continue;
      for (const tag of tags(row['香味詳細タグ'], 'detail')) {
        if (allowed.has(tag)) counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return [...counts].map(([label,count]) => ({label,count})).sort((a,b) => b.count-a.count || a.label.localeCompare(b.label,'ja'));
  }
  const api = { major, detail, tags, matches, matchesDetails, details, categoryDetails, directDetails };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MFAromaFilter = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
