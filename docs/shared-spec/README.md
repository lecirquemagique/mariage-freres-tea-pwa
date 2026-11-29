# MARIAGE FRÈRES 共通本番仕様

本書は2026-11-29に確認した稼働仕様の承認済み集約版。検索・香味・カード・受付結果表示のPWA UI公開版を記録する。GAS v98と既存業務規則は変更しない。Sheets配備状態は同ブックの「連携仕様」タブで確認する。ChatGPT予定実行からの参照は未検証。

## 本番版と共有仕様版を分ける

|項目|確認値／状態|
|---|---|
|集約仕様版|mf-prod-v98-20261129.2|
|稼働コードcommit|a0f61d47bda7775a733633c18f63551c64e8e281|
|稼働GAS|v98、既存deployment URLを維持|
|確認日時|2026-11-29T12:49:04.733Z|
|共有仕様自体の承認|approved（ユーザーの公開指示）|
|共有仕様自体の公開|published（本固定commitの文書）|
|Sheets連携仕様|本固定commit公開・read-back後に更新。最新状態はlive registry参照|
|ChatGPT予定実行での読取|未検証|

`runtime_commit`はアプリ本番コード、`spec_commit`は本書と契約JSONを公開したcommitであり、同一とは限らない。後者は本書を実際に取得した固定commitで確認し、Sheets側に保持する。ローカルの整理commitや未commitのUI変更を本番として記載しない。GitHub mainの既存文書には公開準備当時の状態記述も残るため、文書の表題だけで配備状態を決めない。

## 構成と正本

- production-baseline.json: 確認済み業務規則、稼働版、出典、開発除外、共有成果物の状態。
- master-headers.json: 2026-11-29にSheetsから実読した91列と既存調査キュー19列。master-columns.mdで位置と意味の確認範囲を示す。
- sheets-registry.template.json: 将来の「連携仕様」A1:C23へ入れるtext値の案。空欄は未確定事項であり承認を捏造しない。
- SHEETS.md: タブ／権限／承認／更新の設計。
- TASK-SETUP.md: ユーザーが後で反映する固定参照手順案。今回タスクへ設定しない。
- VERIFICATION.md: digest・参照試験・公開順序・rollback。
- CHANGELOG.md: 共有契約の変更履歴。商品データの変更履歴とは別。

機械検証の正本bundleは `{baseline:<production-baseline.json>,headers:<master-headers.json>}`。SHA-256対象はUTF-8 canonical JSON（全object keyを再帰sort、配列順序を保持、空白なし）。説明Markdownはこのbundleを説明する。説明だけで業務規則や承認を追加しない。矛盾があれば保留・修正する。normative bundleの変更には仕様版更新と再承認が必要。

## Master列

正本ブックID: `1QPMtFh4-FpeHuhA9ymYVJfwiXiNZhXUcNjgf0lrFO-0`。対象「銘柄マスター」sheetId=1747235422、ヘッダーA1:CM1、現在91列。808は現在のグリッド行数であり銘柄件数ではない。

重要列: A VersionKey、B Tリファレンス番号、S 現行ステータス、X 茶種タグ、CI Primary Reference、CJ 公式掲載状態、CK 公式未掲載確認開始日、CL 販売状態根拠／出典、CM 公式掲載根拠／出典。販売根拠と掲載根拠を兼用しない。画像、香味、茶種、URL、識別子の既存値をこの共有基盤で正規化しない。

## 公式掲載状態

|分類|現行条件|
|---|---|
|未確認|調査範囲・取得・同一性を十分確認できない|
|掲載中|JP/FR/ENいずれかで同一商品の現行公式商品ページを確認。市場を根拠に記録|
|公式掲載なし|必要な対象市場調査を完了し、現行ページと同一商品の過去掲載の双方がないことを確認|
|公式掲載終了|同一Versionの過去公式掲載資料があり、現行旧URL・移転先調査で掲載を確認できない|

否定2分類はJP/FR/ENの検索・カタログ・商品ページ・移転先・別REF確認、同一性と過去掲載の証拠を持つ人間確認候補。単発404、403、timeout、検索結果欠落で確定しない。根拠に日時、市場、検索REF／語、URLと結果、同一性、過去資料の日付を残す。個別承認なしにMasterへ書かない。

旧値「未掲載」は読み取り・表示をそのまま維持し、否定2分類へ変換しない。旧「掲載未確認」・未知値の表示fallbackは未確認だが保存値を変更しない。T2215-B01／T935-B01は十分な根拠が揃うまで未確認維持。

掲載状態と販売状態は独立。掲載終了から終売を推測して上書きしない。「終売推定」は複数市場・季節／限定／休止／URL／REF変更を検討した根拠付き確認候補。「終売確定」は対象を特定するメーカー販売終了通知など直接資料が必要。CL販売根拠をCM掲載根拠で上書きしない。

## 茶種12分類

黒茶、青茶、緑茶、白茶、黄茶、後発酵茶、プーアル茶、抹茶、ルイボス、ティザン、マテ、インフュージョン。

正規保存は読点「、」区切り。`,` `;` `／` `|` 改行は既存読取互換。中黒「・」は区切りにしない。既存alias処理を使い、未知語や「熟成茶」を勝手に語彙へ追加しない。未知値を既知語fallbackで隠さず、人間確認へ回す。既存データ全体の自動修正は行わない。管理audit writerの追加guardはローカル確定済みでも本番未適用であり、全writerへ適用済みとは記載しない。

## VersionKey／Primary Reference

更新対象は一意な既存VersionKeyを完全一致で確認し、PrimaryとT参照の整合、候補作成時の旧値、承認内容を検証する。Versionを推測しない。exact Primaryが既存ならそれを優先。数字部分から親Tを推測しない。同名だけで統合しない。

hybrid prefixはTFG/TJC/TA/TB/TC/TE/TF/TP/TJ。公式資料による親子根拠が必要。TFBFは別方針の独立対象。S/V/Nなどの文字suffixを落とさない。複数Versionの対象をREFだけで決めない。

## 調査キュー・画像とニュースの責任分界

既存PWAの「情報を補完」は `requestResearch` / `complete_card`、source=PWA。既存VersionKey一意・Primary/T一致・既存キュースキーマをサーバー検証し、未完了依頼は重複登録しない。completed後の再受付はAsia/Tokyo暦の1周年を使う現サーバーポリシーで判断し、検証不能な履歴を迂回しない。ブラウザ時刻や巡回側判断で制限を回避しない。

受付は調査キューと、分離された必要時の画像intent受付を扱い、Master/Reviewへの商品変更をしない。未知REFをREF-B01等に偽装してこのAPIへ入れない。ニュース／新商品候補の報告は候補として残す。今回新たなキューAPIやMaster反映経路を追加しない。

画像はPWAで明示依頼された銘柄のみを既存image intent／画像workerが処理する。ニュース巡回は画像jobを作成・claim・回収しない。画像BAT、worker、scope、receipt契約を変更しない。全REF Collectorも今回の共有契約の対象外。

## 承認・失敗時

共有仕様の取得／版／digest／承認／配備に不整合があれば、Master変更は保留する。**ニュース巡回と新商品候補報告は継続**し、仕様未確認の理由を報告する。仕様の検証成功もMaster書込の許可ではない。既存の個別根拠・人間承認・許可されたapply／read-backを別途満たす必要がある。

このローカルvalidatorは `masterWriteAllowed:false` を常に返し、更新・fetch・prompt操作機能を持たない。

## 出典

公開commit固定の [掲載分類仕様](https://github.com/lecirquemagique/mariage-freres-tea-pwa/blob/a0f61d47bda7775a733633c18f63551c64e8e281/backend/official-listing-classification.md)、[茶種仕様](https://github.com/lecirquemagique/mariage-freres-tea-pwa/blob/a0f61d47bda7775a733633c18f63551c64e8e281/backend/tea-type-phase1.md)、同commitのmf-image-collector.gs／official-listing.gs／research-request.js、2026-11-29のMasterヘッダー実読、GAS v98の9source read-back。履歴文書の古い配備予定を現在状態の証明には使わない。
