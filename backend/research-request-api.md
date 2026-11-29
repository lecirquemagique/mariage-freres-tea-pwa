# カード調査受付：現行v98契約とローカル表示整理（2026-11-29）

本番契約は共有仕様 mf-prod-v98-20261129.1／GAS v98。今回変更するのはresearch-request.jsの結果表示だけで、送信形式・operationId・receipt検証・重複／1周年ポリシー・GAS routingを変えない。ローカルcommitのみで本番未反映。

送信先は既存GAS_API_URL、action=requestResearch、requestType=complete_card。既存のexact VersionKeyとPrimary/Tを送り、missing_fieldsやsourceをクライアントで捏造しない。RESEARCH_API_ENABLEDはfalse時だけ停止、RESEARCH_DRY_RUNはtrue時だけpreview。app-config.jsの未commit差分は今回含めない。

情報調査と画像の結果を独立して表示する。queued／already_queued／requeued_after_expiry／recently_completedの情報を保持し、画像のpending／completed／not_needed／deferred／failedを追記する。not_neededは「画像取得は不要」、deferredは既知の理由で「保留」。画像失敗でも情報調査の受付済み結果を消さない。ネット失敗と受付拒否は再試行可能なerrorとして表示し、サーバーの未知文字列やHTMLは出さない。

image job作成条件はPWAの明示依頼のみ。表示修正でMaster／Review／画像queueへ新たなwriteを追加しない。fixtureのPOSTは全てローカルmockで、本番jobは作らない。

試験：tests/research-feedback.test.js、research-image-intake-split.test.js、既存complete-card/recheck試験、ui-intake-feedback.browser.cjs。

## 以下は過去の設計・実装記録（現在の契約は上記を優先）

# カード調査キュー受付（2026-10-12、GAS v82反映済み・PWA未公開）

## fresh readと列案

銘柄指定調査キュー sheetId250424467、grid1000×26。現在A:Lの12見出し、163データ行。completed141/error6/processing1/pending15。Master768件。snapshotはlogs/research-request-20261012/。読み取りのみ。

既存A:Lは request_id / created_at / target_name / target_ref / target_url / status / started_at / completed_at / result_reference / result_name / result_status / message。

追加案M:S（現在空欄）：version_key / primary_reference / tea_reference / request_type / source / requested_at / missing_fields。**M1:S1の7セルのみ追加・再読済み**。既存ヘッダーをそのまま保持。APIは列を生成しない。実送信時に不足していればschema_required、異なる既存列があればconflict。

created_atはサーバー受付時刻、requested_atもサーバー受付時刻（created_atと同一）。name/ref/URLはMasterから確定し、payload値をそのまま転記しない。target_urlは既存URLがあるときだけ。status=pending、request_type=complete_card、source=PWA。missing_fieldsはサーバーが対象Master行から計算したJSON配列。G:Kは空欄。

## API

POST action=requestResearch。本文はJSONをtext/plain;charset=UTF-8で送る。GAS doPostの既存JSONパーサーに専用dispatchを追加。GET受付なし。汎用列/URL/update payloadは拒否。

```json
{"action":"requestResearch","versionKey":"T146-C01","primaryReference":"T146","teaReference":"T146","displayName":"NAMRING HIGH MOUNTAIN","requestType":"complete_card","dryRun":true}
```

応答status：queued / already_queued / dry_run / invalid_version / conflict / invalid_request / invalid_request_type / schema_required / disabled / busy / error。queuedとalready_queuedにはversionKey/requestIdを返す。実書込み可能なのは既存キュー末尾の新1行A:Sだけ。Master・Review・別Sheet・任意セル更新はない。文字列先頭の数式記号は文字としてエスケープ。

VersionKey完全一致が1件だけ必要。Primary/T番号は省略可能だが、非空値が送られた場合は対象行と一致必須。表示名は不一致でも受理し、Master名を使用。VersionKeyが唯一の必須識別子。requestTypeはcomplete_cardのみ。旧requestedAtを受けても採用しない。source/missing_fieldsの持込みは拒否。行順・Primaryだけ・B/C等からの推定はしない。エラー後の応答では書込み開始済みか不確定な場合writePerformed=null、再送は重複照合を行う。

## 重複と既存worker

ScriptLock内でMaster/queue再読→検証→重複照合→末尾書込み→flush。VersionKeyが一致しstatus!=completedなら未完了扱いでalready_queued。error/ambiguous/not_found/未知statusも保守的に未完了とする。completedのみなら再依頼可能。REFだけの既存未完了行が対象REFと一致した場合は対象Versionを推測せずconflict。URLしかない既存行からはVersionを推定しない。

同じGAS内の既存ダイアログ/ブックマーク受付も同じScriptLockで囲み、末尾行確定と旧appendRowの競合を防止。外部ツールの直接編集はScriptLock対象外であり、今回のAPIでは実行しない。

既存getTargetDiscoveryRequestは新request_type/Version指定行をスキップ。既存completionもVersion指定行を拒否。旧workerがPrimaryだけで処理して「既存Masterです」で完了扱いにすることを防ぐ。専用ChatGPT workerの取得/完了API・スケジューラー接続は今回未実装。稼働開始前にこの消費経路の接続が必要。

complete_cardの後続優先順位：公式URL→掲載状態→販売状態→公式名→公式説明→茶種→産地→香味→水出し/アイス/ミルク/テインフリー等→画像不足。欠落列はmissing_fieldsに格納。画像取得は将来Collectorへ。Masterの変更提案はReview経由、受付だけでMaster更新承認にしない。

## PWA

research-request.jsにPOST transport。押下直後受付中・無効化、queued/already_queuedなら「✓ 調査依頼済み」。状態はVersionKey別のMapで再描画後も維持。不整合/通信失敗はカード内に表示し再試行可能。追加入力/確認ダイアログなし。dry_run結果は依頼済みにせず未書込みと明示。

現在RESEARCH_API_ENABLED=false、RESEARCH_DRY_RUN=true。OFF時は従来のプレビューイベントだけ。ONにした場合はRESEARCH_API_URLまたはGAS_API_URLへ送信。GASはScript Property MF_PWA_RESEARCH_WRITE_ENABLED=trueを設定・再読確認済み。既存プロパティは不変。APIにCollector秘密鍵を埋め込まない。これはMasterを書ける汎用APIではなく、検証済みVersionのキュー受付限定。利用者認証/レート制限は今回追加していない。

Google公式仕様：doPostはe.postData.contentsを受け、ContentService応答は別URLへredirectする。fetchはredirect:follow、mode:cors、credentials:omit。no-corsのopaque応答を受付成功と見なさない。
- https://developers.google.com/apps-script/guides/web
- https://developers.google.com/apps-script/guides/content

本番GitHub Pagesオリジンからローカルresearch-request.jsを読込み、実通信で確認済み。text/plain;charset=UTF-8、OPTIONSなし、redirect後JSON応答取得。GET teaDataはHTTP200/ok:true/768件。PWA配信ファイルは変更していない。

## 本番検証結果

- 既存deployment ID: AKfycbx23ug03uCC4LFcShQtVV01gsEIrfjmUR61VUezkLhWs72T_YVbPes8tXCIQUOGLOlWXQ
- v81 → v82。新規deployment作成なし。
- 保存後再読SHA-256: a459cc9ec498c6efcaaf5b937be36fc6f9d2c3bd111c2d78c02138bbb5e6ff10
- v81に受付関連93行だけ追加したdeploy.gsを保存。他GASファイル不変。ローカルの未公開販売状態GAS変更は反映していない。
- キューM1:S1に7見出し。既存163件変更なし。
- T700-B01 / T700 / BREAKFAST EARL GREYをfresh readで単一Versionと確認。
- 初回queued: request_id c3a97d63-d258-4a4a-80fa-c20a98de0def。A165:S165の1行追加、163→164件。
- requested_at=created_at=2026-10-12T14:05:34.821Z、status=pending、source=PWA、request_type=complete_card。
- missing_fieldsは受付時Masterから算出した9項目。既存公式URL・画像URLは不足扱いしていない。
- 再送already_queued、同じrequest ID、writePerformed=false。164件のまま、全キュー値一致。
- Master A1:CL783の全値・数式を前後比較し完全一致。768件不変。
- テスト依頼は削除せずpendingで保持。専用後続worker接続は未実施。
- Node114/114、ブラウザー4本、構文検証、git diff --check成功。実際のdeploy.gsでも受付9テスト成功。
- migration変更、Collector更新ロジック変更、スケジューラー変更、Git commit/push、PWA公開なし。

証跡: logs/research-request-release-20261012/（commit対象外）。dry_runは0セル、新規受付setValues範囲19セル中非空14セル、見出し7セル。既存A:Lの書式・validationを保持。
