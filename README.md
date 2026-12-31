# sikumilab-tests ｜ シクミラボの検証室

小さな実験をフォルダごとに分けて管理します。各アプリの画像、アイコン、設定、オフラインキャッシュはそれぞれのフォルダ内で完結します。

| 検証 | 目的 | 資料 |
| --- | --- | --- |
| [猫の仕様書](https://gerupon-lgtm.github.io/sikumilab-tests/neko-spec/?v=0.4.1) | もなかの透視図で、各部位の珍機能と個体情報を読む試作。本編のデータは使用しません。 | [仕様図](neko-spec/) |
| [それ、もなかの。](https://gerupon-lgtm.github.io/sikumilab-tests/neko-karuta/?v=0.11.1) | 猫あるあるカルタの試作。難易度３段階、全48種類から９枚を抽選、最後の１枚の早取り、読み札の文字表示と日本語の読み上げ。前足で札を引き寄せる。「猫の特権」とお手つきの結果を札と盤面下に表示。BGM「お手つき御免」は読み上げ中に龍笛を抑える。お手つきで持ち札を渡す動きと、決着時のもなかのしぐさ、本編共通の勝敗ジングル。音は初期オンで消音対応、本編の記録には影響しない | 本編の prototype/build.py --karuta で生成 |
| [読み札の試聴室](https://gerupon-lgtm.github.io/sikumilab-tests/neko-karuta/listen/?v=1.2.1) | 初期設定は速度90％、BGM −6 dB。カルタの音声確認はこの固定URLに集約。全48枚を頭文字から試聴し、読み上げの速さとBGMの音量を比較する。 | VOICEVOX:九州そら |
| [猫と下僕とラリーと](https://gerupon-lgtm.github.io/sikumilab-tests/neko-rally/?v=0.81.0) | ３点先取、打ち分け練習、BGM「猫のMy剣」 | 本編の prototype/build.py --rally で生成 |
| [ネズミ争奪戦「下僕、そこ！」](https://gerupon-lgtm.github.io/sikumilab-tests/mouse-race/?v=0.84.0) | 難易度３段階、先取りと猫の審議 | 本編の prototype/build.py --race で生成 |
| [なでなで日和](https://gerupon-lgtm.github.io/sikumilab-tests/purr-touch/?v=1.0.0) | 自分の猫の写真をなでる。拡大率・位置を調整でき、写真と名前はブラウザに保存。音色と振動の比較にも対応 | [独自ドメイン](https://nade.sikumilab.com/) ／ [説明と検証手順](purr-touch/README.md) |
| [ねこぱんち道場](https://gerupon-lgtm.github.io/sikumilab-tests/?v=0.10.2#neko-punch) | 開始画面で5秒待つと効果音だけのデモ。試合中に10秒間手を出さないと猫が立ち去る。本番の対戦曲は「一撃必敗」。早すぎるグー、フェイント、回避、幸福度と満足度を試す | [説明と検証手順](neko-punch/README.md) |
| [下僕の日常　猫と暮らす日々](https://gerupon-lgtm.github.io/sikumilab-tests/cat-days/?v=0.139.1) | 就寝前の確認、休日の朝と趣味の続き、猫とのNYAIN、SNS・NYASAの通知、お迎えの日のスマホ、土日祝のある勤務表、来客を見た猫の反応、今日のお世話と飼い主カード、初めての遊び方、食後のカルタと猫からの勝負の誘い、６種類の住まいと引っ越し、転勤、キャリーへの誘い方、場面別のBGM、窓辺の猫とひとり遊び、食事と追加のごはん、掃除前と用を足した後を含むフレーメン反応と出現率設定、猫じゃらしの引っ張り合い、鼻チョン、ゴロゴロ、扉と箱、抱っこ、猫吸い、台所とお風呂、夜中の大運動会、20マスの押印、掃除と膝乗り、ソファの爪とぎと爪痕、道場、「猫と下僕とラリーと」、撮影、日別・種類別の日記、あるある図鑑の登録通知と収集数 | [試し方](cat-days/README.md) ／ [検証メニュー](https://gerupon-lgtm.github.io/sikumilab-tests/cat-days/?v=0.139.1#lab) ／ [イベント確認を開く](https://gerupon-lgtm.github.io/sikumilab-tests/cat-days/?v=0.139.1#events) |

## 構成

- 各アプリは固有のフォルダを使い、相対パスで配信します。
- ホーム画面の開始位置、Service Worker の適用範囲、キャッシュ名、設定の保存先は検証ごとに分けます。
- 更新時は画面のバージョン、静的ファイルのクエリ文字列、Service Worker のバージョンを同時に変更します。
- 開発は `main`、GitHub Pages の公開元は `gh-pages` ブランチのルートです。動作確認後に `gh-pages` を検証済みのコミットへ進めます。公開対象に認証情報や利用者の録音は含めません。

## ローカル確認

リポジトリ直下で `python3 -m http.server 8000 --bind 127.0.0.1` を実行し、同じ端末のブラウザで http://127.0.0.1:8000/purr-touch/ を開きます。

音声と振動パターン、キャッシュ更新用のバージョンの確認は `node tests/purr-touch.cjs` で実行できます。
道場は `node tests/neko-punch.cjs` で操作と保存、版番号を確認できます。

「下僕の日常」の開発用チェックは検証室トップの末尾にあります。[成長を見比べる](cat-days/?v=0.139.1&morning=home&sample=spec) ／ [手帳と買い物の試遊](cat-days/?v=0.139.1&morning=home&sample=journal) ／ [朝７時の試遊](tests/cat-days-morning.html) ／ [画面配置の確認](tests/cat-days-layout.html)
