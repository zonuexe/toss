import assert from "node:assert/strict";
import { TossSyntaxError } from "../src/diagnostic.ts";
import { compile } from "../src/compiler.ts";
import { evaluateMacroExpressions } from "../src/macro_evaluate.ts";
import { parse } from "../src/parser.ts";

function evaluate(source: string) {
  return evaluateMacroExpressions(parse(source, "vm.toss"));
}

for (
  const [name, source, expected] of [
    ["number", "(3 repeat: 2) inspect.", "[3, 3]"],
    ["array", "([1, 2] repeat: 2) inspect.", "[[1, 2], [1, 2]]"],
    ["zero", "(3 repeat: 0) inspect.", "[]"],
    ["negative zero", "(3 repeat: -0) inspect.", "[]"],
    ["string", "('ab' repeat: 2) inspect.", '["ab", "ab"]'],
    ["boolean", "($False repeat: 2) inspect.", "[false, false]"],
    ["nil", "($Nil repeat: 2) inspect.", "[nil, nil]"],
    ["symbol", "(#name repeat: 2) inspect.", "[#name, #name]"],
    [
      "unique symbol",
      "#key bind: $Symbol generateUnique. #repeated bind: (($key repeat: 2)). (($repeated at: 0) equals: ($repeated at: 1)).",
      true,
    ],
    ["block", "({} repeat: 1) inspect.", "[<block>]"],
    ["object", "(($Object clone) repeat: 2) inspect.", "[<object>, <object>]"],
    [
      "flatMap",
      "([1, 2, 3] flatMap: { n -> $n repeat: $n }) inspect.",
      "[1, 2, 2, 3, 3, 3]",
    ],
    [
      "object slot",
      "#o bind: $Object clone. $o at: 'repeat:' put: { n -> 'slot' }. $o repeat: 2.",
      "slot",
    ],
    [
      "inherited slot",
      "#parent bind: $Object clone. $parent at: 'repeat:' put: { n -> 'parent' }. #child bind: $parent clone. $child repeat: 2.",
      "parent",
    ],
    [
      "super",
      "#child bind: $Object clone. $child at: 'repeat:' put: { n -> %super($n) }. ($child repeat: 2) inspect.",
      "[<object>, <object>]",
    ],
    [
      "perform",
      "#o bind: $Object clone. ($o perform: 'repeat:' withArguments: [2]) inspect.",
      "[<object>, <object>]",
    ],
    [
      "shared array",
      "#a bind: [1]. #r bind: ($a repeat: 2). ($r at: 0) at: 0 put: 9. $r inspect.",
      "[[9], [9]]",
    ],
  ] as const
) {
  Deno.test(`compile-time repeat: ${name}`, () => {
    assert.equal(evaluate(source), expected);
  });
}

for (
  const [source, reason] of [
    ["1.\n  3 repeat: 1.5.", "Nonnegative safe integer required."],
    ["3 repeat: -1.", "Nonnegative safe integer required."],
    ["3 repeat: 'bad'.", "Number argument required."],
  ] as const
) {
  Deno.test(`compile-time repeat: reports ${reason} for ${source}`, () => {
    assert.throws(
      () => evaluate(source),
      (error: unknown) => {
        assert.ok(error instanceof TossSyntaxError);
        assert.equal(error.reason, reason);
        return true;
      },
    );
  });
}

Deno.test("compile-time repeat: reports invalid counts at the send", () => {
  assert.throws(
    () => evaluate("1.\n  3 repeat: 1.5."),
    (error: unknown) => {
      assert.ok(error instanceof TossSyntaxError);
      assert.equal(error.reason, "Nonnegative safe integer required.");
      assert.deepEqual(error.location, {
        file: "vm.toss",
        line: 2,
        column: 5,
      });
      return true;
    },
  );
});

Deno.test("compile-time repeat: Syntax rejects keyword messages", () => {
  assert.throws(
    () =>
      compile(
        "%macro(#r, { s -> ($s repeat: 2) }). %r(1).",
        "fixture.toss",
      ),
    (error: unknown) => {
      assert.ok(error instanceof TossSyntaxError);
      assert.equal(error.reason, "Message repeat: takes no arguments.");
      return true;
    },
  );
});

Deno.test("compile-time repeat: follows the macro computation budget", () => {
  assert.throws(
    () => evaluate("(3 repeat: 100000) length."),
    (error: unknown) => {
      assert.ok(error instanceof TossSyntaxError);
      assert.equal(error.reason, "Macro computation limit exceeded.");
      return true;
    },
  );
});
