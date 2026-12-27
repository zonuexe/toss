# Toss ⚾️

> **Everything is a dictionary. Everything is a message. Zero reserved keywords.**

**Toss** (Working Title) is a minimalist, purely object-oriented programming language that distills the most beautiful concepts in computer science history into just **five syntax rules**.

Inspired by the dynamic message-passing of Smalltalk, the metaprogramming power of Lisp, and the prototype chain of JavaScript, Toss targets modern JavaScript with a small runtime. The current compiler uses Deno.

## 0.0.1 development release

0.0.1 is a development milestone, not a stable language contract. The initial
compiler host is Deno 2.9.7 on macOS. Generated JavaScript targets Deno and
browser ESM; the browser examples do not establish a supported-browser matrix.
Before 1.0, breaking changes require changelog entries and migration guidance.
See the [release contract](docs/release-contract.md),
[changelog](CHANGELOG.md), and [release checklist](docs/releasing.md).

After `@tosslang/toss@0.0.1` is published, install these pinned commands:

```sh
deno install --global --allow-read --allow-write --name toss jsr:@tosslang/toss@0.0.1/cli
deno install --global --allow-read --name toss-repl jsr:@tosslang/toss@0.0.1/repl-cli
deno install --global --allow-write --name toss-runtime jsr:@tosslang/toss@0.0.1/runtime-cli
toss --version
```

Each command supports `--help` and `--version`. Compiler permissions cover source
and macro-library reads and output writes. The REPL reads local Toss modules
and macro libraries without writing temporary modules; submitted JavaScript
inherits its granted permissions. The runtime
command only writes files. Grant additional host permissions only when your
program needs them. Add Deno's installation directory to `PATH` as its installer
instructs, or run without installation:

```sh
printf "'Hello, Toss!' print.\n" > hello.toss
deno run --allow-read --allow-write jsr:@tosslang/toss@0.0.1/cli hello.toss -o hello.js
deno run hello.js
deno run --allow-read jsr:@tosslang/toss@0.0.1/repl-cli
```

The API entrypoints are `jsr:@tosslang/toss@0.0.1`,
`jsr:@tosslang/toss@0.0.1/source`, and `jsr:@tosslang/toss@0.0.1/repl`.
The following repository examples assume a checkout; they are separate from
the pinned consumer commands above.

## Try the REPL

Start a persistent session with Deno:

```sh
mise exec -- deno task repl
```

Terminal input uses Deno's built-in `node:readline`, with cursor editing and
Up/Down navigation through the current process's line history. History is not
saved to disk.

Use the usual final period. Incomplete input continues on the next line:

```text
toss> #n bind: 4.
=> 4
toss> $n add: 3.
=> 7
toss> {
...>   $n multiplyBy: 2
...> } value.
=> 8
```

Each completed submission runs once. Bindings, objects, closures and local
macro definitions remain available in later submissions. The last runtime
value is shown with `inspect`; macro-only submissions show no value. Explicit
`print` output is followed by the normal result display because `print`
returns its receiver.

Plain Objects inspect as `<object>` and Blocks as `<block>` without inspecting
slots or running Block bodies. Own or inherited Object `inspect` slots take
priority. A failed custom inspection reports a display error after evaluation;
any binding created by that evaluation remains available in later input.

| Command | Action |
| --- | --- |
| `:help` | Show commands without discarding pending input |
| `:cancel` | Discard pending input and keep the session |
| `:reset` | Clear bindings, macros, module values and import caches |
| `:quit` | Exit |

Syntax errors do not execute the submission or register its macros. Runtime
errors keep effects that already happened, and later input can continue.
Piped input has no prompts; diagnostics go to stderr and a failed submission
makes the batch exit status nonzero. Incomplete input at EOF is an error.

Load a macro library explicitly. From the repository root:

```text
toss> %macroImport('./examples/repl/macros.toss').
toss> %increment(4).
=> 5
```

Paths are relative to the session's startup directory. Imported definitions
remain available in later input, and each canonical library loads once per
session. File edits take effect after `:reset` and another import. Failed
compilation commits neither imported definitions nor new cache entries.
See [ADR-45](docs/adr/0045-repl-macro-imports.md).

Local Toss modules can also be loaded from the startup directory:

```text
toss> #Math bind: %import('./examples/repl/math.toss').
=> <object>
toss> $Math increment: 4.
=> 5
```

Dependencies are checked before any cell effects, then initialized once on
their first executed import. Later input shares the same module values.
Module files keep private bindings and resolve their dependencies relative
to their own directory. File edits take effect after `:reset`; initialization
failures are also cached until reset. See
[ADR-46](docs/adr/0046-repl-local-modules.md).

JS modules work in the REPL and in imported Toss files:

```text
toss> #path bind: %jsImport('node:path').
=> <js>
toss> %js(module = $path; module.basename('/tmp/hello.txt')).
=> "hello.txt"
```

The host loads collected JS dependencies before Toss cell effects, including
imports inside unused Blocks. Input and commands run in order while loading.
Load errors report a diagnostic and later input can continue. `:reset` clears
Toss state but keeps the host's JS module cache. Restart the REPL process to
initialize JS modules again; host download caches follow the host's own policy.
See [ADR-47](docs/adr/0047-repl-javascript-imports.md).

The REPL does not support cell `%export`.
Ordinary `%js` remains available. Root `%await`, automatic waiting,
disk history and completion are deferred. See
[ADR-44](docs/adr/0044-initial-repl.md).

For a browser host, `createBrowserReplSession()` from `src/repl_core.ts`
provides an asynchronous session without Deno filesystem or terminal APIs.
It keeps bindings and local macros between submissions and accepts an optional
`loadJavaScriptModule` function. An optional `onOutput(text)` callback receives
Toss `print` and `dump` text; JavaScript's own console is unchanged. Supply a
`sources` map to resolve Toss file and macro-library imports from virtual paths.
Bundle or resolve Acorn for the browser. See
[ADR-55](docs/adr/0055-browser-repl-virtual-sources.md).
Unlike ahead-of-time output, interactive evaluation uses `eval` and `Function`
and requires a policy that permits string compilation. Reset clears Toss
state; the host's JavaScript module cache remains under host control.

### Browser examples

The browser examples cover precompiled applications and source compilation in
the browser. Deno builds the assets before they are served as static ES modules.

| Example | Purpose |
| --- | --- |
| [Vue counter](examples/vue/README.md) | An application: Vue owns rendering and reactive state, and calls Toss logic through ordinary JS functions. |
| [Browser verification](examples/browser/README.md) | A test harness: checks messages, modules, callbacks, async Blocks and CSP with visible PASS/FAIL results. |
| [Browser source compiler](examples/browser-compiler/README.md) | Compiles editable virtual sources or locally selected Toss files in the browser, then displays or downloads JavaScript. |
| [Browser REPL](examples/browser-repl/README.md) | Evaluates Toss cells in a Worker, with separate session reset and JavaScript reload. |

The Vue and browser verification examples run precompiled JavaScript. The
source compiler example runs the compiler in the browser; it does not run the
generated JavaScript. The REPL example evaluates cells in a separate Worker.
Generated JS embeds the runtime and
prelude by default. The Vue build uses a separate
runtime ES module; neither form is tree-shaken. See the
[browser runtime assessment](docs/browser-runtime.md) for verified scope and
the remaining work for browser-hosted compilation.

## Try the first compiler

### Symbols, macros, and annotations

| Form | Role | Status |
| --- | --- | --- |
| `#name` | Named symbol: a runtime value | Implemented |
| `$name` | Fetch a binding | Implemented |
| `%name(...)` | Explicit named compiler macro | Built-ins and local user-defined expression macros are implemented |
| `%name ... .` | Statement macro | Planned |
| `@name` | Call-related Annotation | Planned; declaration and application details are undecided |
| `$()` | Dedicated arithmetic macro | Implemented; `%` inside arithmetic remains remainder |

An Annotation's declaration will select runtime invocation or compile-time
expansion. Expansion can omit the call to the Annotation itself, but may
still generate runtime work. Attributes represent attached data; their
representation and syntax are undecided. `@name` is reserved for Annotations.
Optional colon type annotations are a separate future facility. See
[ADR-32](docs/adr/0032-macro-and-annotation-sigils.md).

### Implemented subset

The current implementation supports single-quoted strings, named symbols,
bindings and references, unary and keyword messages, expression grouping,
pipelines, blocks and closures with parameters, Nil and empty blocks,
multiple statements, and `//` line comments. The built-in arithmetic macro is
available as `$(1 + 2 * 3)` and lowers operators to ordinary messages. Its
operands are limited to numbers, `$name` fetches, arithmetic groups, and nested
arithmetic macros; unary and keyword messages inside operands are not accepted.
It also supports `<`, `<=`, `>`, `>=`, `==`, and `!=`, with one comparison per
unparenthesized arithmetic group. The `%extend(...)` object macro is described
below. Further macro forms and effects remain design goals. See
[ADR-26](docs/adr/0026-arithmetic-macro.md) and
[ADR-27](docs/adr/0027-comparison-macro.md) for the implemented limits.

```sh
mise exec -- deno task compile examples/arithmetic.toss -o out/arithmetic.js
mise exec -- deno run out/arithmetic.js
mise exec -- deno task compile examples/comparisons.toss -o out/comparisons.js
mise exec -- deno run out/comparisons.js
```

Array literals use commas, for example `[1, 'two', [3]]`. Arrays support
`length`, `at:`, `at:put:`, and `map:`; indexes are checked. `map:` calls a
one-argument Block from left to right and returns a fresh array. See
[ADR-21](docs/adr/0021-array-literals-and-indexing.md) and
[ADR-22](docs/adr/0022-array-map.md). Arrays also support `reduce:with:` with an
initial accumulator and a two-argument Block. See
[ADR-23](docs/adr/0023-array-reduce.md). `inspect` and `toString` return
bracketed element representations, and `print` and `dump` write those forms
with a newline while returning the array. Cycles display as `[...]`. See
[ADR-25](docs/adr/0025-array-display.md). `filter:` calls a one-argument Block
that must return a Boolean, then returns matching original values in a fresh array. See
[ADR-24](docs/adr/0024-array-filter.md). Grouped executable examples are in
`examples/array-filter.toss`:

```text
#numbers bind: [1, 2, 3, 4, 5, 6].
#even bind: ($numbers filter: { number ->
  ($number remainder: 2) equals: 0
}).
#large bind: ($numbers filter: { number ->
  $number greaterThan: 3
}).
($even length) print.
($even at: 0) print.
($even at: 1) print.
($even at: 2) print.
($large length) print.
($large at: 0) print.
($large at: 1) print.
($large at: 2) print.
```

`filterMap:` accepts callback results of `[]` to skip or `[value]` to retain a
transformed value, including Nil. `flatMap:` concatenates the immediate
elements of each Array returned by its callback. Both return fresh Arrays and
visit a snapshot of the input. See
[ADR-56](docs/adr/0056-array-filter-map-and-flat-map.md).

Numbers, Strings, Booleans, Nil, Arrays, Objects, named Symbols, unique
Symbols, and Blocks receive `repeat:`. The count must be a nonnegative safe
integer, and the result is a fresh Array of that length holding the receiver
in every slot. `(3 repeat: 2)` returns `[3, 3]`. `([1, 2] repeat: 2)` returns
`[[1, 2], [1, 2]]`. Nested Arrays and Objects stay shared by reference.
JavaScript references and async results reject `repeat:`. Object slots named
`repeat:` take priority over the prelude message. `%js` results that convert
to Strings, finite Numbers, Booleans, or Nil receive `repeat:`; JavaScript
Arrays, Objects, and Functions remain references and reject it. Compile-time
macro evaluation supports the same receivers except Syntax. Runtime counts
have no additional repetition limit; compile-time evaluation follows the
macro computation budget. Write `(3 repeat: 2) print.`, because a following
unary message binds to the count. A later version may return a generator from
`repeat:` instead of an Array. That change would break callers that send
Array messages to the result, display it with `print`, `dump`, or `inspect`,
inspect it during macro evaluation, pass it as a `perform:withArguments:`
argument Array, or pass it to JavaScript as an Array, and it will be recorded
with migration instructions before it ships. See
[ADR-57](docs/adr/0057-value-repetition.md).

```text
(3 repeat: 2) print.
([1, 2] repeat: 2) print.
([1, 2, 3] flatMap: { n -> $n repeat: $n }) print.
```

Arrays also receive `join:`, `concat:`, `includes:`, `indexOf:`, `reverse`,
`slice:to:`, `first`, `last`, `isEmpty`, `each:`, `find:`, `any:`, and `all:`.
`join:` converts each element with `toString` and joins those strings with a
String separator. `indexOf:` returns Nil when the value is absent. Strings
receive `length`, `at:`, `split:`, `concat:`, `includes:`, `startsWith:`,
`endsWith:`, `indexOf:`, `trim`, `toUpper`, `toLower`, `replace:with:`,
`slice:to:`, and `isEmpty`. String indexes count UTF-16 code units. `split:`
requires a nonempty separator and keeps empty fields. See
[ADR-58](docs/adr/0058-array-and-string-methods.md).

```text
(['red', 'green', 'blue'] join: ', ') print.
('red,green,blue' split: ',') dump.
```

```sh
mise exec -- deno task compile examples/array-join.toss -o out/array-join.js
mise exec -- deno run out/array-join.js
mise exec -- deno task compile examples/string-split.toss -o out/string-split.js
mise exec -- deno run out/string-split.js
```

```sh
mise exec -- deno task compile examples/array-map.toss -o out/array-map.js
mise exec -- deno run out/array-map.js
mise exec -- deno task compile examples/array-reduce.toss -o out/array-reduce.js
mise exec -- deno run out/array-reduce.js
mise exec -- deno task compile examples/array-filter.toss -o out/array-filter.js
mise exec -- deno run out/array-filter.js
mise exec -- deno task compile examples/array-display.toss -o out/array-display.js
mise exec -- deno run out/array-display.js
mise exec -- deno task compile examples/repeat.toss -o out/repeat.js
mise exec -- deno run out/repeat.js
```

`filterMap:` and `flatMap:` are implemented. Remaining collection candidates
are recorded in [Future work](docs/future-work.md).

Use mise to install the pinned Deno version, then compile and run the example:

```sh
mise install
mise exec -- deno task compile examples/hello.toss -o out/hello.js
mise exec -- deno run out/hello.js
```

The example prints `Hello, Toss!`. The generated JavaScript includes its prelude
and runtime code and needs no imports. Generated files under `out/` are ignored
by Git.

The prelude provides `toString`, `inspect`, `print`, and `dump` for strings and
named symbols. Strings also receive the collection and text messages in
[ADR-58](docs/adr/0058-array-and-string-methods.md). For strings, `toString` returns the original string and `inspect`
returns its JSON string representation, including quotes and escaped control
characters. For symbols, `toString` returns the name and `inspect` adds `#`.
`print` sends `toString` and writes the result with a newline; `dump` does the
same through `inspect`. Both output messages return the original receiver.
`'World' print print.` therefore prints `World` twice, while `'World' dump.`
prints `"World"`. Conversion results must be strings or execution fails.

Try the display example:

```sh
mise exec -- deno task compile examples/display.toss -o out/display.js
mise exec -- deno run out/display.js
```

Single-quoted strings decode only `\\` and `\'`; literal tabs and line breaks
are preserved. Unknown messages fail at runtime. Syntax and message errors
report the original Toss file, line, and column and exit with a nonzero status.

### Bindings and symbols

`#name` is an interned symbol. Sending it `bind:` stores a value in the current
file's environment and returns that value. `$name` fetches the binding; an
unbound name is a runtime error. Rebinding replaces the previous value, and
each generated file has its own environment.

```text
#greeting bind: 'Hello, Toss!'.
$greeting print.
#key bind: #greeting.
$key bind: 'Goodbye'.
$greeting print.
```

Unary messages bind more tightly than keyword messages: in
`#greeting bind: 'Hello' print.`, the string is printed before it is bound.
Multiple keyword parts form one message, such as `at:put:`, with arguments
evaluated from left to right. Only `bind:` is provided in this version; other
keyword messages fail at runtime.

```sh
mise exec -- deno task compile examples/bindings.toss -o out/bindings.js
mise exec -- deno run out/bindings.js
```

### Dictionary objects

Every generated file starts with a fresh `$Object`, a native object with no
prototype. Clone it to create dictionaries with prototype inheritance:

```text
#parent bind: $Object clone.
$parent at: 'greeting' put: 'Hello'.
#child bind: $parent clone.
($child at: 'greeting') print.
$child at: 'greeting' put: 'Hi'.
```

`clone` copies no slots. A child sees parent changes until it writes an own
override. `at:` reads through the prototype chain, and `at:put:` returns the
stored value. Keys are strings or symbols, which remain distinct; blocks read
from slots are returned as data. Missing keys and invalid key types are runtime
errors. `__proto__`, `constructor`, and `toString` are safe ordinary keys.
Unsupported object messages report `Object`. A matching string-keyed slot
dispatches as a message before object prelude methods; blocks stored in slots
run with the actual receiver bound as `$self`, while non-block slots answer
unary messages as data. Inherited methods receive the child as `$self` too.
Returned blocks keep their lexical `$self`, and ordinary `value` calls do not
rebind it. Objects can customize `toString` and `inspect` for `print` and
`dump`; both conversions must return strings.

Use the built-in `%extend(...)` macro to set several slots:

```text
#Dog bind: ($Object clone |> %extend(
  name: 'Pochi',
  bark: { $self name print }
)).
$Dog bark.
```

It updates and returns the original Object. Each label becomes a string key;
values are evaluated and assigned from left to right through `at:put:`.
Values use the caller's scope, and Blocks become Methods under the existing
`$self` rules. Empty extensions are allowed. Use `clone` explicitly for a new
child. Trailing commas and standalone macro calls are unsupported;
`#extend` is always an ordinary symbol; the old `#extend(...)` macro spelling
is no longer accepted. See
[ADR-28](docs/adr/0028-extend-macro.md) for the full contract.

Single-quoted string keys also support keyword Methods:

```text
#counter bind: ($Object clone |> %extend(
  base: 10,
  'add:': { n -> $self base add: $n }
)).
($counter add: 3) print.
```

Quoted labels retain the whole string, including selector colons. Bare `name:`
and quoted `'name':` address the same slot; `'name:':` addresses a different
slot. Arbitrary string keys can be read through `at:`. See
[ADR-29](docs/adr/0029-extend-string-keys.md).

Computed keys use `(expression): value`. Their default setter accepts strings
and symbols, with their usual separate identities:

```text
#field bind: 'score'.
#record bind: ($Object clone |> %extend(($field): 42, (#tag): 'info')).
($record at: $field) print.
($record at: #tag) print.
```

Each key is evaluated before its value in the caller's scope. Updates still
use ordinary `at:put:`. See [ADR-30](docs/adr/0030-extend-dynamic-keys.md).

Use `perform:` to select a message dynamically and call it without arguments:

```text
#action bind: #greet.
#obj bind: ($Object clone |> %extend(
  name: 'Toss',
  ($action): { $self name }
)).
($obj perform: $action) print.
($obj perform: 'name') print.
```

Inherited Methods receive the actual Object as `$self`. Non-block slots return
their value. String and Symbol keys remain distinct: `#greet` does not select
`'greet'`. Any String can select a stored slot. String selectors also support
Object prelude messages such as `'clone'`; selecting a prelude that requires
arguments is a runtime error. `perform:` is provided only for Objects. See
[ADR-31](docs/adr/0031-perform-without-arguments.md).

Use `perform:withArguments:` to pass an Array of arguments:

```text
#obj bind: ($Object clone |> %extend(
  (#sum): { left, right -> $left add: $right }
)).
($obj perform: #sum withArguments: [2, 3]) print.
```

It keeps the same key lookup and `$self` rules. Block parameter counts are
checked independently of the slot key's spelling. String prelude selectors
check their required argument counts too. Empty Arrays allow zero-argument
calls; non-block slots reject nonempty argument Arrays. The argument list is
shallow-snapshotted, and the result is returned unchanged. This message is
also provided only for Objects. See
[ADR-33](docs/adr/0033-perform-with-arguments.md).

`$Symbol generateUnique` creates a fresh Symbol key on each call. Unlike
interned `#name` Symbols, generated keys cannot be recreated from a name.
They work with computed `%extend` labels, slot access and dynamic messages.
The factory is an ordinary Object with an overridable zero-argument method.
Unique keys display as `<unique>` and inspect as `#<unique>`; these labels do
not encode identity. Anyone holding a key can use it, so key sharing affects
access. See [ADR-34](docs/adr/0034-unique-symbols.md).

Symbols receive `equals:` with another Symbol and return a Boolean based on
identity. Aliases and repeated interned names compare equal; separate Unique
symbols compare unequal even though their display labels match. Other
argument types are runtime errors. Arithmetic `==` and `!=` also work on
fetched Symbols through ordinary message dispatch. See
[ADR-35](docs/adr/0035-symbol-equality.md).

Use `%super()` or `%super(expr, expr)` inside a method to call its parent
implementation under the same exact key. Arguments are always explicit;
`%super()` never forwards the current method's arguments. Lookup starts above
the selected slot owner, preserving the original receiver as `$self`, including
when the override was inherited by another child. Parent slots are resolved
live after argument evaluation. Escaped Blocks retain their parent-call context
for ordinary `value` calls; installing a Block as a method supplies fresh context.
Missing context or parent implementations are runtime errors. String keys can
reach Object prelude fallbacks, while Symbol keys cannot. See
[ADR-36](docs/adr/0036-parent-calls.md) and the runnable example below.

```sh
mise exec -- deno task compile examples/extend.toss -o out/extend.js
mise exec -- deno run out/extend.js
mise exec -- deno task compile examples/extend-string-keys.toss -o out/extend-string-keys.js
mise exec -- deno run out/extend-string-keys.js
mise exec -- deno task compile examples/extend-dynamic-keys.toss -o out/extend-dynamic-keys.js
mise exec -- deno run out/extend-dynamic-keys.js
mise exec -- deno task compile examples/perform.toss -o out/perform.js
mise exec -- deno run out/perform.js
mise exec -- deno task compile examples/perform-arguments.toss -o out/perform-arguments.js
mise exec -- deno run out/perform-arguments.js
mise exec -- deno task compile examples/unique-symbols.toss -o out/unique-symbols.js
mise exec -- deno run out/unique-symbols.js
mise exec -- deno task compile examples/symbol-equality.toss -o out/symbol-equality.js
mise exec -- deno run out/symbol-equality.js
mise exec -- deno task compile examples/super.toss -o out/super.js
mise exec -- deno run out/super.js
```

```sh
mise exec -- deno task compile examples/objects.toss -o out/objects.js
mise exec -- deno run out/objects.js
```

Compile and run the methods example:

```sh
mise exec -- deno task compile examples/methods.toss -o out/methods.js
mise exec -- deno run out/methods.js
```

See [ADR-15](docs/adr/0015-dictionary-objects.md) and
[ADR-16](docs/adr/0016-method-dispatch-and-self.md) for object dispatch and
method receiver behavior.

### Grouping expressions

Parentheses group one expression, including a keyword message:

```text
(#greeting bind: 'Hello') print.
#copy bind: (#greeting bind: 'Goodbye').
$copy print.
```

Groups can be nested and share the current environment. A group has no final
period; its containing statement still needs one. Empty groups and multiple
statements inside a group are syntax errors.

```sh
mise exec -- deno task compile examples/grouping.toss -o out/grouping.js
mise exec -- deno run out/grouping.js
```

### Pipelines

`|>` passes its left result as the omitted final argument of the keyword message
on its right. Chained pipelines run from left to right:

```text
'Hello'
    |> #greeting bind:
    |> #copy bind:.
$copy print.
```

Unary and keyword messages bind more tightly than pipelines. The left expression
is evaluated once, before the right receiver and its explicit arguments.
Parentheses can group a pipeline, as in `('Hello' |> #greeting bind:) print.`.
The right side must omit its final argument; unary-only sends, fully supplied
arguments, and missing earlier arguments are syntax errors.

```sh
mise exec -- deno task compile examples/pipeline.toss -o out/pipeline.js
mise exec -- deno run out/pipeline.js
```

### Numbers and booleans

Numbers support finite decimal literals such as `12`, `-2`, and `3.5`.
They use JavaScript floating-point arithmetic. Send `add:`, `subtract:`,
`multiplyBy:`, `divideBy:`, `remainder:`, or `negated` to calculate a value.
Numeric arguments are required; zero division and nonfinite results are errors.
Comparisons (`equals:`, `lessThan:`, `greaterThan:`, `lessThanOrEqual:`,
`greaterThanOrEqual:`) return booleans. `$True` and `$False` are ordinary
bindings, and booleans receive `not`. Both types support the usual display
messages. See [ADR-18](docs/adr/0018-numbers-and-booleans.md) for exact rules.

Numbers also receive `times:`. A nonnegative safe integer count calls its block
with no arguments that many times and returns the last result; zero returns
Nil. For example:

```text
(3 times: { 'again' print }) print.
```

Compile and run the repetition example:

```sh
mise exec -- deno task compile examples/repetition.toss -o out/repetition.js
mise exec -- deno run out/repetition.js
```

See [ADR-20](docs/adr/0020-counted-repetition.md) for validation and invocation
rules.

```text
(2 add: 3) print.
(2 lessThan: 3) not dump.
```

```sh
mise exec -- deno task compile examples/numbers.toss -o out/numbers.js
mise exec -- deno run out/numbers.js
```

Booleans also receive `ifTrue:`, `ifFalse:`, and `ifTrue:ifFalse:`. They
accept blocks, run only the selected block, and return its result. A one-sided
conditional returns Nil when its branch is skipped. The compound selector is
one message whose keyword parts surround its block arguments:

```text
($True ifTrue: { 'yes' } ifFalse: { 'no' }) print.
($False ifFalse: { 'also yes' }) print.
```

See [ADR-19](docs/adr/0019-boolean-conditionals.md) for argument checks and
evaluation rules. Run the example with:

```sh
mise exec -- deno task compile examples/conditionals.toss -o out/conditionals.js
mise exec -- deno run out/conditionals.js
```

### Nil and empty blocks

`$Nil` is the absent-result value. It is an ordinary binding, so it can be
shadowed. Nil converts to `nil` for `toString` and `inspect`; `print` and `dump`
write `nil` and return Nil. Empty blocks, including blocks with parameters,
return Nil when called with exactly the declared number of arguments:

```text
{} value print.
({ unused -> } value: 'argument') dump.
```

Nil can be stored in an object slot. A present Nil slot reads as Nil, while a
missing slot remains an error. Nil cannot be an object key.

### Blocks and closures

Blocks defer execution until they receive `value` or `value:`:

```text
#hello bind: { 'Hello' print }.
$hello value.
#echo bind: { name -> $name print }.
$echo value: 'Toss'.
```

A block returns its last expression. Periods separate expressions inside the
body; the final period before `}` is optional. Blocks capture their defining
environment by reference. Each call has fresh local bindings and parameter
bindings; fetch searches outward, while `bind:` only updates the current scope.
Returned blocks retain access to the environment in which they were created.

```text
#makeReader bind: { name -> { $name } }.
#read bind: ($makeReader value: 'Captured').
$read value print.
```

Use comma-separated names for multiple parameters and repeat `value:` once for
each argument:

```text
#show bind: { first, second -> $first print. $second print }.
$show value: 'Hello' value: 'Toss'.
'Toss' |> $show value: 'Hello' value:.
```

Arguments are evaluated from left to right. Wrong argument counts are runtime
errors; duplicate parameter names and trailing commas are syntax errors.
`value` remains the zero-argument call.

```sh
mise exec -- deno task compile examples/blocks.toss -o out/blocks.js
mise exec -- deno run out/blocks.js
```

```sh
mise exec -- deno task compile examples/multi-argument-blocks.toss -o out/multi-argument-blocks.js
mise exec -- deno run out/multi-argument-blocks.js
```

Run the same tests, code checks, and package dry run as CI:

```sh
mise exec -- deno task test
mise exec -- deno task check
mise exec -- deno publish --dry-run --allow-dirty
```

## Local modules

An import returns one value; use an Object to group public members. Each file
keeps its bindings private, including bindings used by exported Blocks:

```text
// math.toss
#offset bind: 10.
%export($Object clone |> %extend(
  'addOffset:': { n -> $n add: $offset }
)).

// main.toss
#Math bind: %import('./math.toss').
($Math addOffset: 3) print.
```

Paths are literal relative `.toss` paths resolved from the importing file.
Each dependency requires one standalone top-level `%export(value).`; the entry
may omit it in the default `program` output. Export records a value and
execution continues to the end of the file. Import expressions can be delayed
inside Blocks; initialization runs
once at first use, and both values and failures are cached. All dependencies
are validated at compile time, including unused imports, and cycles are errors.
Runtime code is shared, while root Environments and root Objects are separate.
Toss standard-library paths remain undecided. Use `%jsImport` below for host
JavaScript packages and URLs; relative JavaScript files remain future work.
See [ADR-37](docs/adr/0037-local-modules.md).

```sh
mise exec -- deno task compile examples/modules/main.toss -o out/modules.js
mise exec -- deno run out/modules.js
```

The output contains the dependencies and needs no Toss source files at runtime.

### Export to JavaScript

Use `--format esm` to publish the entry's `%export` value as a JavaScript
default export. The entry must contain exactly one top-level `%export` in
this format. The default `program` format keeps its existing behavior.

```text
// increment.toss
%export({ count -> $count add: 1 } asJSCallback).
```

```sh
mise exec -- deno task compile increment.toss -o out/increment.js --format esm
```

```js
import increment from './increment.js';
console.log(increment(41)); // 42
```

The file finishes executing before its value becomes available. Exported
Blocks need explicit `asJSCallback`; other values use the existing shallow
Toss-to-JS conversion. JS references unwrap, Nil becomes null, and async
results become native Promises. There is no implicit conversion of nested
Blocks or named JS exports. See [ADR-48](docs/adr/0048-javascript-module-output.md)
and the [Vue application](examples/vue/README.md).

The APIs also accept `{ format: 'esm' }` as the third argument to
`compile(source, file, options)` or `compileFile(input, output, options)`.
Pass `undefined` for the output path when only the generated string is needed.

For hosts without Deno filesystem APIs, import `compile` from
`src/source_compiler.ts`. It compiles a source string without loading files;
resolve or bundle its Acorn dependency for the target host. The existing
`src/compiler.ts` entry continues to provide both `compile` and `compileFile`.
Resolving file and shared macro imports requires supplied source files.

For a set of source strings, `compileSources(entry, sources, options)` from
`src/source_compiler.ts` resolves Toss module and macro imports from a
`ReadonlyMap` of root-relative POSIX file paths. It does not read files or
fetch sources; the host supplies the map. See
[ADR-52](docs/adr/0052-virtual-source-compilation.md).

### Share a runtime asset

Generate a runtime module once and select it for each compiled application:

```sh
mise exec -- deno task runtime -o out/runtime.js
mise exec -- deno task compile increment.toss -o out/increment.js --format esm --runtime-import ./runtime.js
```

Load the output as an ES module. `./runtime.js` is relative to the generated
JS file, not the Toss source. The APIs accept
`{ format: 'esm', runtimeImport: './runtime.js' }`; `generateRuntimeModule()`
from `src/compiler.ts` returns the runtime module source for custom builds.
Generate both assets with the same compiler version.
Newly compiled applications check the runtime build before running Toss code
and report how to regenerate it when its fingerprint is missing or incompatible. Older
application artifacts do not have this check. This check does not verify the
integrity of downloaded assets.

Several artifacts can import one runtime asset. Each creates its own runtime
state and keeps its file bindings and module caches private. This shares code
without creating a shared Toss session. The default output still embeds the
runtime. See [ADR-50](docs/adr/0050-external-runtime-module.md).

Use `--failure-observer-import ./observer.mjs` (API option
`failureObserverImport`) to receive failures from the entry point, JS
callbacks, and Toss async results exposed as JS Promises. The generated
artifact imports the module relative to its own location. Export
`onEffectFailure(diagnostic)` and optionally `onEffectObserverError(failure)`
to receive errors from the observer itself. The package exports the
`EffectDiagnosticHost` type for these functions.

### Reduce an embedded prelude

Use `--tree-shake-prelude` when compiling an embedded-runtime artifact to omit
prelude messages that the expanded program cannot use. The API option is
`{ treeShakePrelude: true }`. Dynamic `perform:`, parent calls and JavaScript
interop in the bundle cause a fallback to the full prelude. Use the full
prelude when host code modifies JavaScript built-ins used by the runtime.
This option cannot be combined with `--runtime-import`: the shared runtime
contains the complete prelude.
See [ADR-51](docs/adr/0051-prelude-tree-shaking.md).

## JavaScript expressions

Use `%js(...)` to evaluate one JavaScript expression. Explicit bindings pass
Toss values into immutable JS locals:

```text
#n bind: 3.
%js(x = $n; Math.max(x, 7)) print.

// A function body may contain statements.
%js((() => { const x = 3; return x * 2; })()) print.

// Object and Array mutations are shared with Toss.
#items bind: [1, 2, 3].
%js(xs = $items; xs.push(4)).
$items dump.
```

Bindings are evaluated once, left to right, in the Toss Environment. JS runs
in strict mode with host globals and the explicit bindings; it does not inherit
the compiler's local variables. Without the binding separator `;`, the whole
body is a JS expression, including assignments. Keep a method call together,
such as `%js(console.log('Hello'))`, to use JS's ordinary `this` rules.

JS strings, finite Numbers and Booleans become ordinary Toss values; `null`
and `undefined` become Nil. Objects, Arrays and Functions become opaque JS
references displayed as `<js>`. Pass a reference back into `%js` to operate on
its original value. References only support `toString`, `inspect`, `print`
and `dump`. Non-finite Numbers, BigInt and Symbol results are runtime errors.

Toss Object, Array and Symbol values pass directly to JS. Nil passes as `null`;
direct Block arguments are rejected. Object and Array contents are not copied
or recursively checked. Use `asJSCallback` below for explicit callback adapters.
Promise results are references and are not automatically awaited. Use Toss
`%await` in an explicit async Block, described below. Outer JavaScript `await`
inside `%js` is still unsupported. JS syntax errors are compile-time errors.
JS exceptions are runtime errors at the macro
position and retain the original thrown value as their cause.

```sh
mise exec -- deno task compile examples/javascript.toss -o out/javascript.js
mise exec -- deno run out/javascript.js
```

The compiler uses a pinned Acorn parser; generated files do not depend on it.

Ordinary compiled output embeds `%js` expressions as native functions. It
does not implicitly call `eval` or `Function`, so `%js` itself does not require
`unsafe-eval` in a browser's script policy. Explicit calls to those APIs in
your own JS still follow host policy. The REPL continues to evaluate submitted
strings and requires string compilation. See
[ADR-49](docs/adr/0049-ahead-of-time-javascript-expressions.md).

Ahead-of-time JS must also fit ES module grammar. Using `await` as a variable
name is a compile-time error with rename guidance; `obj.await` and await in
async functions remain valid. Legacy HTML line-comment prefixes are normalized
without rewriting strings, templates or regex literals.
The generated file includes the interop runtime. Host APIs use their normal
permissions and side effects. JS output is not captured by Toss. See
[ADR-38](docs/adr/0038-javascript-expressions.md).

## JavaScript modules

Use `%jsImport('specifier')` to load an ESM namespace as a JS reference. Access
its named or default exports through `%js`:

```text
#path bind: %jsImport('node:path').
%js(module = $path; module.basename('/tmp/hello.txt')) print.

// Deno resolves this pinned npm package when the generated file runs.
#hono bind: %jsImport('npm:hono@4.12.12').
#app bind: %js(module = $hono; new module.Hono()).
```

The argument must be one nonempty literal String with no backslash or ASCII
whitespace/control characters. Bare names, host schemes and absolute URLs are
passed to the host unchanged. Relative paths, root paths and Windows drive
paths are not supported. Bare names use the host's package or import-map setup.

Imports become static namespace imports in the generated ESM file. Identical
specifier strings share one import across bundled Toss files. JS dependencies
initialize before any Toss code, including imports inside uncalled Blocks or
unused Toss dependencies. Compilation does not fetch or execute them. Module
resolution and initialization errors come from the host during ESM loading.
Existing Toss module imports keep their lazy initialization rules.

```sh
mise exec -- deno task compile examples/javascript-imports.toss -o out/javascript-imports.js
mise exec -- deno run --no-config out/javascript-imports.js
mise exec -- deno task compile examples/hono/imports.toss -o out/hono/imports.js
mise exec -- deno run --no-config out/hono/imports.js
```

The Hono import example uses a JS handler to exercise package loading and an
in-memory request. The callback example below uses a Toss handler. Explicit
async Blocks below add Promise waiting inside Toss handlers.
Local macros can generate `%jsImport` at runtime, but cannot load JS modules
during macro expansion. See [ADR-40](docs/adr/0040-static-javascript-imports.md).

## JavaScript callbacks

Convert a Block explicitly with the Prelude message `asJSCallback`:

```text
#callback bind: { n -> $n add: 1 } asJSCallback.
%js(callback = $callback; [1, 2, 3].map(callback).join(',')) print.
```

The adapter is a JS reference. It converts the first N JS arguments for a
Block with N parameters, ignores extra arguments before conversion, and
rejects missing arguments. Explicit `undefined` counts as an argument and
becomes Nil. Ordinary Toss Block calls still require an exact argument count.

Incoming values use the existing JS-to-Toss rules. The result uses the
Toss-to-JS rules: a Response reference returns the original JS Response, Nil
returns `null`, and an ordinary Block result is rejected. Objects and Arrays
are not converted recursively. Promise references can pass through, but the
adapter does not await them or suspend Toss code.

Repeated conversions of the same Block return the same callback and JS
reference. Different Blocks get different callbacks. JS `this` is ignored;
the Block keeps its lexical bindings, `$self`, parent-call context and macro
scope. Each invocation has fresh locals. Body errors propagate to JS unchanged.
An enclosing `%js` still wraps thrown errors as its original cause. Boundary
errors use the first conversion site, including when a cached adapter is reused.

For Hono, a one-parameter Toss Block can use Context and ignore Next:

```text
#handler bind: { context ->
  %js(c = $context; c.text('Hello, Toss!'))
} asJSCallback.
%js(app = $app, handler = $handler; app.get('/', handler)).
```

```sh
mise exec -- deno task compile examples/hono/callbacks.toss -o out/hono/callbacks.js
mise exec -- deno run --no-config out/hono/callbacks.js
```

The complete example uses a Toss handler, path parameters, a JSON response and
native CORS middleware. JS drives the test requests and Promise waiting.
Compile-time macros cannot create host callbacks, but may generate a runtime
conversion. See [ADR-41](docs/adr/0041-javascript-callback-adapters.md).

## Async Blocks and await

Create an async Block with `%async({ parameters -> body })`. It keeps normal
Block messages, lexical bindings, exact arity, `$self` and parent calls. Calling
it starts its body and returns an opaque async result displayed as `<js>`.
Use `%await(expression)` inside that Block to suspend and obtain a value:

```text
#handler bind: %async({ context ->
  #body bind: %await(%js(c = $context; c.req.json())).
  %js(c = $context, body = $body; c.json(body))
}) asJSCallback.
%js(app = $app, handler = $handler; app.post('/echo', handler)).
```

Both forms require an adjacent `(` and one argument; `%async` requires a
literal Block. An await belongs to its directly enclosing async Block. Ordinary
nested Blocks cannot await, even inside an async Block. File-root await and
async Toss module initialization are not supported. Local macros may generate
runtime async forms, but cannot execute them during expansion.

Awaiting a Toss async result preserves its original Toss value and identity,
including Objects, Arrays and Blocks. Awaiting an ordinary value also preserves
it and still suspends. A plain Toss Object's `then` slot is never interpreted
as Promise behavior. A JS reference uses native await/thenable resolution and
the existing JS-to-Toss conversion: a native fulfilled Array stays a JS
reference. The final expression is the Block's Toss result; explicitly await
a nested async result or native Promise when its fulfilled value is needed.

No ordinary message implicitly awaits a result. Inside an async Block, with
`$condition` and `$promise` already bound, await the selected branch and mark
only the asynchronous branch:

```text
%await($condition ifTrue: %async({
  %await($promise)
}) ifFalse: {
  42
})
```

Passing a Toss async result to JS exposes a stable Promise whose fulfilled
value uses Toss-to-JS conversion. `asJSCallback` therefore returns a real
Promise of Response to Hono. Internal Toss values are not forced through JS
conversion until exported. Body errors reject with their Toss source position
and macro trace. Native rejections identify the await site and keep their
original value as cause.

```sh
mise exec -- deno task compile examples/hono/verify.toss -o out/hono/verify.js
mise exec -- deno run --no-config out/hono/verify.js
# Start the sample HTTP server on localhost:8000.
mise exec -- deno task compile examples/hono/main.toss -o out/hono/main.js
mise exec -- deno run --no-config --allow-net=127.0.0.1 out/hono/main.js 8000
```

The [Hono sample app](examples/hono/README.md) uses the reusable adapter and
macro sources in [`lib/hono/`](lib/hono/README.md). Runtime helpers use ordinary
`%import`; shared syntax helpers use `%macroImport`. The user app, server entry
and in-memory verifier keep route policy and expectations outside the library.
It awaits JSON request bodies and middleware
`next()`, handles concurrent requests and malformed JSON, and checks middleware
order and response headers without retaining global request logs.
Cancellation, async collection helpers and language-level exception handling
remain future work. See [ADR-42](docs/adr/0042-explicit-async-blocks.md).

## Expression macros

Define a file-private macro with `%macro(#name, { syntax -> ... }).` before
using it. The Block receives unevaluated token-tree syntax and returns syntax
for one expression:

```text
%macro(#show, { syntax ->
    %`((%,($syntax)) print)
}).

%show(1 add: 2).
```

`%quote(...)` returns literal syntax. Quasiquote uses a percent sign followed
by a backtick and parentheses, as above. Inside quasiquote, `%,(expression)`
inserts one syntax object and `%,@(expression)` inserts an Array of syntax
objects. An empty Array inserts nothing. Include punctuation explicitly:

```text
%macro(#pair, { syntax ->
    #items bind: [%quote(1), %quote(,), %quote(2)].
    %`([%,@($items)])
}).
%pair() dump.
```

Syntax is immutable. `kind` returns `#token` or `#group`; groups receive
`children` and `delimiter`, while tokens receive `spelling`. `children` returns
an Array copy, so normal collection messages can transform syntax sequences.
The delimiter is `'()'`, `'[]'`, `'{}'`, or `''` for a fragment.

Introduced bindings do not capture caller variables. Spliced syntax retains
its scope; introduced free references use the macro's definition scope. Named
Symbol values keep their ordinary identity. Returned macro calls expand
recursively, with source-order lookup in their own syntax scopes. Self-calls
in generated syntax are supported; forward references and direct self-expansion
while preparing a definition are errors.

Each expansion has a fresh compile-time Environment. Core messages and syntax
operations are available; runtime file bindings, host output, JS execution and
module loading are not. Quoted output may contain runtime `%js`, `%import`
and `%super` expressions. Expansion adds no method invocation. Diagnostics
retain source positions and macro expansion paths; compiler execution limits
reject excessive expansion or computation.

Quotation is compile-time only. Nested definitions, built-in replacement and
generated declarations are rejected. Intentional caller capture APIs remain
future work. See
[ADR-39](docs/adr/0039-user-defined-expression-macros.md).

Load a macro-only library explicitly before using its definitions:

```text
// helpers.toss
%macro(#show, { syntax -> %`((%,($syntax)) print) }).

// main.toss
%macroImport('./helpers.toss').
%show(1 add: 2).
```

Macro imports require the file compiler, accept relative `.toss` paths, and
take effect at the import position. Libraries contain only macro declarations;
they have no runtime initialization. All definitions are imported. Repeated
imports of the same canonical file are idempotent; conflicting names are
errors. Library imports inside libraries, aliases and selective exports are
deferred. A library is instantiated in each consumer's macro context; its
generated runtime free references use that consumer's file root. Pass runtime
dependencies explicitly to keep macros reusable. See
[ADR-43](docs/adr/0043-macro-library-imports.md).

```sh
mise exec -- deno task compile examples/macros.toss -o out/macros.js
mise exec -- deno run out/macros.js
```

## ✨ Why Toss?

* **Zero Reserved Keywords:** No `class`, `if`, or `let`. Control flows and declarations are elegantly handled through messages and hygienic macros (`%`).
* **Pure Message Passing:** Computation happens exclusively by tossing messages to objects (dictionaries). Unary, keyword, and block messages handle everything.
* **Pipeline by Default:** The `|>` operator allows data to flow naturally from left to right, injecting results as the final argument of the next message.
* **JavaScript Target:** Compiles to JavaScript with runtime support for message dispatch and `$self`. Use `%js(...)` for explicit JavaScript interop; further optimizations are planned.
* **Algebraic Effects (planned):** Effect handlers and guaranteed cleanup are design ideas, not implemented features.

## 🚀 A Glimpse of the Syntax

This example uses implemented bindings, Array messages, and pipelines.

```
#baseRate bind: 10.
([1, 2, 3, 4, 5] filter: { x -> $($x % 2 == 0) })
    map: { x -> $($x * $baseRate) }
    |> #results bind:.
$results print.
```
