# ADR-57: Value repetition

Numbers, Strings, Booleans, Nil, Arrays, Objects, named Symbols, unique
Symbols, and Blocks receive `repeat:` as a prelude message. The receiver is
the value to repeat. The argument is the count and must be a nonnegative safe
integer Number. Negative zero is a valid zero count. Counts are not coerced.

At runtime there is no additional repetition limit. During compile-time macro
evaluation, each copied slot consumes the macro computation budget, so a large
count can fail with `Macro computation limit exceeded.`

The result is a fresh Array whose length equals the count. Each slot holds the
same receiver value. Nested Arrays and Objects remain shared by reference.
Zero repetitions return `[]`. The operation does not copy the receiver and
does not mutate it.

```text
(3 repeat: 2) print.
([1, 2] repeat: 2) print.
([1, 2, 3] flatMap: { n -> $n repeat: $n }) print.
('ab' repeat: 2) print.
(($Object clone) repeat: 2) print.
```

`(3 repeat: 2)` returns `[3, 3]`. `([1, 2] repeat: 2)` returns
`[[1, 2], [1, 2]]`. Combined with `flatMap:`, the third example returns
`[1, 2, 2, 3, 3, 3]`. Keyword-message arguments are unary expressions, so
`3 repeat: 2 dump.` sends `dump` to `2` and uses that result as the count.
Write `(3 repeat: 2) dump.` to dump the Array.

Receiver and count expressions are evaluated once in normal left-to-right
order. Invalid counts report at the `repeat:` send. Object slots named
`repeat:` take priority over the prelude message, including inherited slots.
`%super` and `perform:withArguments:` follow the usual Object dispatch rules.

JavaScript reference values and async results do not receive `repeat:`.
`%js` results that convert to a String, finite Number, Boolean, or Nil do
receive it. `%js` results that remain JavaScript Arrays, Objects, or
Functions stay JavaScript references and reject `repeat:`. Syntax objects do
not receive `repeat:` during macro evaluation. Compile-time macro evaluation
otherwise supports the same receivers as runtime.

A later version may return a generator from `repeat:` instead of an Array.
That change would be a breaking change. Code that sends Array messages such as
`at:`, `at:put:`, `map:`, `filter:`, `flatMap:`, or `length` to the result,
code that displays the result with `print`, `dump`, or `inspect`, code that
inspects the result during macro evaluation, code that passes the result as a
`perform:withArguments:` argument Array, and code that passes the result to
JavaScript as an Array would need to materialize the generator first. The
change will be recorded with migration instructions before it ships.
