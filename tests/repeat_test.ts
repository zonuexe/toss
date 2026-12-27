import assert from "node:assert/strict";
import { compile } from "../src/compiler.ts";
import { execute, executeJavaScript, text } from "./helpers.ts";

const successes = [
  { source: "(3 repeat: 2) dump.", output: "[3, 3]\n" },
  { source: "([1, 2] repeat: 2) dump.", output: "[[1, 2], [1, 2]]\n" },
  { source: "(3 repeat: 0) dump.", output: "[]\n" },
  { source: "(3 repeat: -0) dump.", output: "[]\n" },
  { source: "('ab' repeat: 2) dump.", output: '["ab", "ab"]\n' },
  { source: "($True repeat: 1) dump.", output: "[true]\n" },
  { source: "($False repeat: 2) dump.", output: "[false, false]\n" },
  { source: "($Nil repeat: 2) dump.", output: "[nil, nil]\n" },
  { source: "(#name repeat: 2) dump.", output: "[#name, #name]\n" },
  {
    source: "({} repeat: 1) dump.",
    output: "[<block>]\n",
  },
  {
    source: "(($Object clone) repeat: 2) dump.",
    output: "[<object>, <object>]\n",
  },
  {
    source: "($Object repeat: 1) dump.",
    output: "[<object>]\n",
  },
  {
    source: "([1, 2, 3] flatMap: { n -> $n repeat: $n }) dump.",
    output: "[1, 2, 2, 3, 3, 3]\n",
  },
  {
    source: "(2 |> 3 repeat:) dump.",
    output: "[3, 3]\n",
  },
  {
    source: "(%js('ab') repeat: 2) dump.",
    output: '["ab", "ab"]\n',
  },
  {
    source: "(%js(3) repeat: 2) dump.",
    output: "[3, 3]\n",
  },
  {
    source: "(%js(true) repeat: 1) dump.",
    output: "[true]\n",
  },
  {
    source: "(%js(null) repeat: 2) dump.",
    output: "[nil, nil]\n",
  },
] as const;

for (const fixture of successes) {
  Deno.test(`repeat: succeeds: ${fixture.source}`, async () => {
    const result = await execute(fixture.source);
    assert.equal(result.code, 0, text(result.stderr));
    assert.equal(text(result.stdout), fixture.output);
    assert.equal(text(result.stderr), "");
  });
}

Deno.test("repeat: unique symbols share identity in the result", async () => {
  const result = await execute(
    "#key bind: $Symbol generateUnique. #repeated bind: ($key repeat: 2). (($repeated at: 0) equals: ($repeated at: 1)) print. $repeated dump.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "true\n[#<unique>, #<unique>]\n");
});

Deno.test("repeat: returns a fresh array and shares the receiver", async () => {
  const result = await execute(
    "#a bind: [1]. #first bind: ($a repeat: 2). #second bind: ($a repeat: 2). %js(first = $first, second = $second, a = $a; first !== second && first !== a) print. ($first at: 0) at: 0 put: 9. ($a at: 0) print. (($second at: 1) at: 0) print.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "true\n9\n9\n");
});

Deno.test("repeat: shares object receivers by reference", async () => {
  const result = await execute(
    "#o bind: $Object clone. $o at: 'n' put: 1. #repeated bind: ($o repeat: 2). (($repeated at: 0) at: 'n' put: 7). (($repeated at: 1) at: 'n') print.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "7\n");
});

Deno.test("repeat: object slots take priority", async () => {
  const result = await execute(
    "#o bind: $Object clone. $o at: 'repeat:' put: { n -> 'slot' }. ($o repeat: 2) print. (($Object clone) repeat: 2) dump.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "slot\n[<object>, <object>]\n");
});

Deno.test("repeat: inherited object slots take priority", async () => {
  const result = await execute(
    "#parent bind: $Object clone. $parent at: 'repeat:' put: { n -> 'parent' }. #child bind: $parent clone. ($child repeat: 2) print.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "parent\n");
});

Deno.test("repeat: super falls through to the prelude message", async () => {
  const result = await execute(
    "#child bind: $Object clone. $child at: 'repeat:' put: { n -> %super($n) }. ($child repeat: 2) dump.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "[<object>, <object>]\n");
});

Deno.test("repeat: perform:withArguments: uses the prelude message", async () => {
  const result = await execute(
    "#o bind: $Object clone. ($o perform: 'repeat:' withArguments: [2]) dump.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "[<object>, <object>]\n");
});

Deno.test("repeat: perform:withArguments: checks arity", async () => {
  const result = await execute(
    "#o bind: $Object clone. $o perform: 'repeat:' withArguments: [].",
  );
  assert.notEqual(result.code, 0);
  assert.ok(
    text(result.stderr).includes(
      'Message "repeat:" expects 1 argument(s), received 0.',
    ),
    text(result.stderr),
  );
});

Deno.test("repeat: evaluates receiver and count once in order", async () => {
  const result = await execute(
    "#receiver bind: { 'receiver' print. 3 }. #count bind: { 'count' print. 2 }. (($receiver value) repeat: ($count value)) dump.",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "receiver\ncount\n[3, 3]\n");
});

Deno.test("repeat: a following unary message binds to the count", async () => {
  const result = await execute("3 repeat: 2 dump.");
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "2\n");
});

Deno.test("repeat: awaited async results receive the prelude message", async () => {
  const result = await execute(
    "#pending bind: (%async({ 3 }) value). #runner bind: %async({ (%await($pending) repeat: 2) dump }). #callback bind: $runner asJSCallback. %js(callback = $callback; callback()).",
  );
  assert.equal(result.code, 0, text(result.stderr));
  assert.equal(text(result.stdout), "[3, 3]\n");
});

const failures = [
  {
    source: "(3 repeat: -1).",
    reason: "Nonnegative safe integer required.",
  },
  {
    source: "(3 repeat: 1.5).",
    reason: "Nonnegative safe integer required.",
  },
  {
    source: "(3 repeat: 9007199254740992).",
    reason: "Nonnegative safe integer required.",
  },
  {
    source: "(3 repeat: 'bad').",
    reason: "Number argument required.",
  },
  {
    source: "(%js(Math) repeat: 2).",
    reason: 'Unknown message "repeat:" for JS reference.',
  },
  {
    source: "(%js([1, 2]) repeat: 2).",
    reason: 'Unknown message "repeat:" for JS reference.',
  },
  {
    source: "#pending bind: (%async({ 3 }) value). ($pending repeat: 2).",
    reason: 'Unknown message "repeat:" for JS reference.',
  },
] as const;

for (const fixture of failures) {
  Deno.test(`repeat: reports failure: ${fixture.source}`, async () => {
    const result = await execute(fixture.source);
    assert.notEqual(result.code, 0);
    assert.ok(
      text(result.stderr).includes(fixture.reason),
      text(result.stderr),
    );
  });
}

Deno.test("repeat: count errors use the send location", async () => {
  const result = await execute("'before' print.\n  3 repeat: 1.5.");
  assert.notEqual(result.code, 0);
  assert.ok(
    text(result.stderr).includes(
      "fixture.toss:2:5: RuntimeError: Nonnegative safe integer required.",
    ),
    text(result.stderr),
  );
  assert.equal(text(result.stdout), "before\n");
});

Deno.test("tree-shaken prelude keeps repeat: for each receiver type", async () => {
  for (
    const [source, output] of [
      ["(3 repeat: 2) dump.", "[3, 3]\n"],
      ["('ab' repeat: 2) dump.", '["ab", "ab"]\n'],
      ["($True repeat: 1) dump.", "[true]\n"],
      ["($Nil repeat: 2) dump.", "[nil, nil]\n"],
      ["(#name repeat: 2) dump.", "[#name, #name]\n"],
      ["({} repeat: 1) dump.", "[<block>]\n"],
      ["(($Object clone) repeat: 2) dump.", "[<object>, <object>]\n"],
      ["([1, 2] repeat: 2) dump.", "[[1, 2], [1, 2]]\n"],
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
