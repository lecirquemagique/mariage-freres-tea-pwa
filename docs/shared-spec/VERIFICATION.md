# 検証・導入手順

## 設計時点の読取確認と公開時検証

- GitHub接続: remote mainは8ffaf68069840c176d40b423277a86ff9250e062。commit固定の既存掲載分類仕様を通常のreadツールで取得成功。匿名HTTPやChatGPT予定実行でのread成功を意味しない。
- Sheets接続: metadataと「銘柄マスター」A1:CM1、「銘柄指定調査キュー」A1:S1、「データ辞書」A1:B4を取得成功。既存共有先への現在のCodex接続でのread権限を確認。
- 設計時は新tab／新仕様が未配備。今回の公開ではGitHub固定URLのread-back後に新tabを配備しread-backする。結果はlive registryのlast_verified_at_utcへ記録。
- GAS v98: 2026-11-29のPhase 1 read-only確認で公開API HTTP200/ok、793件、保護対象未確認、履歴9sourceの公開時保存SHA-256一致。source取得／判定に元作業ツリーの未commit本体を使わない。
- 既存データ辞書は10月18日版であり、v98集約仕様の代替にならない。
- ChatGPTの毎朝実行でのSheets／GitHub／digest計算は未検証。ローカルテストではこの実証を代替しない。

## ローカル検証

```
node scripts/shared-spec-contract.cjs
node --test tests/shared-spec-contract.test.js
```

CLIはJSONをreadして検証・digest表示するだけ。API keyやネット接続を使わない。schema／安全規則に反するbundleは非0終了。本bundleは公開指示に基づくapproved/published版。再利用用templateはpending/draftのままであり、それだけでは運用ゲートは通過しない。

ライブラリのevaluateにはbundle、registry、observedを渡す。observedは実際の取得結果と承認済みリリース情報から呼出側が渡す。validator自体はfetchや独立の本番検証を行わない。引数の真偽を暗号的に保証するものではなく、fixture成功をlive成功と報告してはならない。

spec_digestは `SHA256(canonical({baseline,headers}))`。header digestは `SHA256(canonical(headers))`。canonicalは再帰key sort／UTF-8／空白なし、array順序保持。改行・JSON整形・object key順序だけでは変わらない。header順序や承認状態を含むbundle内容が変われば変わる。

spec_commitはregistry側にだけ持ち、bundleへ自分自身のcommitを埋めない。これでcommit→digest→commitの循環を避ける。runtime_commitは機能コードの基準。後の仕様書のみの公開commitとは区別し、公開時は本番実装ファイルがそのruntime基準から変わっていないことを比較する。差異があれば別releaseとして再照合する。

テストでは実行時ソースを `git show <固定runtime SHA>:<path>` から取得する。未commit本体や未公開UIに依存しない。否定fixtureでもnewsContinueとnewProductReportingContinueを維持し、Master／image write許可は与えない。

## 公開・更新手順（承認された範囲で実施）

1. 本契約内容、version、実装／共有公開の承認範囲を人間が確認。承認者と日時を記録。
2. remote main／GAS／Master headerをfresh read。本番仕様が変わっていればローカル案を更新して再試験。
3. 新しい共有仕様のファイルだけを限定commit。公開main起点へ必要差分だけを適用し、27ファイルやUI／画像／Collectorを混ぜない。mainへの文書pushもPages buildを起こし得るため、別途公開承認を得る。
4. bundleのartifact_statusを実際の承認・公開状態へ更新し、digestを再計算して仕様commitを公開。commit固定README／JSON2本を実readし再計算。未公開JSONへpublishedを記したローカル準備中は、まだregistryを有効にしない。
5. Sheetsへの追加承認後、metadata再読、同名不存在を確認して新tabだけ作成。sheetIdを記録し、A1:C23だけへtextを書き、保護・閲覧権限を確認。既存Master／history／queue／validationは変更しない。
6. templateの空欄を実際のspec SHA／固定URL／承認日時／read-back日時で埋め、実読bundle digestと照合してverifiedにする。partialな最終状態を出さない。A1:C23を再読してparseRows／evaluateで検証。
7. ユーザーがChatGPT側へTASK-SETUPの固定参照手順を反映。Google SheetsとGitHubの対象接続・権限、digest計算手段、read-onlyな稼働release確認資料を確認。taskにMaster編集権限を追加しない。
8. 別承認された実行で仕様版／一意digestを報告できることを確認し、その後実際の07:00出力でも確認。取得不能／権限不足／digest計算不能は未検証として記録。タスク実行のためにMasterを試験更新しない。

task実行アクセスが未確認でも本番データ更新を始めない。ニュース／候補報告は継続する。GAS管理権限をtaskへ付与する必要はなく、承認済みread-only release recordを使う。実際のGAS版を独立確認できない場合は、その確認限界を報告する。

## rollback

変更前registryのtext／meta／digestと仕様固定SHAを保存。失敗時は同じ新tab内を旧verified版へ限定復帰しread-backする。初回で旧版がなければpending/draftとして更新判断を止め、ニュースは継続。既存Masterやqueueを巻き戻さない。新tab削除は別承認でありrollbackの必須操作にしない。

仕様文書の問題は旧commit固定版へregistry参照を戻す。業務コードは今回変更しないためGAS/PWAのrollbackは不要。旧仕様に合わない業務releaseを既に配備していた場合は、文書だけを戻して整合したことにせず別途release rollback判断が必要。
