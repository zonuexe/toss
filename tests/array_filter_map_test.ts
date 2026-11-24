import assert from "node:assert/strict";
import { execute, text } from "./helpers.ts";

const cases = [
  [
    "filterMap retains Nil and skips empty results",
    "#r bind: ([1, 2, 3] filterMap: { x -> ($x equals: 2) ifTrue: { [] } ifFalse: { ($x equals: 3) ifTrue: { [$Nil] } ifFalse: { [$x] } } }). $r dump.",
    "[1, nil]\n",
  ],
  [
    "flatMap flattens one level in order",
    "([1, 2] flatMap: { x -> [$x, [$x]] }) dump.",
    "[1, [1], 2, [2]]\n",
  ],
  [
    "filterMap captures each returned array immediately",
    "#a bind: [0]. #r bind: ([1, 2] filterMap: { x -> $a at: 0 put: $x. $a }). $r dump.",
    "[1, 2]\n",
  ],
  [
    "flatMap captures each returned array immediately",
    "#a bind: [0, 9]. #r bind: ([1, 2] flatMap: { x -> $a at: 0 put: $x. $a }). $r dump.",
    "[1, 9, 2, 9]\n",
  ],
  [
    "filterMap snapshots input and shares nested references",
    "#a bind: [0]. #source bind: [$a, 2]. #r bind: ($source filterMap: { x -> $source at: 1 put: 9. [$x] }). ($r at: 0) at: 0 put: 7. ($a at: 0) print. ($r at: 1) print.",
    "7\n2\n",
  ],
  [
    "flatMap snapshots input and shares nested references",
    "#a bind: [0]. #source bind: [$a, 2]. #r bind: ($source flatMap: { x -> $source at: 1 put: 9. [$x] }). ($r at: 0) at: 0 put: 7. ($a at: 0) print. ($r at: 1) print.",
    "7\n2\n",
  ],
] as const;

for (const [name, source, output] of cases) {
  Deno.test(name, async () => {
    const result = await execute(source);
    assert.equal(result.code, 0, text(result.stderr));
    assert.equal(text(result.stdout), output);
  });
}

for (const operation of ["filterMap:", "flatMap:"] as const) {
  Deno.test(`${operation} returns fresh arrays for empty, skipped, and retained inputs`, async () => {
    const result = await execute(
      `#empty bind: []. #a bind: ($empty ${operation} { x -> [] }). #b bind: ($empty ${operation} { x -> [] }). #source bind: [1]. #skipped bind: ($source ${operation} { x -> [] }). #retained bind: ($source ${operation} { x -> [$x] }). %js(empty = $empty, a = $a, b = $b, source = $source, skipped = $skipped, retained = $retained; a !== empty && b !== empty && a !== b && skipped !== source && retained !== source) print. $retained at: 0 put: 9. ($source at: 0) print.`,
    );
    assert.equal(result.code, 0, text(result.stderr));
    assert.equal(text(result.stdout), "true\n1\n");
  });

  Deno.test(`${operation} snapshots after evaluating the callback expression`, async () => {
    const result = await execute(
      `#source bind: [1, 2]. #make bind: { $source at: 0 put: 7. { x -> [$x] } }. ($source ${operation} $make value) dump.`,
    );
    assert.equal(result.code, 0, text(result.stderr));
    assert.equal(text(result.stdout), "[7, 2]\n");
  });

  Deno.test(`${operation} callbacks retain lexical self`, async () => {
    const result = await execute(
      `#parent bind: $Object clone. $parent at: 'name' put: 'parent'. $parent at: 'run' put: { [1] ${operation} { x -> [$self name] } }. #child bind: $parent clone. $child at: 'name' put: 'child'. ($child run) dump.`,
    );
    assert.equal(result.code, 0, text(result.stderr));
    assert.equal(text(result.stdout), '["child"]\n');
  });

  Deno.test(`${operation} validates blocks and invokes arity only for elements`, async () => {
    const invalid = await execute(`[] ${operation} 1.`);
    assert.notEqual(invalid.code, 0);
    assert.match(
      text(invalid.stderr),
      /fixture\.toss:1:4: RuntimeError: Block argument required\./,
    );
    const empty = await execute(`[] ${operation} { a, b -> [] }.`);
    assert.equal(empty.code, 0, text(empty.stderr));
    const nonempty = await execute(`[1] ${operation} { a, b -> [] }.`);
    assert.notEqual(nonempty.code, 0);
    assert.match(
      text(nonempty.stderr),
      /fixture\.toss:1:5: RuntimeError: Block expects 2 argument\(s\), received 1\./,
    );
  });

  Deno.test(`${operation} preserves callback error location and stops`, async () => {
    const result = await execute(
      `[1, 2, 3] ${operation} { x ->\n  $x print.\n  ($x equals: 2) ifTrue: { $missing } ifFalse: { [] }\n}.`,
    );
    assert.notEqual(result.code, 0);
    assert.equal(text(result.stdout), "1\n2\n");
    assert.match(
      text(result.stderr),
      /fixture\.toss:3:28: RuntimeError: Unbound name "missing"\./,
    );
  });
}

for (
  const [operation, invalid, message] of [
    ["filterMap:", "1", "Array result with at most one element required"],
    ["filterMap:", "[1, 2]", "Array result with at most one element required"],
    ["flatMap:", "$Nil", "Array result required"],
  ] as const
) {
  Deno.test(`${operation} rejects ${invalid} at the send and stops`, async () => {
    const result = await execute(
      `'before' print.\n  [1, 2, 3] ${operation} { x -> $x print. ($x equals: 2) ifTrue: { ${invalid} } ifFalse: { [] } }.`,
    );
    assert.notEqual(result.code, 0);
    assert.equal(text(result.stdout), "before\n1\n2\n");
    assert.ok(
      text(result.stderr).includes(
        `fixture.toss:2:13: RuntimeError: ${message}.`,
      ),
    );
  });
}
