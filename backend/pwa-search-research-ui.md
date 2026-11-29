# 検索・香味とカードの接続：ローカル整理（2026-11-29）

既存draftの検索欄・表示範囲radio・香味chipsを完成させる。新規の画面再設計は行わず、本番未公開。

検索はPhase 1でcommit済みのMFTeaSearchを使用。REF、Primary、VersionKey、公式名・黒い本名・カタカナ、既存タグ、説明を対象に、スペース間AND／同義語内OR。複数Versionを集約せず行単位で保持し、VersionKey検索で個別に絞れる。既存の買い物／全件／過去scopeはMFSalesStateの判定を維持する。

香味は既存MFAromaFilterの明示14辞書を使い、親分類に属する行の候補和集合と辞書の積集合から詳細を表示。選択条件はAND。茶種12分類とは別の辞書・parserで、共通splitへ混ぜない。未知の大分類は読取・検索を保持し、辞書にない詳細を既知カテゴリへ推測登録しない。未知の原値はMasterから変更しない。

「情報を補完」は旧previewイベントではなく、確認dialog後にMFResearchRequest.sendで既存v98受付へ送る。キャンセル／EscapeではPOSTしない。情報／画像の受付結果を独立して表示する。対象変更時は再確認し、拒否・通信失敗の文字列を安全に表示する。

単体試験に加え、tea-ui/card-ui/complete-card/ui-intake-feedback/official-listing等のブラウザfixtureで確認する。実Master write／実画像jobは0。

## 以下は過去の設計・実装記録（現在の契約は上記を優先）

# PWA検索・カード・調査依頼接続案（2026-10-11）

今回の範囲はローカルUIのみ。Master/GAS/Collector/スケジューラーは変更しない。migration OFF、sales-state.jsの判定も維持。

## 変更前 → 変更後

- 空白除去した全文部分一致 → スペース区切りAND検索。語ごとに辞書内の同義語をOR展開。既存のREF・各名称・茶種・産地・香味・時間帯・説明列を保持。ミルク推奨の真値は「ミルク」でも検索可能。
- 常時展開フィルター＋末尾select → 検索直下に3分割ラジオボタン、既存フィルターは「条件で絞り込む」に収納。ラジオはキーボードの矢印でも選択可能。
- 未接続だったrenderDetailChips → 詳細香味タグの折りたたみへ接続。大分類変更時は選択不能な詳細タグを解除、リセットで全解除。
- 画像先頭のカード → REF・販売/掲載状態・名称・カタカナ・画像・説明・アクション。不足情報は項目数を表示し、展開時のみ内訳を表示。
- 内部値の複数バッジ → 一つの販売/掲載表示（必要なら旧版を併記）。「掲載中」だけで販売中と推定せず、販売終了を終売確定に変換しない。

辞書はtea-search.jsのsynonymsに1概念1配列。大文字小文字・全半角・欧文アクセントを正規化。文章理解や否定表現の解析ではなく、検索語の部分一致方式。カカオとチョコレート等は今回指定の検索上の同義語であり、Masterの原料・タグを改変しない。

## 公式リンクと情報不足

入力済みの商品URLだけを使用し、新規URL生成なし。http/httpsの公式2ドメイン・サブドメインに限定。javascript等・外部ドメイン・旧データの画像直URLは商品ボタンにしない。target=_blank、rel=noopener noreferrer。

不足判定は公式URL・現在公式説明・茶葉画像URL・水色画像URL。黒い本説明を表示できても現在公式説明の不足は残る。画像の実ネットワーク到達性までは判定しない。

## 現在の調査ボタン

イベント名 `mf:research-request-preview` をwindowへ発行するだけ。fetch/POST/JSONP送信、永続化、キュー追加なし。「プレビューを作成しました。まだ送信していません。」を表示。
対象はVersionKey完全一致が1行の場合のみ。キーなし・重複はボタン無効。Primaryから推測しない。

```json
{
  "schema_version": 1,
  "VersionKey": "T8307-C01",
  "Primary Reference": "T8307",
  "Tリファレンス番号": "T8307",
  "display_name": "BLANC JASMIN",
  "request_type": "tea_information_review",
  "requested_at": "2026-10-11T00:00:00.000Z",
  "missing_fields": ["現在公式説明なし"],
  "source": "pwa",
  "dry_run": true
}
```

requested_atはUTC ISO8601。Primary/T番号欠落は空欄として保持しVersionKeyから補完しない。表示名と不足情報は依頼時の参考スナップショットであり更新指示ではない。

## 次段階：調査キューAPI案（未実装）

1. 書込みを伴うためGET/JSONPには接続せず、認証されたPOST `action=requestTeaResearch` を設計する。現PWAはJSONP読取りのため、ブラウザーの送信・応答読取りとGASの配信方式は次段階で実環境検証が必要。
2. 上記payloadにrequest_id（クライアント生成UUID）を追加。サーバー側受信時刻received_atを別記録。dry_run=trueの入力はキューへ書かない。
3. サーバーがMasterを再読しVersionKeyで一意解決。Primary/T番号が送信値と違う場合・不在・重複は拒否し、Primaryのみで別Versionへ振り替えない。名称変更は競合として画面に返し、再確認する。
4. request_idで冪等化。同じVersionKey＋request_typeの待機中依頼は既存queue_idを返し重複登録しない。状態はpending / running / completed / needs_review / failedを候補とする。
5. 応答例は `{ok:true,request_id,queue_id,status:"pending",accepted_at}`。失敗はVERSION_NOT_FOUND / AMBIGUOUS_VERSION / TARGET_CHANGED / INVALID_REQUEST等の機械可読コード。画面はサーバー受領成功後だけ「依頼済み」とする。
6. queueにはtarget VersionKeyを保存し、スケジューラー・Collectorにも保持。調査依頼自体はMaster更新承認ではなく、曖昧な結果はReviewへ。Collectorの複数Version fail-closedを維持。

認証方式・CORS/送信経路・キュー既存列へのマッピング・実行頻度は後続の接続作業で確定。今回は接続も実writeも行わない。

## 検証

Node既存/追加テスト、Chromeの既存販売状態テスト、新UIテストを使用。全ブラウザー通信はローカルfixtureに差し替え、外部書込みなし。768件snapshotもあれば仮想表示して759/768/3を確認。詳細ログ・画像はlogs/pwa-ui-20261011/（commit対象外）。

結果（2026-10-12最終確認）：Node101/101成功。Chrome既存・新UIの2スイート成功。390px/1280pxで横はみ出し・JS例外なし。指定7検索＋T番号・名称・茶種・産地・香味・時間帯・ミルク併用・リセット確認。768件保存snapshotで買い物759／すべて768／過去3、ヴァニラ4表記すべて40件。調査ボタンは別Versionごとに正しいpayload、送信リクエスト0（スクロール時の既存画像遅延読込みは別扱い）。全JSおよびHTML内JS構文、git diff --check成功。画像通信はテストで差し替えているためスクリーンショットの読込み失敗表示は本番画像の状態判定ではない。

今回の変更：index.html、tea-search.js、tea-card.js、service-worker.js、tests/tea-search.test.js、tests/tea-ui.browser.cjs、tests/sales-state.test.js、tests/sales-state.browser.cjs、本資料。service workerは新2モジュールのローカルキャッシュ定義とversion更新のみ。本番配信は未実施。既存のbackend/mf-image-collector.gs未commit差分は触っていない。
