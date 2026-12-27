import assert from "node:assert/strict";
import { execute, text } from "./helpers.ts";

const successes = [
  { source: "'ab' length print.", output: "2\n" },
  { source: "('ab' at: 1) print.", output: "b\n" },
  { source: "('a,b,c' split: ',') dump.", output: '["a", "b", "c"]\n' },
  { source: "('a,,b' split: ',') dump.", output: '["a", "", "b"]\n' },
  { source: "('ab' concat: 'cd') print.", output: "abcd\n" },
  { source: "('abc' includes: 'b') print.", output: "true\n" },
  { source: "('abc' startsWith: 'ab') print.", output: "true\n" },
  { source: "('abc' endsWith: 'bc') print.", output: "true\n" },
  { source: "('abc' indexOf: 'b') print.", output: "1\n" },
  { source: "('abc' indexOf: 'z') dump.", output: "nil\n" },
  { source: "('  ab  ' trim) print.", output: "ab\n" },
  { source: "('Ab' toUpper) print.", output: "AB\n" },
  { source: "('Ab' toLower) print.", output: "ab\n" },
  { source: "('a-b-a' replace: 'a' with: 'x') print.", output: "x-b-x\n" },
  { source: "('abcd' slice: 1 to: 3) print.", output: "bc\n" },
  { source: "('' isEmpty) print.", output: "true\n" },
  { source: "('a' isEmpty) print.", output: "false\n" },
] as const;

for (const fixture of successes) {
  Deno.test(`string methods succeed: ${fixture.source}`, async () => {
    const result = await execute(fixture.source);
    assert.equal(result.code, 0, text(result.stderr));
    assert.equal(text(result.stdout), fixture.output);
    assert.equal(text(result.stderr), "");
  });
}

const failures = [
  { source: "'ab' at: 2.", reason: "String index is out of bounds." },
  {
    source: "'ab' at: -1.",
    reason: "String index must be a nonnegative safe integer.",
  },
  { source: "'a,b' split: ''.", reason: "Nonempty String separator required." },
  { source: "'a,b' split: 1.", reason: "String argument required." },
  { source: "'ab' concat: 1.", reason: "String argument required." },
  {
    source: "'ab' replace: '' with: 'x'.",
    reason: "Nonempty String search required.",
  },
  {
    source: "'ab' slice: 2 to: 1.",
    reason: "String slice is out of bounds.",
  },
] as const;

for (const fixture of failures) {
  Deno.test(`string methods fail: ${fixture.source}`, async () => {
    const result = await execute(fixture.source);
    assert.notEqual(result.code, 0);
    assert.ok(
      text(result.stderr).includes(fixture.reason),
      text(result.stderr),
    );
  });
}
