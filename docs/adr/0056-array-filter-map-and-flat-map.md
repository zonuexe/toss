# ADR-56: Array filterMap and flatMap

Arrays will receive `filterMap:` and `flatMap:`, each with a Block argument.
These contracts are agreed independently of their implementation.

For `filterMap:`, each callback must return an Array containing zero or one
element. An empty Array skips the input; a one-element Array adds that element
to the result. Nil is an ordinary value: `[$Nil]` adds Nil, while `[]` skips.
An Array with two or more elements or any non-Array result is an error.

For `flatMap:`, each callback must return an Array. Its immediate elements are
added to the result in order; nested Arrays are retained as values rather than
flattened recursively. A non-Array result is an error. For example, a callback
result of `[1, [2, 3]]` adds `1` and `[2, 3]` to the result.

Both operations check that the argument is a Block even when the receiver is
empty. After evaluating the receiver and argument expressions, they copy the
receiver's slots before invoking the first callback. They invoke the Block once
per copied value from left to right, with that value as its only argument. The
Block uses its ordinary lexical environment and lexical `$self`.

Each returned Array is checked and its elements are added immediately after the
callback returns. Later changes to that Array's slots do not change values
already added. Input and output snapshots are shallow: objects and nested
Arrays remain shared by reference. Neither operation itself mutates the
receiver. Each returns a fresh Array, including for empty input or when no
elements are added.

Block arity is checked by normal invocation, so an incorrect arity fails when
an element invokes the Block but is not checked for an empty receiver. A
callback error or invalid result stops iteration immediately. Errors inside a
callback retain the body's source location; argument, arity, and invalid-result
errors use the operation's message send location.

Examples of callback results, in input order:

| Operation | Callback results | Result |
| --- | --- | --- |
| `filterMap:` | `[1]`, `[]`, `[$Nil]` | `[1, $Nil]` |
| `flatMap:` | `[1, [2, 3]]`, `[]`, `[4]` | `[1, [2, 3], 4]` |

For example, `filterMap:` returning `[1, 2]` and `flatMap:` returning `1` are
errors at their respective message send locations.
