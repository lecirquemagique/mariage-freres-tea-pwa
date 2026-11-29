(function(root) {
  'use strict';
  const sales = typeof module !== 'undefined' && module.exports ? require('./sales-state') : root.MFSalesState;
  const text = value => String(value ?? '').trim();
  const displayName = row => text(row['現在の公式名']) || text(row['銘柄名（黒い本）']);
  function officialUrl(row) {
    const raw = text(row['公式商品ページURL']);
    if (!raw) return '';
    try {
      const url = new URL(raw);
      const host = url.hostname.toLowerCase();
      if (!['http:','https:'].includes(url.protocol) || url.username || url.password) return '';
      if (!['mariagefreres.com','mariagefreres.co.jp'].some(domain => host === domain || host.endsWith('.'+domain))) return '';
      // Legacy image URLs sometimes occupy the product-page field.
      if (/\.(jpg|jpeg|png|webp|gif|svg|avif)(?:$)/i.test(url.pathname) || /\/media\/catalog\//i.test(url.pathname)) return '';
      return url.href;
    } catch { return ''; }
  }
  function statusLabel(row) {
    const status = text(row['現行ステータス']);
    if (['販売中','終売推定','終売確定','終売未確定'].includes(status)) return status;
    if (/SOLD OUT|Notify me|Me prévenir|欠品|入荷待ち/i.test(status)) return 'SOLD OUT / 入荷待ち';
    // Listing fallback comes from the same canonical rules as the independent badges.
    return sales.badges(row, [])[0];
  }
  function missingInfo(row) {
    const media=images(row);
    return [!officialUrl(row) && '公式URLなし', !text(row['現在の公式説明']) && '現在公式説明なし',
      !media.leaf && '茶葉画像なし', !media.liquor && '水色画像なし'].filter(Boolean);
  }
  function statusPresentation(row) {
    const label=statusLabel(row);
    const type=label==='販売中'?'sale':label.includes('SOLD OUT')?'waiting':['未掲載','公式掲載なし','公式掲載終了'].includes(label)?'unlisted':label==='終売確定'?'ended':['未確認','終売推定','終売未確定'].includes(label)?'unknown':'listed';
    return {label,type,symbol:({sale:'●',waiting:'△',unlisted:'—',ended:'×',unknown:'?',listed:'●'})[type]};
  }
  function images(row) {
    const image=value=>{
      const raw=text(value);
      if (/^[A-Za-z0-9_-]{20,}$/.test(raw)) return raw; // Existing Drive-ID compatibility.
      try { const url=new URL(raw);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:''; }
      catch { return ''; }
    };
    const original=image(row['茶葉画像URL']);
    return {leaf:image(row['茶葉サムネイルURL'])||original,original,liquor:image(row['水色画像URL'])};
  }
  const api = { displayName, officialUrl, statusLabel, missingInfo, statusPresentation, images };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MFTeaCard = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
