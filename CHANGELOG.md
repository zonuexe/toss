# Changelog

All notable changes are recorded here. Before 1.0, breaking changes require migration instructions. Published versions are immutable.

## [Unreleased]

### Added

- Prepare 0.0.1 as the first development milestone for `@tosslang/toss`, with explicit compiler, virtual-source compiler, REPL core and CLI entrypoints.
- Provide `--help` and `--version` for the compiler, runtime generator and terminal REPL.
- Document Deno 2.9.7 on macOS as the initial compiler host, with generated JavaScript targeting Deno and browser ESM.
- Add `repeat:` so Numbers, Strings, Booleans, Nil, Arrays, Objects, named Symbols, unique Symbols, and Blocks can produce a fresh Array of themselves. JavaScript references and async results reject `repeat:`. Object slots named `repeat:` take priority. A later version may return a generator instead; that change would break callers that send Array messages to the result, display it with `print`, `dump`, or `inspect`, inspect it during macro evaluation, pass it as a `perform:withArguments:` argument Array, or pass it to JavaScript as an Array, and it will be recorded with migration instructions.
- Add Array messages `join:`, `concat:`, `includes:`, `indexOf:`, `reverse`, `slice:to:`, `first`, `last`, `isEmpty`, `each:`, `find:`, `any:`, and `all:`.
- Add String messages `length`, `at:`, `split:`, `concat:`, `includes:`, `startsWith:`, `endsWith:`, `indexOf:`, `trim`, `toUpper`, `toLower`, `replace:with:`, `slice:to:`, and `isEmpty`.

### Fixed

- Reject unknown terminal REPL command-line arguments instead of silently starting a session.
- Correct language-tour binding references and distinguish deferred effects, cleanup and collection proposals from implemented behavior.

### Migration to 0.0.1

This is the first packaged release, so there is no previous published version to migrate. Checkout users can use the pinned JSR commands after publication; keep existing `deno task` workflows for repository examples. Use only documented exports, and regenerate external runtimes and applications together. Scripts that passed ignored arguments to the REPL must remove them or use `--help`/`--version` alone.

The 0.0.1 publication date and immutable tag are recorded only after publication is verified. 0.0.2 is reserved for a necessary correction, not a scheduled release.
