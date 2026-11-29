# 「連携仕様」タブ契約

既存ブックに新規GRIDタブ「連携仕様」を将来追加する。既存タブ・Master列・行・入力規則は変更しない。sheetIdは作成時にAPIから取得し、推測しない。同名タブが既にあれば停止して所有者と内容を確認する。既存タブへの上書きは禁止。

## セル設計

A1:C23。A1=key、B1=value、C1=description。A2:A23は契約キー22個、B列は全てtextとして保存、C列は説明。JSON templateのrowsがセル位置の正本。Bの番号・日時・SHAを数値や数式に変換しない。freeze row1、filterは任意。A:Cを保護し、承認済み管理者だけ編集可能にする案。taskは閲覧権限のみで十分。

|key|値／条件|
|---|---|
|registry_schema_version|1。registry形式の互換版|
|spec_version|mf-prod-v98-20261129.1（承認済み公開版）|
|runtime_commit|アプリ稼働commitの完全40桁SHA|
|gas_version|稼働版98をtext保存|
|spec_commit|共有仕様を含む実在する完全SHA。再利用用templateでは空欄|
|spec_url|上記SHA固定のGitHub blob README URL。mainリンクは不可|
|bundle_url|同SHA固定のproduction-baseline.json。master-headers.jsonも同dir／同SHAから取得|
|spec_digest|baselineとheadersのcanonical bundle SHA-256|
|updated_at_utc|registry内容更新日時、UTC ISO8601|
|effective_at_utc|承認・配備後に本番仕様として有効にした日時|
|last_verified_at_utc|公開JSON／registry／稼働版を照合した日時|
|approval_status|pending / approved。未承認はpending|
|approved_by|実際の承認者識別子。fixtureやCodexの推測値を使わない|
|approved_at_utc|実際の承認日時|
|deployment_status|draft / published / verified。取得read-backまでverifiedにしない|
|sheet_registry_status|pending / verified。tab read-backを終えるまでpending|
|consumer_major|固定参照手順が対応するmajor=1|
|master_header_digest|master-headers.json単体のcanonical SHA-256|
|images_policy|pwa_explicit_only|
|legacy_policy|preserve_unlisted|
|sales_policy|independent|
|write_policy|human_approval_required|

本番稼働版と共有基盤の公開状態は別。v98が稼働中でも、新設registryが未公開ならdeployment_status=draft。公開後の最終状態はapproval_status=approved、deployment_status=verified、sheet_registry_status=verified。

安全要約は上記4キーとREADMEの規則を合わせて読む。summaryだけで新分類を確定しない。JSON templateはdraftのためvalidatorの運用ゲートを通過しない。spec_commit／URL／承認欄を埋めただけでも実読確認なしに有効化しない。

## 更新・承認フロー

1. Codexが次期仕様／実装を開発する。開発branchの版をこの本番tabへ載せない。
2. 関係テスト・差分・既存データ互換性を確認し、人間が実装と適用範囲を承認。
3. 承認された限定差分を本番配備、実ソース・API・Master schema・PWA commitをread-back。
4. GitHub共通仕様を実際の稼働結果へ更新。新spec_version・日時・根拠を記録。共有文書の公開承認は稼働コードの承認と区別する。
5. 公開仕様のcommit固定URLを取得。bundleの承認・publicationを実際に合わせ、digest計算後commitし、公開read-backする。spec_commitを自分自身のJSONへ埋めないため循環しない。
6. Sheets更新の別承認後、22キーを1回の限定batchで更新。最終verified状態を部分更新の途中で見せない。直後にA1:C23を再読しdigest・SHA・承認・版を確認。read-back失敗時は仕様未確認として扱い、推測で完了にしない。
7. 次回taskが毎朝最初にtabを読む。使用版を報告し、固定手順のmajorが非互換なら更新保留。promptを自動で書き換えない。

破壊的変更では旧契約を残し、consumerの人間承認・設定変更まで新majorを有効化しない。コード配備とregistry更新の間に不整合があればデータ更新を保留する。ニュースは継続。

## 権限と信頼

GitHub既存仕様は現Codex接続から取得できる。task実行主体にも対象repoへのread接続、または検証済み公開URL取得経路が必要。公開済みの本固定commitから取得する。

当該Sheetsは現Codex接続でmetadata、Master A1:CM1、queue A1:S1、データ辞書A1:B4を読めた。tab作成とそのread-backはGitHub公開後に実施し、live registryの状態で確認する。taskの保存promptがブックURLを持つことは、予定実行時の接続権限の証明ではない。

taskの編集権限は不要。仕様digestは改ざん・不一致検出用であり署名や承認権限の代替ではない。承認は保護されたregistryの許可された編集者と人間承認記録に依存する。tokenや個人データ、GAS秘密値をtabや公開仕様に記録しない。
