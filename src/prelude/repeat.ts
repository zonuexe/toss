export const repeatMessage = {
  name: "repeat:",
  javascript: `function repeat(receiver, context, count) {
  const numericCount = numberArgument(count, context);
  if (!Number.isSafeInteger(numericCount) || numericCount < 0) {
    throw new TossRuntimeError("Nonnegative safe integer required.", context.location);
  }
  const result = [];
  for (let index = 0; index < numericCount; index++) result.push(receiver);
  return result;
}`,
} as const;
