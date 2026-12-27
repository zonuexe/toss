# ADR-58: Array and String methods

Arrays and Strings receive additional prelude messages for common collection
and text work. Native JavaScript methods remain unavailable as Toss messages.

## Arrays

Arrays receive `join:`, `concat:`, `includes:`, `indexOf:`, `reverse`,
`slice:to:`, `first`, `last`, `isEmpty`, `each:`, `find:`, `any:`, and `all:`.

`join:` requires a String separator. It snapshots the receiver, sends
`toString` to each element from left to right, and joins those strings. An
empty Array returns `''`. A non-string `toString` result is an error.

`concat:` requires an Array argument and returns a fresh Array of the
receiver's slots followed by the argument's slots. Nested values stay shared.

`includes:` and `indexOf:` compare with SameValueZero: `NaN` matches `NaN`,
and `-0` matches `0`. Objects and Arrays match by identity. `indexOf:` returns
the first matching index, or Nil when no slot matches.

`reverse` returns a fresh reversed Array. `slice:to:` takes a start index and
an exclusive end index. Both indexes must be nonnegative safe integers,
`start` must not exceed `end`, and `end` must not exceed the length. The
result is a fresh Array.

`first` and `last` return the first or last slot. An empty Array raises
`Array is empty.` `isEmpty` returns a Boolean.

`each:`, `find:`, `any:`, and `all:` require a Block. They snapshot the
receiver and invoke the Block once per copied value from left to right.
`each:` returns the original receiver. `find:` returns the first value whose
Block returns true, or Nil when none match. `any:` and `all:` require Boolean
Block results. An empty Array makes `any:` false and `all:` true.

## Strings

Strings receive `length`, `at:`, `split:`, `concat:`, `includes:`,
`startsWith:`, `endsWith:`, `indexOf:`, `trim`, `toUpper`, `toLower`,
`replace:with:`, `slice:to:`, and `isEmpty`.

Indexes and lengths count UTF-16 code units. `at:` returns a String of one
code unit. `split:` requires a nonempty String separator and returns a fresh
Array of Strings, keeping empty fields. `concat:` requires a String and
returns a new String. Search messages use literal substrings, not patterns.
`indexOf:` returns Nil when the substring is absent. `trim` removes leading
and trailing Unicode whitespace. `toUpper` and `toLower` use the default
Unicode case mapping. `replace:with:` replaces every non-overlapping
occurrence of a nonempty search String. `slice:to:` uses the same bounds
rules as Array slices and returns a new String.

Compile-time macro evaluation supports the same messages.