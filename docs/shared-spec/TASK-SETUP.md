# ChatGPT「Mariage公式情報巡回」への固定参照手順案

これは設定用テキスト案。タスクの保存promptを変更・実行していない。既存のニュース重点方針、毎日07:00 Asia/Tokyo、exact_schedule、有効状態、既存の公式巡回先を維持し、ユーザーが別途反映する。

task ID: 6a8df1300f9881918b9f4d262f056398（ユーザー確認情報）。共有リンクから接続認証を移せるとは扱わない。

## 追加する手順

1. 毎回、ニュース調査の前にブック https://docs.google.com/spreadsheets/d/1QPMtFh4-FpeHuhA9ymYVJfwiXiNZhXUcNjgf0lrFO-0/edit の「連携仕様」A1:C23をreadする。ローカルファイルやProject添付を共有仕様の代替としない。必要なGoogle Sheets接続がなければ仕様未確認とする。
2. registry_schema_versionとconsumer_major=1を確認。承認状態approved、承認者・承認日時、有効日時、配備verifiedを確認。空欄、重複key、未承認、取得不能は仕様未確認。
3. spec_commit固定URLのREADME、production-baseline.json、master-headers.jsonを取得。同じ完全SHAの版を使う。mainや検索snippet、以前の会話の記憶で代用しない。
4. spec_version、runtime_commit、GAS版、digest、header digestを照合する。digestは文書に書かれた値を写すだけでなく、取得JSONからcanonical SHA-256を計算する。実行環境が計算できなければ「digest未検証」と明示して更新を保留する。検証したふりをしない。
5. 使用版・稼働版が現在の承認済み情報と一致することを確認。runtime_commit/GAS版を別途確認できなければその項目は未検証とし、厳密な照合を成功扱いしない。task自身がGASの管理画面や秘密値を読む必要はなく、事前に承認されたread-onlyリリース情報を使う経路を設定する。
6. 共有仕様の取得・版・digest・承認・稼働版確認に失敗したらMaster変更をしない。**ニュース巡回、新商品候補の調査・報告は継続**し、仕様未確認の項目を添える。候補報告を既存Masterへの登録と混同しない。
7. 一致した場合も、共有契約そのものをMaster更新許可としない。個別根拠・人間承認・既存の許可された反映経路がない変更は候補報告に留める。旧未掲載は保持、掲載と販売状態は独立、未知REFのVersion捏造禁止、画像job作成禁止。

## 毎回の報告項目

取得結果（verified / unverified）、取得日時JST、spec_version、runtime_commit、spec_commit、GAS版、宣言digest、計算digest、header digest、承認／配備状態、読取URL、未確認理由、Master変更0を報告する。取得不能な値を過去値で埋めず「未取得」とする。

人間承認後の別工程で、task実行環境の接続権限とdigest計算手段を確認し、実際の予定実行出力で一意な版とdigestを確認する。それまでは「予定実行から参照可能」と宣言しない。
