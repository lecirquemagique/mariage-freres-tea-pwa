# 情報を補完：ローカルUI整理の確定範囲（2026-11-29）

GAS v98・既存本番受付のpayload／receipt／operationId／重複／再調査の規則を維持する。本番反映は別工程。既存の確認dialog、キャンセル、Version別の状態保存、連打抑制を使い、画面構成は追加しない。

送信結果は情報調査のqueued／already_queued／recently_completed等と画像の結果を併記する。保留・不要・失敗を画像完了と扱わない。エラー時は再試行可能にする。旧preview専用payloadは使わず、exact VersionKeyと既存Primary/Tに対するsendだけを使う。今回app-config/GAS/画像workerには変更を加えない。

UI側はindex.html、tea-card.js、既commit検索／香味helperへ接続。service worker COREへ3モジュールを含め、候補cache名をv1-7-ui-cleanupに分ける。既存の受付client外部化はcommit済みで再実装しない。

試験は全通信をmock／ローカルHTTPに限定。正常受付、既存依頼、画像保留／不要／失敗、通信失敗、拒否理由、stale対象、mobile、旧新掲載分類、cache更新を検証する。

## 以下は過去の設計・実装記録（現在の契約は上記を優先）

# complete_card調査依頼UI（2026-10-18、ローカル実装）

本番GASの保存済みソースをread-onlyで確認し、既存POST action `requestResearch`、requestType `complete_card` を再利用。GAS変更・deployment・commit/push・実キュー登録はしない。

## 接続仕様

送信先は既存 `MF_APP_CONFIG.GAS_API_URL` のみ。旧ローカル案のRESEARCH_API_URLは使用しない。payloadは元のMaster行から作る。

```js
{
  action: 'requestResearch',
  versionKey: row.VersionKey,
  primaryReference: row['Primary Reference'] || '',
  teaReference: row['Tリファレンス番号'] || '',
  displayName: row['現在の公式名'] || row['銘柄名（黒い本）'] || '',
  requestType: 'complete_card',
  requestedAt: new Date().toISOString()
}
```

ユーザーの追加指定により `Content-Type: text/plain;charset=utf-8` ＋JSON本文。application/jsonへ自動切替しない。`credentials: omit`、redirect follow、20秒timeout。サーバーが正式な時刻・名称・missing_fieldsを確定し、Masterには直接writeしない。PWAからsource/missing_fields/任意URL/任意列は送らない。requestedAtは参考時刻であり正式な依頼時刻を上書きしない。

通常はRESEARCH_API_ENABLED=true / RESEARCH_DRY_RUN=false。テスト時だけ明示的なRESEARCH_DRY_RUN=trueでdryRunを送れる。ローカルPWAを実APIへ接続した場合は、確認後の送信が実登録になるため、今回のブラウザーテストはすべてネットワークをmockする。

## 操作

- カード本文最下部の既存アクション列に、小さな「情報を補完」副ボタン。黒＋金、最小44pxのタップ領域。
- 押下でnative dialogを表示。REF・銘柄名・「この銘柄の不足情報を調査キューへ送ります」、キャンセル／調査依頼する。Escapeでキャンセル、確認前のPOSTは0。
- VersionKeyはMaster行を引くキーとしてのみ使い、DOMの銘柄名やREFからpayloadを組み立てない。確認時には行の識別情報を再照合。VersionKeyなし・重複は無効。
- 送信中は同Versionをdisabled、二重確認を同期的に抑止。queuedなら「調査依頼を登録しました」、already_queuedなら「この銘柄はすでに調査待ちです」、ボタンは調査依頼済み。画面再render後も維持し、reload後は初期化。
- disabled/conflict/reference_mismatch/invalid_version/error/ネットワークエラーはカード内で日本語表示し再試行可能。未加工のサーバーreasonは表示しない。エラー／成功でMasterや表示行データを書き換えない。
- 銘柄名・確認情報・応答表示にはtextContentを使い、カードの既存HTMLテンプレートもescapeを維持。

## 今回の差分

| ファイル | 今回の変更 |
| --- | --- |
| index.html | ボタン文言、確認dialog/CSS、確認→POST、Version別受付状態・メッセージ |
| research-request.js | requestedAt追加、GAS_API_URL統一、厳密なVersionKey、エラー日本語、text/plain transport |
| app-config.js | ローカルの受付enable・通常送信設定 |
| service-worker.js | 既存ローカル実装に対してCACHEキーだけ更新 |
| tests/complete-card.test.js | クライアントのpayload/transport/拒否/応答・エラー6テスト |
| tests/complete-card.browser.cjs | 確認、連打、4Version、全応答、XSS、空/重複キー、stale行、モバイル/desktop |
| tests/research-request.browser.cjs | 既存実行入口を上記拡張テストへ接続 |
| tests/research-request.test.js | requestedAtと合意済みContent-Type表記の期待を更新 |
| tests/tea-ui.browser.cjs | 旧プレビューイベント検査を確認/cancel・POST0検査へ置換 |

以前からある検索・香味・カードUIの未commit差分は保持。git diff対HEADの大きな差分全体が今回の変更ではない。teaData JSONP、検索/filter、sales-state.js、販売形態icon、SWのinstall/activate/fetchは今回変更しない。SWのCORE追加4件は既存ローカル差分。

## 検証

- 全182テスト成功。ブラウザー4本（sales-state、tea-ui、card-ui、research-request）成功。
- queued/already_queued、disabled/conflict/error/invalid_version/reference_mismatch/通信失敗、再試行、確認前/キャンセル0POST、20連打1POST、T146/T1620のB01/C01個別依頼、Versionなし/重複無効、XSS無実行、DOM名称改変無効、確認後のMaster識別値変化で送信停止を検証。
- 768件保存snapshotによる既存検索/filter回帰：migration OFFの759/768/3を維持。これは過去snapshotのUI試験であり、現在のMaster件数ではない。
- 本番相当オリジン `https://lecirquemagique.github.io`、ネットワーク制限外のChromeから、無効VersionKey＋dryRun=trueのみでtext/plain transportを確認。HTTP200、JSON `ok:false/status:invalid_version/reason:not_found/writePerformed:false` を読み取り、OPTIONSなし。実銘柄のqueued登録は試験していない。
- 証跡 `logs/complete-card-ui-20261018/plain-cors-dry-run.json`、本番保存ソース読取、confirm-390.png / confirm-1280.png。初回application/json試験は制限環境下でfetch失敗。ユーザーはその後text/plain形式を明示指定。

停止：ローカル実装のみ。Git commit/push、PWA公開、GAS保存/deployment、Sheets/Review/Master/実キュー登録は未実施。
