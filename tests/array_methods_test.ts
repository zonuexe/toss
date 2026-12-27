import assert from "node:assert/strict";
import { compile } from "../src/compiler.ts";
import { execute, executeJavaScript, text } from "./helpers.ts";

const successes = [
  { source: "([1, 2, 3] join: ',') print.", output: "1,2,3\n" },
  { source: "([] join: ',') dump.", output: '""\n' },
  { source: "([['a'] , ['b']] join: '-') print.", output: '["a"]-["b"]\n' },
  { source: "([1, 2] concat: [3, 4]) dump.", output: "[1, 2, 3, 4]\n" },
  { source: "([1, 2] includes: 2) print.", output: "true\n" },
  { source: "([1, 2] includes: 3) print.", output: "false\n" },
  { source: "([1, 2, 1] indexOf: 1) print.", output: "0\n" },
  { source: "([1, 2] indexOf: 3) dump.", output: "nil\n" },
  { source: "([1, 2, 3] reverse) dump.", output: "[3, 2, 1]\n" },
  { source: "([1, 2, 3, 4] slice: 1 to: 3) dump.", output: "[2, 3]\n" },
  { source: "([1, 2] first) print.", output: "1\n" },
  { source: "([1, 2] last) print.", output: "2\n" },
  { source: "([] isEmpty) print.", output: "true\n" },
  { source: "([1] isEmpty) print.", output: "false\n" },
  {
    source: "([1, 2] find: { n -> $n equals: 2 }) print.",
    output: "2\n",
  },
  { source: "([1, 2] find: { n -> $False }) dump.", output: "nil\n" },
  { source: "([1, 2] any: { n -> $n equals: 2 }) print.", output: "true\n" },
  { source: "([] any: { n -> $True }) print.", output: "false\n" },
  {
    source: "([1, 2] all: { n -> $n greaterThan: 0 }) print.",
    output: "true\n",
  },
  { source: "([] all: { n -> $False }) print.", output: "true\n" },
] as const;

for (const fixture of successes) {
  Deno.test(`array methods succeed: ${fixture.source}`, async () => {
    const result = await execute(fixture.source);
    assert.equal(result.code, 0, text(result.stderr));
    assert.equal(text(result.stdout), fixture.output);
    assert.equal(text(result.stderr), "");
  });
}

Deno.test("join: converts elements with toString", async () => {
  const result = await execute(
    "(['a', 2, $Nil, $True] join: '|') print.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "a|2|nil|true\n");
});

Deno.test("concat: and reverse return fresh arrays and share nested values", async () => {
  const result = await execute(
    "#inner bind: [1]. #source bind: [$inner]. #joined bind: ($source concat: []). #reversed bind: ($source reverse). %js(source = $source, joined = $joined, reversed = $reversed; joined !== source && reversed !== source) print. ($joined at: 0) at: 0 put: 9. ($inner at: 0) print.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "true\n9\n");
});

Deno.test("each: visits a snapshot and returns the receiver", async () => {
  const result = await execute(
    "#source bind: [1, 2]. #result bind: ($source each: { n -> $n print. $source at: 1 put: 8 }). %js(source = $source, result = $result; source === result) print. ($source at: 1) print.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "1\n2\ntrue\n8\n");
});

Deno.test("includes: matches arrays by identity", async () => {
  const result = await execute(
    "#inner bind: [1]. #other bind: [1]. ([ $inner ] includes: $inner) print. ([ $inner ] includes: $other) print.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "true\nfalse\n");
});

const failures = [
  { source: "([1] join: 1).", reason: "String argument required." },
  { source: "([1] concat: 1).", reason: "Array argument required." },
  { source: "([] first).", reason: "Array is empty." },
  { source: "([] last).", reason: "Array is empty." },
  {
    source: "([1] slice: 2 to: 1).",
    reason: "Array slice is out of bounds.",
  },
  {
    source: "([1] find: { n -> 1 }).",
    reason: "Boolean result required.",
  },
  { source: "([] each: 1).", reason: "Block argument required." },
] as const;

for (const fixture of failures) {
  Deno.test(`array methods fail: ${fixture.source}`, async () => {
    const result = await execute(fixture.source);
    assert.notEqual(result.code, 0);
    assert.ok(
      text(result.stderr).includes(fixture.reason),
      text(result.stderr),
    );
  });
}

Deno.test("tree-shaken prelude keeps join: and split:", async () => {
  for (
    const [source, output] of [
      ["([1, 2] join: ',') print.", "1,2\n"],
      ["('a,b' split: ',') dump.", '["a", "b"]\n'],
    ] as const
  ) {
    const full = await executeJavaScript(compile(source, "fixture.toss"));
    const optimized = await executeJavaScript(
      compile(source, "fixture.toss", { treeShakePrelude: true }),
    );
    assert.equal(full.code, 0, text(full.stderr));
    assert.equal(text(full.stdout), output);
    assert.equal(optimized.code, full.code);
    assert.equal(text(optimized.stdout), text(full.stdout));
  }
});
