# 検証・導入手順

## 現行の照合基準

通常公開GAS v108。PWAのruntime_commitは 62f2bd88ea4aa2fe06b0b14e031c4916a217a0d8。spec_commitは既存「連携仕様」の固定SHAを読む。週次照合ではmain先端が仕様のみの更新でも、runtime_commitの画面資材と公開Pagesを比較し、通常公開GASの版とbundleを独立照合する。過去の提案ファイルや固定テスト値を現行版に使わない。予定実行の接続権限は未検証。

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
5. 既存の連携仕様の旧値を照合し、承認済みの22キーの値だけを一括更新する。
6. templateの空欄を実際のspec SHA／固定URL／承認日時／read-back日時で埋め、実読bundle digestと照合してverifiedにする。partialな最終状態を出さない。A1:C23を再読してparseRows／evaluateで検証。
7. ユーザーがChatGPT側へTASK-SETUPの固定参照手順を反映。Google SheetsとGitHubの対象接続・権限、digest計算手段、read-onlyな稼働release確認資料を確認。taskにMaster編集権限を追加しない。
8. 別承認された実行で仕様版／一意digestを報告できることを確認し、その後実際の07:00出力でも確認。取得不能／権限不足／digest計算不能は未検証として記録。タスク実行のためにMasterを試験更新しない。

task実行アクセスが未確認でも本番データ更新を始めない。ニュース／候補報告は継続する。GAS管理権限をtaskへ付与する必要はなく、承認済みread-only release recordを使う。実際のGAS版を独立確認できない場合は、その確認限界を報告する。

## rollback

変更前registryのtext／meta／digestと仕様固定SHAを保存。失敗時は同じ新tab内を旧verified版へ限定復帰しread-backする。初回で旧版がなければpending/draftとして更新判断を止め、ニュースは継続。既存Masterやqueueを巻き戻さない。新tab削除は別承認でありrollbackの必須操作にしない。

仕様文書の問題は旧commit固定版へregistry参照を戻す。旧仕様に合わない業務releaseを既に配備していた場合は、文書だけを戻して整合したことにせず別途release rollback判断が必要。

## 2026-12-25の配備確認

通常公開GASの9ソース、公開資材11点、Service Workerのキャッシュ、teaStart・teaData、390pxの直接選択と表示範囲を照合した。Masterの列定義は91列、調査キューの対象列は19列。

## 茶種移行の確認

紅茶はすべて265件、買い物261件。青茶70件。複合10件を維持し、プーアル茶6件と保留10件の紅茶への混入なし。公開資材11点とService Workerを照合した。

## 後発酵茶の確認

通常公開GAS v108、PWA 62f2bd88ea4aa2fe06b0b14e031c4916a217a0d8。プーアル茶6件のうち後発酵の根拠を確認した5件に「後発酵茶」を併記。黒茶・後発酵茶の絞り込みは「後発酵茶」を照合する。T240はプーアル茶のみ。旧「黒茶」10件は確認中と表示し、名称・REFで検索できる。 390px幅で紅茶265件、買い物261件、青茶70件を確認。公開資材11点とService Workerのキャッシュ11件を照合した。

## 銘柄カードの公開確認

通常公開GAS v108、PWA 62f2bd88ea4aa2fe06b0b14e031c4916a217a0d8。銘柄名の下にREF・茶種・販売／掲載状態を表示し、REFを開くとVersionKeyを確認できる。茶葉写真から元画像を開く。両画像がある場合は水色を右下に幅30%で重ね、700px以下は茶葉写真の表示高をPCの同幅比75%にする。説明全文と改行を保持する。 390pxと1440pxで両画像、茶葉のみ、水色のみ、画像なしの4銘柄を確認。T7000の390px幅で茶葉写真は336×136px。公開資材11点とService Workerのキャッシュ11件を照合した。
