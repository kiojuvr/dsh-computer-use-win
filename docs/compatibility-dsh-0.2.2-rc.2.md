# DeepSeek Harness 0.2.2-rc.2 互換性調査

## upstream v0.5.7 統合後の再検証

以下の初回調査の後、upstream v0.5.7（`e136fcb`）までを統合した。

- 日本語 UI・主 README・NFKC 検索・日本語フォントを維持。新しい設定、進捗オーバーレイと AI 要約も日本語化した。
- upstream の統合テストには `effectiveConfig`、バッチ API、公式 executor 対応が含まれていたため、初回調査でのテスト変更はそちらに統合した。
- bridge の peer 範囲に `|| >=0.2.2-rc.2` を追加し、初回調査で発見した prerelease 判定の問題を修正した。
- Windows PowerShell 5.1 / PowerShell 7 でそれぞれ全 **55 スイート PASS**（日本語回帰 1 スイート + upstream 54 スイート）。
- Electron 設定画面テストで、snapshot 公開後の React 描画・effect より先に次の操作を送ってしまう競合を確認。描画待ちと操作の分離、言語切替後の反映待ちを追加した。修正後は単独の連続実行および PowerShell 7 の全スイート再実行が成功。
- `npm pack --dry-run` で新モジュールと日本語関連ファイルの梱包を確認。
- DSH 0.2.2-rc.2 の実パッケージで、クライアント検出、設定・動的ツール切替、Loader wrapper 経由の浮窗設定保存・再試行・終了時 cleanup が PASS。
- 同版の実 ConversationNodeAssembler による会話再生（途中から読込み→過去の読込み→ライブ更新など 3 シナリオ）も PASS。
- ツール数は全 26・Lite 12 に更新。以下の 25・Lite 11 や 44 スイートという数値は統合前の結果。
- Desktop 全体でモデルに操作させる E2E は引き続き未実施。

## 初回調査（統合前）

## 結論

対象: dsh-computer-use-win 0.6.0。

- **検証した実行時連携は互換**。プラグイン本体（`mcp/`）の変更なしで、公式 MCP bridge、設定サービス、クライアント検出との統合テストが成功した。
- **依存関係の宣言には問題がある**。現在の `peerDependencies` は npm の通常の semver 判定では bridge `0.2.2-rc.2` を許容しない。したがって、インストールまで含む無条件の互換性は保証できない。
- Desktop 全体でモデルに操作させる E2E は未実施。以下は隔離した実パッケージでの統合検証と既存の Windows 回帰テストの結果である。

## 検証環境

既存ユーザープロファイルを変更せず、Windows の一時ディレクトリに npm 公開パッケージを導入した。依存パッケージの install scripts は無効化した。

| 項目 | バージョン |
| --- | --- |
| Node.js | 24.21.0（ローカル DSH runtime 同梱） |
| DSH / MCP bridge / tools / settings | 0.2.2-rc.2 |
| Cordis | 4.1.0 |
| Schemastery | 3.19.0 |
| Cosmokit | 1.9.0 |

調査時点では npm の `next` が `0.2.2-rc.2`、`latest` は `0.2.2-rc.1` だった。検証には `@deepseek-ai/dsh@0.2.2-rc.2` を明示した。

DSH 本体の engines は **Node.js >=24.9.0**。本プラグイン単体の Node.js >=22 という条件とは別であり、DSH を Node.js 22 で動かせることを意味しない。

## 確認結果

### 実ホストパッケージとの統合

`test/host-client-discovery.mjs <隔離先のnode_modules>`: **PASS**。

- `cordis.patch.yml` の package-only エントリからクライアントを検出。
- locale / settings のクライアント依存を解決。
- 実 Cordis のサービス注入チェック、実 SlotCore による設定ページ・会話行の登録。
- 25 ツール × 2 名前形式の tool view 登録。

`test/host-settings-integration.mjs <隔離先のnode_modules>`: **PASS**。

- 公式 bridge 経由で 25 ツールを登録。
- volatile 設定、保存、ライブ設定ファイルへの反映、ロック中の書込み再試行。
- ショートカットの検証・解除、表示設定、ブラウザ設定。
- Custom / Lite / Full / Lazy 切替、空選択、不正ツールの拒否。
- Lazy の enable / disable / reset による動的登録と worker 再起動時の復元。
- 新しい native executor のバッチ実行 API 経由で管理ツールを呼出し。

設定サービスと bridge は実パッケージを使用したが、設定ファイルの編集部分は隔離 fixture の editor である。Desktop の実プロファイル編集・描画そのものの E2E ではない。

### Windows 回帰

`test/run-tests.mjs` の全 **44 スイート PASS**。最初の呼出しが実行時間上限に達したため、完了済み39スイートの結果を確認し、残り5スイートを別実行して完了した。

MCP roundtrip、設定カード、schema、activity/停止、Node/Electron 起動、PowerShell backend、WinForms/Chromium/Firefox UIA、ブラウザ接続・プロファイルライフサイクルなどを含む。これらはプラグインの回帰検証であり、全スイートが新版 DSH をロードするわけではない。

## 発見した問題と対応候補

### 1. prerelease の peer 範囲（配布メタデータ）

`package.json` と `package-lock.json` のルートにある現在の範囲:

```text
>=0.1.0-rc.2 || >=0.2.0-rc.2
```

npm が使用する semver の通常判定では、範囲内に同じ major/minor/patch の prerelease comparator がないため、`0.2.2-rc.2` は除外される。optional peer でも、インストール済み peer のバージョン適合性が不要になるわけではない。導入方法によって依存解決警告・競合の原因になり得る（実際の全インストール経路での再現までは未検証）。

対応候補は、両ファイルの範囲に `|| >=0.2.2-rc.2` を追加すること。この調査では配布メタデータは変更していない。将来の別 patch の prerelease まで自動で許容する変更ではない。

### 2. 統合テストが旧ホスト API を使用（修正済み）

`test/host-settings-integration.mjs` のみを更新した。

- Cordis 4.1 の `effectiveConfig` に保持される解決済み参照を使う（旧ホストは `config` にフォールバック）。
- `tools.setExecutor` を持つホストでは公式 native executor をマウントし、新しいバッチ API で呼び出す。

最初の失敗はこの fixture の旧 API 使用によるもので、プラグイン本体の失敗ではなかった。

## 残る検証範囲

- Desktop 0.2.2-rc.2 の実画面での設定保存・再起動、およびモデルを含む操作 E2E。
- 新版ホスト上での物理 Esc / DSH 停止ボタンの一連の操作。既存の停止回帰テストは成功しているが、新版 Desktop 全体との結合確認とは区別する。
- `mcp/activity.mjs` は非公開の `agent.phase` に依存している。0.2.2-rc.2 の agent-loop 実装にも `phase.kind === 'running'` と `phase.turn` は残っており、今回の破壊的変更は見当たらないが、将来の更新に対する注意点。
