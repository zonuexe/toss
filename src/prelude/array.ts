import { outputDump, outputPrint } from "./output.ts";
import { repeatMessage } from "./repeat.ts";

export const arrayMessages = [
  {
    name: "toString",
    javascript:
      "function toString(receiver, context) { return inspectArray(receiver, context); }",
  },
  {
    name: "inspect",
    javascript:
      "function inspect(receiver, context) { return inspectArray(receiver, context); }",
  },
  outputPrint,
  outputDump,
  {
    name: "filterMap:",
    javascript: `function filterMap(receiver, context, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  const result = [];
  for (const value of values) {
    const mapped = invokeBlock(selected, [value], context);
    if (!Array.isArray(mapped) || mapped.length > 1) {
      throw new TossRuntimeError("Array result with at most one element required.", context.location);
    }
    if (mapped.length === 1) result.push(mapped[0]);
  }
  return result;
}`,
  },
  {
    name: "flatMap:",
    javascript: `function flatMap(receiver, context, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  const result = [];
  for (const value of values) {
    const mapped = invokeBlock(selected, [value], context);
    if (!Array.isArray(mapped)) {
      throw new TossRuntimeError("Array result required.", context.location);
    }
    for (const element of mapped) result.push(element);
  }
  return result;
}`,
  },
  {
    name: "filter:",
    javascript: `function filter(receiver, context, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  const result = [];
  for (const value of values) {
    const accepted = invokeBlock(selected, [value], context);
    if (typeof accepted !== "boolean") {
      throw new TossRuntimeError("Boolean result required.", context.location);
    }
    if (accepted) result.push(value);
  }
  return result;
}`,
  },
  {
    name: "reduce:with:",
    javascript: `function reduceWith(receiver, context, initial, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  let accumulator = initial;
  for (const value of values) {
    accumulator = invokeBlock(selected, [accumulator, value], context);
  }
  return accumulator;
}`,
  },
  {
    name: "map:",
    javascript: `function map(receiver, context, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  const result = [];
  for (const value of values) {
    result.push(invokeBlock(selected, [value], context));
  }
  return result;
}`,
  },
  {
    name: "length",
    javascript: "function length(receiver) { return receiver.length; }",
  },
  {
    name: "at:",
    javascript: `function at(receiver, context, index) {
  arrayIndex(receiver, index, context);
  return receiver[index];
}`,
  },
  {
    name: "at:put:",
    javascript: `function atPut(receiver, context, index, value) {
  arrayIndex(receiver, index, context);
  receiver[index] = value;
  return value;
}`,
  },
  repeatMessage,
  {
    name: "join:",
    javascript: `function join(receiver, context, separator) {
  const selected = stringArgument(separator, context);
  const values = receiver.slice();
  const parts = [];
  for (const value of values) parts.push(conversionString(value, "toString", context));
  return parts.join(selected);
}`,
  },
  {
    name: "concat:",
    javascript: `function concat(receiver, context, other) {
  return receiver.slice().concat(arrayArgument(other, context).slice());
}`,
  },
  {
    name: "includes:",
    javascript: `function includes(receiver, context, value) {
  const values = receiver.slice();
  for (const element of values) {
    if (sameValueZero(element, value)) return true;
  }
  return false;
}`,
  },
  {
    name: "indexOf:",
    javascript: `function indexOf(receiver, context, value) {
  const values = receiver.slice();
  for (let index = 0; index < values.length; index++) {
    if (sameValueZero(values[index], value)) return index;
  }
  return null;
}`,
  },
  {
    name: "reverse",
    javascript:
      "function reverse(receiver) { return receiver.slice().reverse(); }",
  },
  {
    name: "slice:to:",
    javascript: `function sliceTo(receiver, context, start, end) {
  sliceBounds(receiver.length, start, end, context, "Array");
  return receiver.slice(start, end);
}`,
  },
  {
    name: "first",
    javascript: `function first(receiver, context) {
  if (receiver.length === 0) throw new TossRuntimeError("Array is empty.", context.location);
  return receiver[0];
}`,
  },
  {
    name: "last",
    javascript: `function last(receiver, context) {
  if (receiver.length === 0) throw new TossRuntimeError("Array is empty.", context.location);
  return receiver[receiver.length - 1];
}`,
  },
  {
    name: "isEmpty",
    javascript: "function isEmpty(receiver) { return receiver.length === 0; }",
  },
  {
    name: "each:",
    javascript: `function each(receiver, context, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  for (const value of values) invokeBlock(selected, [value], context);
  return receiver;
}`,
  },
  {
    name: "find:",
    javascript: `function find(receiver, context, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  for (const value of values) {
    const accepted = invokeBlock(selected, [value], context);
    if (typeof accepted !== "boolean") {
      throw new TossRuntimeError("Boolean result required.", context.location);
    }
    if (accepted) return value;
  }
  return null;
}`,
  },
  {
    name: "any:",
    javascript: `function any(receiver, context, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  for (const value of values) {
    const accepted = invokeBlock(selected, [value], context);
    if (typeof accepted !== "boolean") {
      throw new TossRuntimeError("Boolean result required.", context.location);
    }
    if (accepted) return true;
  }
  return false;
}`,
  },
  {
    name: "all:",
    javascript: `function all(receiver, context, block) {
  const selected = blockArgument(block, context);
  const values = receiver.slice();
  for (const value of values) {
    const accepted = invokeBlock(selected, [value], context);
    if (typeof accepted !== "boolean") {
      throw new TossRuntimeError("Boolean result required.", context.location);
    }
    if (!accepted) return false;
  }
  return true;
}`,
  },
] as const;
