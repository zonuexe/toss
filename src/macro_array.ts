import type { MacroContext, MacroValue } from "./macro_value.ts";
import { TossSyntaxError } from "./diagnostic.ts";
import { invokeMacroBlock, performMacro } from "./macro_primitive.ts";
import { performMacroRepeat } from "./macro_repeat.ts";

const fail = (context: MacroContext, reason: string): never => {
  throw new TossSyntaxError(context.location, reason);
};
export function performMacroArray(
  receiver: MacroValue[],
  name: string,
  args: readonly MacroValue[],
  context: MacroContext,
): MacroValue {
  if (name === "repeat:") {
    return performMacroRepeat(receiver, args, context);
  }
  if (
    name === "length" || name === "toString" || name === "inspect" ||
    name === "first" || name === "last" || name === "isEmpty" ||
    name === "reverse"
  ) {
    if (args.length) {
      return fail(context, `Message ${name} takes no arguments.`);
    }
    if (name === "length") return receiver.length;
    if (name === "isEmpty") return receiver.length === 0;
    if (name === "reverse") return receiver.slice().reverse();
    if (name === "first" || name === "last") {
      if (receiver.length === 0) return fail(context, "Array is empty.");
      return (name === "first" ? receiver[0] : receiver[receiver.length - 1]) ??
        null;
    }
    return inspect(receiver, context);
  }
  if (
    name === "join:" || name === "concat:" || name === "includes:" ||
    name === "indexOf:" || name === "slice:to:"
  ) {
    const expected = name === "slice:to:" ? 2 : 1;
    if (args.length !== expected) {
      return fail(context, `Message ${name} expects ${expected} argument(s).`);
    }
    if (name === "join:") {
      const separator = args[0];
      if (typeof separator !== "string") {
        return fail(context, "String argument required.");
      }
      const parts: string[] = [];
      for (const value of receiver.slice()) {
        context.state.consume(context.location);
        const text = performMacro(value, "toString", [], context);
        if (typeof text !== "string") {
          return fail(context, "toString must return a string.");
        }
        parts.push(text);
      }
      return parts.join(separator);
    }
    if (name === "concat:") {
      const other = args[0];
      if (!Array.isArray(other)) {
        return fail(context, "Array argument required.");
      }
      return receiver.slice().concat(other.slice());
    }
    if (name === "includes:" || name === "indexOf:") {
      const values = receiver.slice();
      const target = args[0] ?? null;
      for (let index = 0; index < values.length; index++) {
        if (sameValueZero(values[index] ?? null, target)) {
          return name === "includes:" ? true : index;
        }
      }
      return name === "includes:" ? false : null;
    }
    const start = args[0];
    const end = args[1];
    sliceBounds(receiver.length, start, end, context, "Array");
    return receiver.slice(start as number, end as number);
  }
  if (
    name === "each:" || name === "find:" || name === "any:" || name === "all:"
  ) {
    if (args.length !== 1) {
      return fail(context, `Message ${name} expects 1 argument(s).`);
    }
    const callback = args[0];
    if (callback === undefined || !isBlock(callback)) {
      return fail(context, "Block argument required.");
    }
    const snapshot = [...receiver];
    for (const value of snapshot) {
      context.state.consume(context.location);
      const mapped = invokeMacroBlock(callback, [value], context);
      if (name === "each:") continue;
      if (typeof mapped !== "boolean") {
        return fail(context, "Boolean result required.");
      }
      if (name === "find:" && mapped) return value;
      if (name === "any:" && mapped) return true;
      if (name === "all:" && !mapped) return false;
    }
    if (name === "each:") return receiver;
    if (name === "find:") return null;
    return name === "all:";
  }
  if (name === "at:" || name === "at:put:") {
    const expected = name === "at:" ? 1 : 2;
    if (args.length !== expected) {
      return fail(context, `Message ${name} expects ${expected} argument(s).`);
    }
    const index = args[0];
    if (
      typeof index !== "number" || !Number.isSafeInteger(index) || index < 0
    ) return fail(context, "Array index must be a nonnegative safe integer.");
    if (index >= receiver.length) {
      return fail(context, "Array index is out of bounds.");
    }
    if (name === "at:") return receiver[index] ?? null;
    const value = args[1] ?? null;
    receiver[index] = value;
    return value;
  }
  if (
    name === "map:" || name === "filter:" || name === "filterMap:" ||
    name === "flatMap:" || name === "reduce:with:"
  ) {
    const expected = name === "reduce:with:" ? 2 : 1;
    if (args.length !== expected) {
      return fail(context, `Message ${name} expects ${expected} argument(s).`);
    }
    const callback = args[expected - 1];
    if (callback === undefined || !isBlock(callback)) {
      return fail(context, "Block argument required.");
    }
    const snapshot = [...receiver];
    if (name === "reduce:with:") {
      let result = args[0] ?? null;
      for (const value of snapshot) {
        context.state.consume(context.location);
        result = invokeMacroBlock(callback, [result, value], context);
      }
      return result;
    }
    const result: MacroValue[] = [];
    for (const value of snapshot) {
      context.state.consume(context.location);
      const mapped = invokeMacroBlock(callback, [value], context);
      if (name === "map:") result.push(mapped);
      else if (name === "filterMap:" || name === "flatMap:") {
        if (
          !Array.isArray(mapped) || (name === "filterMap:" && mapped.length > 1)
        ) {
          return fail(
            context,
            name === "filterMap:"
              ? "Array result with at most one element required."
              : "Array result required.",
          );
        }
        for (const element of mapped) result.push(element);
      } else if (typeof mapped !== "boolean") {
        return fail(context, "Boolean result required.");
      } else if (mapped) result.push(value);
    }
    return result;
  }
  return fail(context, `Unsupported Array message ${name}.`);
}
function isBlock(
  value: MacroValue,
): value is
  | import("./macro_value.ts").MacroBlock
  | import("./macro_value.ts").MacroNative {
  return value !== null && typeof value === "object" && "kind" in value &&
    (value.kind === "macroBlock" || value.kind === "macroNative");
}
function sameValueZero(left: MacroValue, right: MacroValue): boolean {
  return left === right ||
    (typeof left === "number" && typeof right === "number" &&
      Number.isNaN(left) && Number.isNaN(right));
}

function sliceBounds(
  length: number,
  start: MacroValue | undefined,
  end: MacroValue | undefined,
  context: MacroContext,
  kind: "Array" | "String",
): void {
  if (
    typeof start !== "number" || !Number.isSafeInteger(start) || start < 0 ||
    typeof end !== "number" || !Number.isSafeInteger(end) || end < 0
  ) {
    fail(context, `${kind} index must be a nonnegative safe integer.`);
  }
  if ((start as number) > (end as number) || (end as number) > length) {
    fail(context, `${kind} slice is out of bounds.`);
  }
}

function inspect(values: MacroValue[], context: MacroContext): string {
  const active = context.state.inspectingArrays;
  if (active.has(values)) return "[...]";
  active.add(values);
  try {
    const snapshot = [...values];
    const rendered = snapshot.map((value) => {
      const result = performMacro(value, "inspect", [], context);
      if (typeof result !== "string") {
        return fail(context, "String result required.");
      }
      return result;
    });
    return `[${rendered.join(", ")}]`;
  } finally {
    active.delete(values);
  }
}
