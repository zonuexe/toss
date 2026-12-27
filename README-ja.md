# Toss ⚾️

> **すべては辞書であり、すべてはメッセージ。予約語はゼロ。**

**Toss**（仮称）は、コンピュータサイエンスの歴史において最も美しい概念たちを、わずか「5つの構文規則」に凝縮した、極小かつ純粋なオブジェクト指向言語です。

Smalltalkの動的なメッセージパシング、Lispのメタプログラミング、JavaScriptのプロトタイプチェーンに着想を得ています。小さなランタイムを伴うJavaScriptへコンパイルします。現在のコンパイラの開発・実行環境はDenoです。

## 0.1.0 開発版

0.1.0 は開発上の区切りであり、言語仕様の安定版ではありません。初期のコンパイラ対応環境は macOS の Deno 2.9.7 です。生成 JavaScript は Deno とブラウザの ESM を対象としますが、ブラウザ内コンパイラ・REPL はサンプルであり、3ブラウザでの動作保証はまだありません。1.0 より前の破壊的変更も変更履歴と移行手順を必要とします。[公開契約](docs/release-contract.md)、[変更履歴](CHANGELOG.md)、[リリース手順](docs/releasing.md) を参照してください。

`@tosslang/toss@0.1.0` 公開後は、バージョンを固定してインストールできます。

```sh
deno install --global --allow-read --allow-write --name toss jsr:@tosslang/toss@0.1.0/cli
deno install --global --allow-read --name toss-repl jsr:@tosslang/toss@0.1.0/repl-cli
deno install --global --allow-write --name toss-runtime jsr:@tosslang/toss@0.1.0/runtime-cli
toss --version
```

各コマンドは `--help` と `--version` に対応します。コンパイラはソース・共有マクロを読み、生成ファイルを書きます。REPL はローカルモジュールと共有マクロを読み、一時モジュールへの書込は行いません。入力した JavaScript は付与済みの Deno 権限で動きます。runtime コマンドは書込権限のみを使います。インストール時に表示されるディレクトリを `PATH` に追加してください。インストールせず直接実行する手順と API の公開入口は [英語版 README](README.md#010-development-release) にあります。以下の `deno task` とサンプルのパスはリポジトリの checkout を前提とします。

## REPL

`mise exec -- deno task repl` で対話評価を開始できます。通常のTossと同じく文末の `.` で入力を完成させます。未完の入力は次の行へ続き、束縛・Object・クロージャ・ローカルマクロをセッション内で保持します。結果は `inspect` 形式で表示し、エラー後も次の入力を受け付けます。

端末入力にはDeno組み込みの `node:readline` を使い、カーソル移動による編集と上下キーでの行履歴の呼び出しに対応します。履歴はプロセス内だけで保持し、ディスクには保存しません。

Objectの既定の `inspect` は `<object>`、Blockは本体を実行せず `<block>` を返します。Object自身や継承した `inspect` スロットを優先し、独自の検査処理で発生したエラーはそのまま報告します。

`:help` で操作一覧、`:cancel` で入力中の内容を破棄、`:reset` で束縛・マクロ定義・モジュールの値・読込記録を消去、`:quit` で終了します。[ADR-44](docs/adr/0044-initial-repl.md) に基本動作を記録しています。

`%macroImport('./examples/repl/macros.toss').` のように、起動ディレクトリを基準に共有マクロを読み込めます。以降の入力で `%increment(4).` を評価すると `5` を返します。同じファイルはセッション内で一度だけ読み込み、編集した内容を再読込するには `:reset` の後に再度importします。[ADR-45](docs/adr/0045-repl-macro-imports.md) を参照してください。

通常のTossモジュールも `#Math bind: %import('./examples/repl/math.toss').` で読み込めます。`$Math increment: 4.` は `5` を返します。依存先の検証は入力の実行前に行い、初期化はimportを初めて実行した時に一度だけ行います。モジュール内の束縛は非公開で、依存先のパスはそのファイルを基準に解決します。読み込んだ値と初期化エラーはセッション内で保持し、Tossファイルの編集内容の再読込には `:reset` を使います。[ADR-46](docs/adr/0046-repl-local-modules.md) を参照してください。

JSモジュールも `#path bind: %jsImport('node:path').` で読み込めます。`%js(module = $path; module.basename('/tmp/hello.txt')).` は `'hello.txt'` を返します。未実行のBlock内も含めてJS依存先を入力の実行前に読み込み、その間の入力やコマンドも順番に処理します。読込エラー後も入力を続けられます。`:reset` はToss側の状態を消去し、JSモジュールのキャッシュは保持します。JSも初期化し直すにはREPLプロセスを再起動します。REPL入力からのexportは未対応です。[ADR-47](docs/adr/0047-repl-javascript-imports.md) を参照してください。

ブラウザ向けには `src/repl_core.ts` の `createBrowserReplSession()` を利用できます。非同期セッションで束縛とローカルマクロを保持し、必要なら `loadJavaScriptModule` を指定できます。`onOutput(text)` を指定するとTossの `print`・`dump` の出力を受け取れます。JavaScript自身のコンソールは変わりません。`sources` に仮想ソースのマップを渡すと、Tossファイルと共有マクロライブラリをimportできます。[ADR-55](docs/adr/0055-browser-repl-virtual-sources.md) を参照してください。Acornをバンドルするかブラウザで解決できるようにしてください。事前コンパイル済みの出力とは異なり、対話評価には `eval` と `Function` が必要で、ブラウザのCSPでも文字列からのコード生成を許可する必要があります。リセットはToss側の状態を消し、JSモジュールキャッシュはホストが管理します。

### ブラウザ向けの例

Vueとブラウザ検証の例はTossを事前にJSへコンパイルし、静的なESモジュールとして配信します。ブラウザREPLはコンパイラと評価エンジンをバンドルし、入力されたTossをWorkerで評価します。

| 例 | 目的 |
| --- | --- |
| [Vueカウンター](examples/vue/README.md) | アプリケーションの例。Vueが描画とリアクティブな状態を管理し、通常のJS関数を通じてTossの処理を呼び出します。 |
| [ブラウザ検証](examples/browser/README.md) | テスト用ページ。メッセージ・モジュール・コールバック・非同期Block・CSPをPASS/FAILで確認します。 |
| [ブラウザREPL](examples/browser-repl/README.md) | WorkerでTossを対話評価し、通常のリセットとJSの再初期化を選べます。 |

Vueとブラウザ検証の例では事前に生成したJSを実行します。ブラウザREPLは別のWorkerで対話評価します。生成JSは既定でランタイムとpreludeを含み、Vueの例では別のランタイムESモジュールを読み込みます。検証済みの範囲とブラウザ内コンパイルの課題は、[ブラウザランタイムの検討メモ](docs/browser-runtime.md) に整理しています。

`--format esm` を付けると、エントリーの `%export(値).` をJSのdefault exportとして公開します。この形式ではファイル直下のexportが1つ必要です。たとえば `%export({ count -> $count add: 1 } asJSCallback).` をコンパイルすると、JS側から `import increment from './increment.js'` で関数を読み込めます。通常のBlockは自動変換せず、`asJSCallback` を明示します。既定の `program` 形式は従来どおりです。[ADR-48](docs/adr/0048-javascript-module-output.md) に仕様を記録しています。

`mise exec -- deno task runtime -o out/runtime.js` でランタイムを別ファイルに生成できます。コンパイル時に `--runtime-import ./runtime.js` を指定すると、生成JSからそのESモジュールを読み込みます。パスの基準は生成JSの場所です。APIでは `runtimeImport: './runtime.js'` と `generateRuntimeModule()` を使います。アプリとランタイムは同じコンパイラのバージョンで生成します。複数の生成JSでコードを共有できますが、束縛やキャッシュなどの実行状態はそれぞれ独立しています。[ADR-50](docs/adr/0050-external-runtime-module.md) を参照してください。

AOT 生成物の失敗をホストで受け取るには、コンパイル時に
`--failure-observer-import ./observer.js`（API では
`failureObserverImport`）を指定します。生成 JS と同じディレクトリの
`observer.js` が `onEffectFailure(diagnostic)` を export すると、
エントリ、JS callback、JS に渡した Promise の失敗を受け取れます。
フック自体の失敗は追加の `onEffectObserverError` で受け取れます。
型は `EffectDiagnosticHost` です。

新たにコンパイルしたアプリは実行前にランタイムのビルドを照合し、互換性がない場合は再生成を案内します。この機能を追加する前に生成したアプリには照合機能がありません。照合はダウンロードしたファイルの改ざん検証を目的とするものではありません。

Denoのファイル操作を使わずにソース文字列をコンパイルする場合は、`src/source_compiler.ts` の `compile` を利用できます。Acorn依存は利用先で解決またはバンドルしてください。従来の `src/compiler.ts` からは引き続き `compile` と `compileFile` を利用できます。ファイルimportや共有マクロimportには対応するソースの指定が必要です。

複数のソース文字列からコンパイルする場合は `src/source_compiler.ts` の `compileSources(entry, sources, options)` を使えます。`sources` は仮想ルートからのPOSIX形式のパスをキーとする `ReadonlyMap` です。Tossモジュールと共有マクロのimportをその中で解決します。ファイルやネットワークは読み込みません。[ADR-52](docs/adr/0052-virtual-source-compilation.md) に記録しています。

[ブラウザ内コンパイラの例](examples/browser-compiler/README.md) では、複数のTossソースを追加・編集するかローカルファイルから読み込み、生成JavaScriptを確認・ダウンロードできます。コンパイル専用の例で、生成したコードの実行やREPLは含みません。

ランタイムを内蔵する場合は、コンパイル時に `--tree-shake-prelude` を指定すると、使われないpreludeメッセージを省いて生成JSを小さくできます。APIでは `treeShakePrelude: true` を指定します。動的な `perform:`、親呼び出し、JavaScript相互運用を含む場合は完全なpreludeに戻します。バンドル外のホストコードがランタイムで使うJavaScriptの組み込み機能を変更する場合も、完全なpreludeを使ってください。共有ランタイムを使う `--runtime-import` との併用はできません。[ADR-51](docs/adr/0051-prelude-tree-shaking.md) を参照してください。

通常のコンパイル結果では `%js` の式もJS関数として事前に生成するため、`%js` 自体にCSPの `unsafe-eval` は不要です。JS側で明示的に `eval` や `Function` を使う場合はホストの制限を受けます。REPLは引き続き入力文字列を評価します。[ADR-49](docs/adr/0049-ahead-of-time-javascript-expressions.md) を参照してください。

事前コンパイルではESモジュール文法に衝突する `await` などの変数名をコンパイル時エラーにし、名前変更を案内します。`obj.await` やasync関数内のawaitは利用できます。従来のHTML形式の行コメントは、文字列や正規表現を書き換えずに通常の行コメントへ正規化します。

## シンボル・マクロ・annotation

| 記法 | 役割 | 実装状況 |
| --- | --- | --- |
| `#name` | 実行時の値である名前付きシンボル | 実装済み |
| `$name` | バインディングの参照 | 実装済み |
| `%name(...)` | 名前付きコンパイラマクロの明示的な呼び出し | 組み込みマクロと、ファイル内で定義する式マクロが実装済み |
| `%name ... .` | ステートメントマクロ | 将来設計 |
| `@name` | 呼び出しに関わる annotation | 将来設計。宣言・適用構文の詳細は未決定 |
| `$()` | 専用の数式マクロ | 実装済み。数式内の `%` は剰余演算子 |

annotation は、宣言によって実行時の呼び出しとして処理するか、コンパイル時に展開するかを決める方針です。展開によって annotation 自体への呼び出しを省けますが、展開結果に実行時の処理が残る場合もあります。

Attributes はデータの付与を表し、その表現・構文の決定は延期します。`@name` は annotation 用です。コロンによる型注釈は別途検討する将来機能です。詳しくは [ADR-32](docs/adr/0032-macro-and-annotation-sigils.md) を参照してください。

既存の `#extend(...)` は `%extend(...)` に変更しました。`#extend` 自体は通常のシンボルです。実装済みの範囲と実行可能な例は [README](README.md) にあります。

## ✨ Tossの特徴

`%macroImport('./macros.toss').` で、マクロ定義だけを持つファイルを明示的に読み込めます。読み込み以降で全定義を使え、実行時のモジュール初期化は起こりません。実行時の依存はマクロ引数で渡す方針です。[ADR-43](docs/adr/0043-macro-library-imports.md) を参照してください。

[Hono アダプターと共有マクロ](lib/hono/README.md) は `lib/hono/` に、利用側の [サンプルアプリ](examples/hono/README.md) は `examples/hono/` に分けています。ルート・入力検証・応答内容はアプリ側で記述し、Context 操作や JS コールバックへの変換はライブラリが受け持ちます。

`%macro(#name, { syntax -> ... }).` で式マクロを定義し、定義後に `%name(...)` で使えます。`%quote(...)` は構文をそのまま返し、quasiquote はパーセント・バッククォート・括弧の順に書きます。その内部で `%,(...)` は構文一つ、`%,@(...)` は構文の Array を差し込みます。構文オブジェクトは位置とスコープを保持し、生成した束縛が呼び出し側の変数を暗黙に捕捉しないようにします。展開処理は実行時と別の Environment で動きます。[ADR-39](docs/adr/0039-user-defined-expression-macros.md) と [実行例](examples/macros.toss) を参照してください。

`%js(Math.max(3, 7))` で JavaScript の式を評価できます。`%js(x = $n; Math.max(x, 7))` のように Toss の値を明示的に渡します。文字列・有限数・Boolean は通常の Toss 値、`null` と `undefined` は Nil、Object・Array・Function は `<js>` と表示する専用の参照値になります。参照値への操作は再び `%js(...)` を使います。渡した Toss Object・Array の変更は共有され、直接の Block 渡しはエラーです。Promise は自動で待ちません。[ADR-38](docs/adr/0038-javascript-expressions.md) と [実行例](examples/javascript.toss) を参照してください。

ローカルモジュールは `#Math bind: %import('./math.toss').` で読み込みます。依存先はファイル直下の `%export(値).` で1つの値を公開し、ファイル全体の実行後に返します。初期化は最初の import 実行時に一度だけ行い、依存先をまとめた単一 JavaScript を生成します。標準ライブラリの参照方法は未決定です。[ADR-37](docs/adr/0037-local-modules.md) と [実行例](examples/modules/main.toss) を参照してください。

JS モジュールは `#hono bind: %jsImport('npm:hono@4.12.12').` のように読み込みます。ESM 名前空間を JS 参照値として返すため、`%js(module = $hono; new module.Hono())` のように export を利用します。引数は空でない文字列リテラル1つで、バックスラッシュや ASCII 空白・制御文字は使えません。パッケージ名・ホストのスキーム・絶対 URL を扱い、相対 JS パスは未対応です。static import を生成するので、未実行の Block 内も含めて Toss 本体より先にホストが初期化します。コンパイル時には読み込みも実行もしません。[ADR-40](docs/adr/0040-static-javascript-imports.md)、[標準モジュールの例](examples/javascript-imports.toss)、[Hono の読込例](examples/hono/imports.toss) を参照してください。

Toss Block は `{ n -> $n add: 1 } asJSCallback` で明示的に JS コールバックへ変換できます。JS 参照値として `%js` に渡すと、引数を Toss 値へ、戻り値を JS 値へ変換して呼び出します。Block が宣言した引数より多い分は変換前に無視し、不足はエラーにします。通常の Toss Block 呼び出しは引き続き厳密な引数個数を要求します。同じ Block の変換は同じコールバックを返し、JS の `this` は無視して捕捉した `$self` や親メソッドの文脈を維持します。Promise は自動で待ちません。[ADR-41](docs/adr/0041-javascript-callback-adapters.md) と [Toss で書く Hono ハンドラの例](examples/hono/callbacks.toss) を参照してください。

非同期 Block は `%async({ context -> ... })` で作り、その内部で `%await(expression)` を使って待機します。Toss の非同期結果や通常値を待つ場合は元の Toss 値と同一性を保ち、JS の Promise・thenable を待つ場合は既存の JS→Toss 変換を適用します。普通の Toss Object の `then` スロットは呼び出しません。入れ子の Block もそれぞれ明示的な非同期境界で、通常の Block 内やファイル直下では await できません。`asJSCallback` と組み合わせると Hono の非同期ハンドラや `next()` の前後に処理を行うミドルウェアを書けます。[ADR-42](docs/adr/0042-explicit-async-blocks.md) と [JSON ボディ読取・ミドルウェアの例](examples/hono/README.md) を参照してください。

Object の動的呼び出しは `perform:` と、引数を配列で渡す `perform:withArguments:` に対応しています。文字列とシンボルは別のキーとして扱い、継承したメソッドにも実際のレシーバを `$self` として渡します。実行例は [perform-arguments.toss](examples/perform-arguments.toss)、仕様は [ADR-33](docs/adr/0033-perform-with-arguments.md) を参照してください。

`$Symbol generateUnique` は呼び出すたびに新しいシンボルを作ります。名前から再生成できず、動的キーとメッセージ呼び出しに使えます。キーを持つ側はアクセスできます。詳しくは [ADR-34](docs/adr/0034-unique-symbols.md) を参照してください。

シンボルの `equals:` は同一性を比較して Boolean を返します。同じ名前付きシンボルや同じ値の別名は等しく、別々に生成したユニークシンボルは等しくありません。シンボル以外の引数はエラーです。[ADR-35](docs/adr/0035-symbol-equality.md) に記録しています。

`%super()`・`%super($x, $y)` は、現在と同じキーの親実装を呼びます。引数は常に明示し、暗黙転送は行いません。探索は選ばれたスロットの所有者の親から開始し、元のレシーバを維持します。[ADR-36](docs/adr/0036-parent-calls.md) と実行例 [super.toss](examples/super.toss) を参照してください。

* **予約語ゼロの無限の表現力:** `class` や `if`、`let` すら存在しません。制御構造や宣言はすべて「メッセージ」と「衛生的なマクロ (`%`)」によってエレガントに処理されます。
* **純粋なメッセージパシング:** すべての計算はオブジェクト（辞書）にメッセージを投げることでのみ行われます。
* **パイプライン・ファースト:** パイプライン演算子 `|>` により、データは自然に左から右へと流れ、次のメッセージの最後の引数として暗黙的に注入されます。
* **JavaScriptへのコンパイル:** メッセージ送信と `$self` をランタイムで支えます。`%js(...)` で明示的に JavaScript と連携できます。さらなる最適化は将来設計です。
* **代数的エフェクト（将来設計）:** エフェクトハンドラや確実な後処理は未実装です。

## 🚀 A Glimpse of the Syntax

以下は実装済みの束縛・Array メッセージ・パイプラインを使った例です。`[20, 40]` を表示します。

```
#baseRate bind: 10.
([1, 2, 3, 4, 5] filter: { x -> $($x % 2 == 0) })
    map: { x -> $($x * $baseRate) }
    |> #results bind:.
$results print.
```

Number、String、Boolean、Nil、Array、Object、名前付き Symbol、ユニーク Symbol、Block は `repeat:` を受け取ります。回数は 0 以上の安全な整数で、結果は同じレシーバを並べた新しい Array です。`(3 repeat: 2)` は `[3, 3]`、`([1, 2] repeat: 2)` は `[[1, 2], [1, 2]]` を返します。JS 参照と非同期結果は `repeat:` を受け取りません。Object の `repeat:` スロットは prelude より優先します。`%js` が String・有限 Number・Boolean・Nil に変換した値は受け取り、JS の Array・Object・Function は参照のまま拒否します。キーワード引数のあとに単項メッセージを続けると回数側に付くので、`(3 repeat: 2) print.` と括弧します。コンパイル時のマクロ評価も同じ受信型を扱い、Syntax は受け取りません。実行時の回数に追加の繰り返し上限はなく、コンパイル時はマクロの計算上限に従います。いまは Array を返します。将来の版でジェネレータを返す変更は、結果へ Array メッセージを送るコード、`print`・`dump`・`inspect` で表示するコード、マクロ評価中に `inspect` するコード、`perform:withArguments:` の引数 Array として渡すコード、JS へ Array として渡すコードを壊すので、破壊的変更として移行手順とともに記録します。[ADR-57](docs/adr/0057-value-repetition.md) と実行例 [repeat.toss](examples/repeat.toss) を参照してください。

Array は `join:`、`concat:`、`includes:`、`indexOf:`、`reverse`、`slice:to:`、`first`、`last`、`isEmpty`、`each:`、`find:`、`any:`、`all:` を受け取ります。`join:` は各要素の `toString` を String の区切りでつなぎます。見つからない `indexOf:` は Nil を返します。String は `length`、`at:`、`split:`、`concat:`、`includes:`、`startsWith:`、`endsWith:`、`indexOf:`、`trim`、`toUpper`、`toLower`、`replace:with:`、`slice:to:`、`isEmpty` を受け取ります。String の添字は UTF-16 コード単位です。`split:` は空でない区切りを要求し、空の要素も残します。[ADR-58](docs/adr/0058-array-and-string-methods.md) と実行例 [array-join.toss](examples/array-join.toss)、[string-split.toss](examples/string-split.toss) を参照してください。
