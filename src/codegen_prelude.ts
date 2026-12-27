import {
  blockAsJavaScriptCallback,
  blockInspect,
  blockValue,
  blockValueWithArguments,
} from "./prelude/block.ts";
import { outputDump, outputPrint } from "./prelude/output.ts";
import { repeatMessage } from "./prelude/repeat.ts";
import { stringInspect, stringToString } from "./prelude/string.ts";
import {
  objectAt,
  objectAtPut,
  objectClone,
  objectInspect,
  objectPerform,
  objectPerformWithArguments,
} from "./prelude/object.ts";
import {
  symbolBind,
  symbolEquals,
  symbolGenerateUnique,
  symbolInspect,
  symbolToString,
} from "./prelude/symbol.ts";
import { nilInspect, nilToString } from "./prelude/nil.ts";
import { numberMessages } from "./prelude/number.ts";
import { booleanMessages } from "./prelude/boolean.ts";
import { arrayMessages } from "./prelude/array.ts";
import { runtimeJavaScript } from "./runtime.ts";
import { runtimeJavaScriptDynamic } from "./runtime_javascript_dynamic.ts";

type PreludeMessage = { readonly name: string; readonly javascript: string };

function messageTable(
  name: string,
  messages: readonly PreludeMessage[],
  selectedSelectors?: ReadonlySet<string>,
): string {
  const retained = selectedSelectors === undefined
    ? messages
    : messages.filter((message) => selectedSelectors.has(message.name));
  return `const ${name} = new Map([\n${
    retained.map((message) =>
      `  [${JSON.stringify(message.name)}, ${message.javascript}]`
    ).join(",\n")
  }\n]);`;
}

export function runtimePreludeLines(
  includeDynamicJavaScript = false,
  selectedSelectors?: ReadonlySet<string>,
  outputHook?: string,
  includeDiagnostics = false,
  includeOwnedTasks = false,
): string[] {
  return [
    '"use strict";',
    messageTable("blockMessages", [
      blockValue,
      blockAsJavaScriptCallback,
      blockInspect,
      repeatMessage,
    ], selectedSelectors),
    `const blockKeywordSelector = new RegExp(${
      JSON.stringify(blockValueWithArguments.selectorPattern)
    });`,
    `const blockKeywordMessage = ${blockValueWithArguments.javascript};`,
    messageTable("stringMessages", [
      stringToString,
      stringInspect,
      outputPrint,
      outputDump,
      repeatMessage,
    ], selectedSelectors),
    messageTable("numberMessages", numberMessages, selectedSelectors),
    messageTable("booleanMessages", booleanMessages, selectedSelectors),
    messageTable("arrayMessages", arrayMessages, selectedSelectors),
    messageTable("symbolMessages", [
      symbolToString,
      symbolInspect,
      symbolEquals,
      outputPrint,
      outputDump,
      symbolBind,
      repeatMessage,
    ], selectedSelectors),
    messageTable("nilMessages", [
      nilToString,
      nilInspect,
      outputPrint,
      outputDump,
      repeatMessage,
    ], selectedSelectors),
    messageTable("objectMessages", [
      objectClone,
      objectInspect,
      objectAt,
      objectAtPut,
      objectPerform,
      objectPerformWithArguments,
      outputPrint,
      outputDump,
      repeatMessage,
    ], selectedSelectors),
    runtimeJavaScript(outputHook, includeDiagnostics, includeOwnedTasks),
    ...(includeDynamicJavaScript ? [runtimeJavaScriptDynamic] : []),
  ];
}

export function fileRootSetupLines(
  imports: readonly string[] = [],
  includeOwnedTasks = false,
): string[] {
  return [
    "const environment = {bindings: new Map(), parent: null, root: null, scopes: new Map(), superContext: undefined};",
    "environment.root = environment; environment.scopes.set(0, environment);",
    "let moduleExport = null;",
    `const moduleImports = new Map([${imports.join(", ")}]);`,
    "const objectRoot = Object.create(null);",
    'environment.bindings.set(Symbol.for("Object"), objectRoot);',
    "const symbolRoot = Object.create(null);",
    `Object.defineProperty(symbolRoot, "generateUnique", {value: ${symbolGenerateUnique}, writable: true, enumerable: true, configurable: true});`,
    'environment.bindings.set(Symbol.for("Symbol"), symbolRoot);',
    'environment.bindings.set(Symbol.for("Nil"), null);',
    'environment.bindings.set(Symbol.for("True"), true);',
    'environment.bindings.set(Symbol.for("False"), false);',
    ...(includeOwnedTasks
      ? ['environment.bindings.set(Symbol.for("Effect"), ownedEffectRoot);']
      : []),
  ];
}
