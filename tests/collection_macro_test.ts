import assert from "node:assert/strict";
import { TossSyntaxError } from "../src/diagnostic.ts";
import { evaluateMacroExpressions } from "../src/macro_evaluate.ts";
import { parse } from "../src/parser.ts";

function evaluate(source: string) {
  return evaluateMacroExpressions(parse(source, "collections.toss"));
}

Deno.test("compile-time array join, concat, and search", () => {
  assert.equal(evaluate("([1, 2, 3] join: ',')."), "1,2,3");
  assert.deepEqual(evaluate("([1] concat: [2])."), [1, 2]);
  assert.equal(evaluate("([1, 2] includes: 2)."), true);
  assert.equal(evaluate("([1, 2] indexOf: 3)."), null);
  assert.deepEqual(evaluate("([1, 2, 3] reverse)."), [3, 2, 1]);
  assert.deepEqual(evaluate("([1, 2, 3] slice: 1 to: 3)."), [2, 3]);
  assert.equal(evaluate("([1, 2] first)."), 1);
  assert.equal(evaluate("([1, 2] last)."), 2);
  assert.equal(evaluate("([] isEmpty)."), true);
  assert.equal(evaluate("([1, 2] find: { n -> $n equals: 2 })."), 2);
  assert.equal(evaluate("([1, 2] any: { n -> $n equals: 2 })."), true);
  assert.equal(evaluate("([1, 2] all: { n -> $n greaterThan: 0 })."), true);
});

Deno.test("compile-time string split and search", () => {
  assert.equal(evaluate("'ab' length."), 2);
  assert.equal(evaluate("'ab' at: 0."), "a");
  assert.deepEqual(evaluate("'a,b' split: ','."), ["a", "b"]);
  assert.equal(evaluate("'ab' concat: 'c'."), "abc");
  assert.equal(evaluate("'abc' includes: 'b'."), true);
  assert.equal(evaluate("'abc' startsWith: 'ab'."), true);
  assert.equal(evaluate("'abc' endsWith: 'c'."), true);
  assert.equal(evaluate("'abc' indexOf: 'z'."), null);
  assert.equal(evaluate("'  a  ' trim."), "a");
  assert.equal(evaluate("'Ab' toUpper."), "AB");
  assert.equal(evaluate("'Ab' toLower."), "ab");
  assert.equal(evaluate("'aa' replace: 'a' with: 'b'."), "bb");
  assert.equal(evaluate("'abcd' slice: 1 to: 3."), "bc");
  assert.equal(evaluate("'' isEmpty."), true);
});

Deno.test("compile-time collection methods reject invalid arguments", () => {
  for (
    const [source, reason] of [
      ["([1] join: 1).", "String argument required."],
      ["([] first).", "Array is empty."],
      ["('a' split: '').", "Nonempty String separator required."],
      ["('a' at: 1).", "String index is out of bounds."],
    ] as const
  ) {
    assert.throws(
      () => evaluate(source),
      (error: unknown) => {
        assert.ok(error instanceof TossSyntaxError);
        assert.equal(error.reason, reason);
        return true;
      },
    );
  }
});
