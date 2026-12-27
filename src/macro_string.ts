import type { MacroContext, MacroValue } from "./macro_value.ts";
import { TossSyntaxError } from "./diagnostic.ts";
import { performMacroRepeat } from "./macro_repeat.ts";

const fail = (context: MacroContext, reason: string): never => {
  throw new TossSyntaxError(context.location, reason);
};

export function performMacroString(
  receiver: string,
  name: string,
  args: readonly MacroValue[],
  context: MacroContext,
): MacroValue {
  if (name === "repeat:") {
    return performMacroRepeat(receiver, args, context);
  }
  if (
    name === "toString" || name === "inspect" || name === "length" ||
    name === "trim" || name === "toUpper" || name === "toLower" ||
    name === "isEmpty"
  ) {
    if (args.length) {
      return fail(context, `Message ${name} takes no arguments.`);
    }
    if (name === "toString") return receiver;
    if (name === "inspect") return JSON.stringify(receiver);
    if (name === "length") return receiver.length;
    if (name === "trim") return receiver.trim();
    if (name === "toUpper") return receiver.toUpperCase();
    if (name === "toLower") return receiver.toLowerCase();
    return receiver.length === 0;
  }
  if (name === "at:") {
    if (args.length !== 1) {
      return fail(context, "Message at: expects 1 argument(s).");
    }
    const index = args[0];
    if (
      typeof index !== "number" || !Number.isSafeInteger(index) || index < 0
    ) return fail(context, "String index must be a nonnegative safe integer.");
    if (index >= receiver.length) {
      return fail(context, "String index is out of bounds.");
    }
    return receiver[index] ?? "";
  }
  if (
    name === "split:" || name === "concat:" || name === "includes:" ||
    name === "startsWith:" || name === "endsWith:" || name === "indexOf:"
  ) {
    if (args.length !== 1) {
      return fail(context, `Message ${name} expects 1 argument(s).`);
    }
    const value = args[0];
    if (typeof value !== "string") {
      return fail(context, "String argument required.");
    }
    if (name === "split:") {
      if (value.length === 0) {
        return fail(context, "Nonempty String separator required.");
      }
      return receiver.split(value);
    }
    if (name === "concat:") return receiver + value;
    if (name === "includes:") return receiver.includes(value);
    if (name === "startsWith:") return receiver.startsWith(value);
    if (name === "endsWith:") return receiver.endsWith(value);
    const index = receiver.indexOf(value);
    return index < 0 ? null : index;
  }
  if (name === "replace:with:") {
    if (args.length !== 2) {
      return fail(context, "Message replace:with: expects 2 argument(s).");
    }
    const search = args[0];
    const replacement = args[1];
    if (typeof search !== "string" || typeof replacement !== "string") {
      return fail(context, "String argument required.");
    }
    if (search.length === 0) {
      return fail(context, "Nonempty String search required.");
    }
    return receiver.replaceAll(search, replacement);
  }
  if (name === "slice:to:") {
    if (args.length !== 2) {
      return fail(context, "Message slice:to: expects 2 argument(s).");
    }
    sliceBounds(receiver.length, args[0], args[1], context, "String");
    return receiver.slice(args[0] as number, args[1] as number);
  }
  return fail(context, `Unsupported String message ${name}.`);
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
