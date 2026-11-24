import { dirname, resolve } from "node:path";
import { compileFileWithSources } from "./module_loader.ts";
import {
  validateOutputHandle,
  validateOutputPathUnchanged,
} from "./module_output.ts";
import {
  compileFailureObserverImport,
  compileRuntimeImport,
  compileTreeShakePrelude,
} from "./compile_options.ts";
import type { CompileFormat } from "./compile_options.ts";
import { TossSyntaxError } from "./diagnostic.ts";
import { version } from "./version.ts";

const usage =
  "Usage: deno task compile <source.toss> -o <output.js> [--format program|esm] [--runtime-import <specifier>] [--failure-observer-import <specifier>] [--tree-shake-prelude]";

class UsageError extends Error {
  override readonly name = "UsageError";
}

function parseArguments(args: readonly string[]): {
  readonly input: string;
  readonly output: string;
  readonly format: CompileFormat;
  readonly treeShakePrelude: boolean;
  readonly runtimeImport?: string;
  readonly failureObserverImport?: string;
} {
  const input = args[0];
  if (input === undefined || input.startsWith("-")) {
    throw new UsageError(usage);
  }
  let output: string | undefined;
  let format: CompileFormat = "program";
  let formatSeen = false;
  let runtimeImport: string | undefined;
  let failureObserverImport: string | undefined;
  let treeShakePrelude = false;
  let index = 1;
  while (index < args.length) {
    const option = args[index];
    const value = args[index + 1];
    if (
      option === "-o" && output === undefined && value !== undefined &&
      !value.startsWith("-")
    ) {
      output = value;
      index += 2;
      continue;
    }
    if (option === "--format" && !formatSeen && value !== undefined) {
      if (value !== "program" && value !== "esm") throw new UsageError(usage);
      format = value;
      formatSeen = true;
      index += 2;
      continue;
    }
    if (
      option === "--runtime-import" && runtimeImport === undefined &&
      value !== undefined && !value.startsWith("-")
    ) {
      runtimeImport = value;
      index += 2;
      continue;
    }
    if (
      option === "--failure-observer-import" &&
      failureObserverImport === undefined &&
      value !== undefined && !value.startsWith("-")
    ) {
      failureObserverImport = value;
      index += 2;
      continue;
    }
    if (option === "--tree-shake-prelude" && !treeShakePrelude) {
      treeShakePrelude = true;
      index++;
      continue;
    }
    throw new UsageError(usage);
  }
  if (output === undefined) throw new UsageError(usage);
  if (resolve(input) === resolve(output)) {
    throw new UsageError("Input and output must be different files.");
  }
  return {
    input,
    output,
    format,
    treeShakePrelude,
    ...(runtimeImport === undefined ? {} : { runtimeImport }),
    ...(failureObserverImport === undefined ? {} : { failureObserverImport }),
  };
}

export async function main(args: readonly string[]): Promise<void> {
  try {
    if (args.length === 1 && args[0] === "--version") {
      console.log(`toss ${version}`);
      return;
    }
    if (args.length === 1 && (args[0] === "--help" || args[0] === "-h")) {
      console.log(usage);
      return;
    }
    const {
      input,
      output,
      format,
      runtimeImport,
      failureObserverImport,
      treeShakePrelude,
    } = parseArguments(args);
    const options = {
      format,
      ...(runtimeImport === undefined ? {} : { runtimeImport }),
      ...(failureObserverImport === undefined ? {} : { failureObserverImport }),
      ...(treeShakePrelude ? { treeShakePrelude } : {}),
    };
    try {
      compileRuntimeImport(options);
      compileFailureObserverImport(options);
      compileTreeShakePrelude(options);
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      throw new UsageError(error.message);
    }
    const { javascript, sources } = await compileFileWithSources(
      input,
      output,
      options,
    );
    await Deno.mkdir(dirname(output), { recursive: true });
    let created = false;
    let file: Deno.FsFile;
    try {
      file = await Deno.open(output, { write: true, createNew: true });
      created = true;
    } catch (error) {
      if (!(error instanceof Deno.errors.AlreadyExists)) throw error;
      file = await Deno.open(output, { write: true, create: true });
    }
    try {
      if (!created) await validateOutputHandle(file, input, sources);
      await validateOutputPathUnchanged(file, output, input);
      await file.truncate(0);
      const bytes = new TextEncoder().encode(javascript);
      let offset = 0;
      while (offset < bytes.length) {
        offset += await file.write(bytes.subarray(offset));
      }
      await validateOutputPathUnchanged(file, output, input);
    } finally {
      file.close();
    }
  } catch (error) {
    if (
      error instanceof TossSyntaxError || error instanceof UsageError ||
      error instanceof Deno.errors.NotFound ||
      error instanceof Deno.errors.PermissionDenied ||
      error instanceof Deno.errors.NotCapable ||
      error instanceof Deno.errors.IsADirectory ||
      error instanceof Deno.errors.NotADirectory
    ) {
      console.error(error.message);
      Deno.exitCode = 1;
      return;
    }
    throw error;
  }
}

if (import.meta.main) await main(Deno.args);
