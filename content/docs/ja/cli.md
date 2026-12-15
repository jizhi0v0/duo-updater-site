<!-- title: duoコマンド | summary: ターミナルでアプリの一覧表示やアップデートの確認、インストールができます。 | order: 5 -->

`duo`コマンドは、Macアプリと同じアップデートエンジンを使用し、無視する項目とスキップする項目のリストを共有します。ソースリポジトリから`make cli`でビルドするには、XcodeとDeveloper IDによる署名が必要です。

## このMacを確認する

```sh
duo list
duo check --source sparkle
duo check --json
```

`duo list`は、インストール済みのアプリとツールをオフラインで一覧表示します。このMacを確認する場合、`--source`を指定できるのは`duo check`だけです。複数の配信元を指定するには、`sparkle,github`のようにカンマで区切ります。どちらのコマンドでも`--include-hidden`を指定できます。

`duo check --json`の出力の先頭には、スキーマのバージョンとコマンドが表示されます。以降は1行ごとに1つのアプリまたはツールの情報が表示されます。確認が完了しなかったことを示す行もあります。

## インストールとトラブルシューティング

```sh
duo install Cursor
duo doctor
duo backups
```

`Cursor`をアプリ名またはツール名に置き換えてください。App StoreのアップデートにはMacアプリを使用します。別のインストール処理がロックを保持している場合は、その処理が完了するまでお待ちください。`duo doctor`はインストールに必要な条件を確認し、`duo backups`は保存済みのバックアップを一覧表示します。

## Linuxホストを確認する

`duo remote check`は、SSH経由でパッケージのアップデート情報を読み取ります。`--host`に加えて、`--existing`でリモートホスト上のCLIの絶対パスを指定するか、`--manifest`でローカルのマニフェストファイルを指定します。パッケージマネージャを選択するには、`--source apt`または`--source dnf5`を指定します。

CLIのコピーと検証を個別に行う`duo remote sync`には、`--host`と`--manifest`の両方が必要です。どちらのコマンドもシステムパッケージをアップグレードしません。すべての構文を確認するには、`duo help`を実行してください。
