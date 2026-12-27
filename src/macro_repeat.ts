import type { MacroContext, MacroValue } from "./macro_value.ts";
import { TossSyntaxError } from "./diagnostic.ts";

const fail = (context: MacroContext, reason: string): never => {
  throw new TossSyntaxError(context.location, reason);
};

export function performMacroRepeat(
  receiver: MacroValue,
  args: readonly MacroValue[],
  context: MacroContext,
): MacroValue[] {
  if (args.length !== 1) {
    return fail(context, "Message repeat: expects one argument.");
  }
  const count = args[0] ?? null;
  if (typeof count !== "number" || !Number.isFinite(count)) {
    return fail(context, "Number argument required.");
  }
  if (!Number.isSafeInteger(count) || count < 0) {
    return fail(context, "Nonnegative safe integer required.");
  }
  const result: MacroValue[] = [];
  for (let index = 0; index < count; index++) {
    context.state.consume(context.location);
    result.push(receiver);
  }
  return result;
}
