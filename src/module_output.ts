import { basename, dirname, resolve } from "node:path";
import { TossSyntaxError } from "./diagnostic.ts";

type ModuleOutputOptions = {
  readonly output?: string;
  readonly input: string;
  readonly moduleSources: readonly string[];
  readonly macroLibraries: ReadonlySet<string>;
  readonly runtimeImport?: string;
  readonly failureObserverImport?: string;
};

export async function validateOutputPathUnchanged(
  file: Deno.FsFile,
  output: string,
  input: string,
): Promise<void> {
  const handleInfo = await file.stat();
  let pathInfo: Deno.FileInfo;
  try {
    pathInfo = await Deno.stat(output);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
    throw new TossSyntaxError(
      { file: input, line: 1, column: 1 },
      "Output path changed during compilation.",
    );
  }
  if (
    handleInfo.ino !== null && pathInfo.ino !== null &&
    (handleInfo.ino !== pathInfo.ino || handleInfo.dev !== pathInfo.dev)
  ) {
    throw new TossSyntaxError(
      { file: input, line: 1, column: 1 },
      "Output path changed during compilation.",
    );
  }
}

export async function validateOutputHandle(
  file: Deno.FsFile,
  input: string,
  sources: readonly string[],
): Promise<void> {
  const outputInfo = await file.stat();
  for (const source of sources) {
    const sourceInfo = await Deno.stat(source);
    if (outputInfo.ino === null || sourceInfo.ino === null) {
      throw new TossSyntaxError(
        { file: input, line: 1, column: 1 },
        "Cannot safely overwrite an existing output file without file identity information.",
      );
    }
    if (
      sourceInfo.ino === outputInfo.ino && sourceInfo.dev === outputInfo.dev
    ) {
      throw new TossSyntaxError(
        { file: input, line: 1, column: 1 },
        "Output must not overwrite a module source file.",
      );
    }
  }
}

export async function validateModuleOutput(
  options: ModuleOutputOptions,
): Promise<void> {
  if (options.output === undefined) return;
  const canonicalOutput = await outputPath(options.output);
  const sources = [...options.moduleSources, ...options.macroLibraries];
  let overwritesSource = sources.includes(canonicalOutput);
  if (!overwritesSource) {
    let outputInfo: Deno.FileInfo | undefined;
    try {
      outputInfo = await Deno.stat(canonicalOutput);
    } catch (error) {
      if (!(error instanceof Deno.errors.NotFound)) throw error;
    }
    if (outputInfo !== undefined) {
      for (const source of sources) {
        const sourceInfo = await Deno.stat(source);
        if (outputInfo.ino === null || sourceInfo.ino === null) {
          throw new TossSyntaxError(
            { file: options.input, line: 1, column: 1 },
            "Cannot safely overwrite an existing output file without file identity information.",
          );
        }
        if (
          sourceInfo.ino === outputInfo.ino && sourceInfo.dev === outputInfo.dev
        ) {
          overwritesSource = true;
          break;
        }
      }
    }
  }
  if (overwritesSource) {
    throw new TossSyntaxError(
      { file: options.input, line: 1, column: 1 },
      "Output must not overwrite a module source file.",
    );
  }
  for (
    const [specifier, role] of [
      [options.runtimeImport, "its runtime module"],
      [options.failureObserverImport, "its failure observer module"],
    ] as const
  ) {
    if (
      specifier !== undefined &&
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !specifier.includes("?") && !specifier.includes("#") &&
      resolve(dirname(canonicalOutput), specifier) === canonicalOutput
    ) {
      throw new TossSyntaxError(
        { file: options.input, line: 1, column: 1 },
        "Output must not import itself as " + role + ".",
      );
    }
  }
}

async function outputPath(output: string): Promise<string> {
  const absolute = resolve(output);
  try {
    return await Deno.realPath(absolute);
  } catch (error) {
    if (!(error instanceof Deno.errors.NotFound)) throw error;
    const parent = dirname(absolute);
    if (parent === absolute) throw error;
    const realParent = await outputPath(parent);
    return resolve(realParent, basename(absolute));
  }
}
