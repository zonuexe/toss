import { outputDump, outputPrint } from "./output.ts";
import { repeatMessage } from "./repeat.ts";

export const stringMessages = [
  {
    name: "toString",
    javascript: `function toString(receiver) {
  return receiver;
}`,
  },
  {
    name: "inspect",
    javascript: `function inspect(receiver) {
  return JSON.stringify(receiver);
}`,
  },
  outputPrint,
  outputDump,
  repeatMessage,
  {
    name: "length",
    javascript: "function length(receiver) { return receiver.length; }",
  },
  {
    name: "at:",
    javascript: `function at(receiver, context, index) {
  stringIndex(receiver, index, context);
  return receiver[index];
}`,
  },
  {
    name: "split:",
    javascript: `function split(receiver, context, separator) {
  const selected = stringArgument(separator, context);
  if (selected.length === 0) {
    throw new TossRuntimeError("Nonempty String separator required.", context.location);
  }
  return receiver.split(selected);
}`,
  },
  {
    name: "concat:",
    javascript: `function concat(receiver, context, other) {
  return receiver + stringArgument(other, context);
}`,
  },
  {
    name: "includes:",
    javascript: `function includes(receiver, context, value) {
  return receiver.includes(stringArgument(value, context));
}`,
  },
  {
    name: "startsWith:",
    javascript: `function startsWith(receiver, context, value) {
  return receiver.startsWith(stringArgument(value, context));
}`,
  },
  {
    name: "endsWith:",
    javascript: `function endsWith(receiver, context, value) {
  return receiver.endsWith(stringArgument(value, context));
}`,
  },
  {
    name: "indexOf:",
    javascript: `function indexOf(receiver, context, value) {
  const index = receiver.indexOf(stringArgument(value, context));
  return index < 0 ? null : index;
}`,
  },
  {
    name: "trim",
    javascript: "function trim(receiver) { return receiver.trim(); }",
  },
  {
    name: "toUpper",
    javascript: "function toUpper(receiver) { return receiver.toUpperCase(); }",
  },
  {
    name: "toLower",
    javascript: "function toLower(receiver) { return receiver.toLowerCase(); }",
  },
  {
    name: "replace:with:",
    javascript: `function replaceWith(receiver, context, search, replacement) {
  const selected = stringArgument(search, context);
  if (selected.length === 0) {
    throw new TossRuntimeError("Nonempty String search required.", context.location);
  }
  return receiver.replaceAll(selected, stringArgument(replacement, context));
}`,
  },
  {
    name: "slice:to:",
    javascript: `function sliceTo(receiver, context, start, end) {
  sliceBounds(receiver.length, start, end, context, "String");
  return receiver.slice(start, end);
}`,
  },
  {
    name: "isEmpty",
    javascript: "function isEmpty(receiver) { return receiver.length === 0; }",
  },
] as const;
