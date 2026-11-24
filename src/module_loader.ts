import { dirname, extname, resolve } from "node:path";
import { generateBundle } from "./codegen.ts";
import { TossSyntaxError } from "./diagnostic.ts";
import {
  analyzeModule,
  type ModuleExport,
  type ModuleImport,
} from "./module_analysis.ts";
import {
  compileFailureObserverImport,
  compileFormat,
  type CompileOptions,
  compileRuntimeImport,
  compileTreeShakePrelude,
} from "./compile_options.ts";
import { validateModuleOutput } from "./module_output.ts";
import {
  finalizeModuleGraph,
  type ModuleGraphEdge,
  type ResolvedModuleGraphNode,
} from "./module_graph.ts";
import {
  expandProgram,
  findMacroImports,
  parseMacroLibrary,
  type ResolvedMacroImport,
} from "./macro_compile.ts";

function validatePath(path: string, location: ModuleImport["location"]): void {
  if (
    !(path.startsWith("./") || path.startsWith("../")) ||
    extname(path) !== ".toss"
  ) {
    throw new TossSyntaxError(
      location,
      "%import path must be relative and end in .toss.",
    );
  }
}

type LoadedModule = ResolvedModuleGraphNode & {
  readonly canonical: string;
  readonly importIds: readonly number[];
};

export async function compileFile(
  input: string,
  output?: string,
  options: CompileOptions = {},
): Promise<string> {
  return (await compileFileWithSources(input, output, options)).javascript;
}

export async function compileFileWithSources(
  input: string,
  output?: string,
  options: CompileOptions = {},
): Promise<
  { readonly javascript: string; readonly sources: readonly string[] }
> {
  compileRuntimeImport(options);
  compileTreeShakePrelude(options);
  const format = compileFormat(options);
  const runtimeImport = compileRuntimeImport(options);
  const failureObserverImport = compileFailureObserverImport(options);
  const entryCanonical = await Deno.realPath(input);
  const modules: LoadedModule[] = [];
  let entryExport: ModuleExport | undefined;
  const macroLibraries = new Set<string>();
  const ids = new Map<string, number>();
  const edges: ModuleGraphEdge[] = [];

  async function load(
    canonical: string,
    display: string,
    imported: boolean,
    importLocation?: ModuleImport["location"],
  ): Promise<number> {
    const existing = ids.get(canonical);
    if (existing !== undefined) return existing;
    const id = modules.length;
    ids.set(canonical, id);
    let source: string;
    try {
      source = await Deno.readTextFile(canonical);
    } catch (error) {
      if (
        importLocation === undefined ||
        !(error instanceof Deno.errors.NotFound ||
          error instanceof Deno.errors.NotCapable ||
          error instanceof Deno.errors.PermissionDenied ||
          error instanceof Deno.errors.IsADirectory ||
          error instanceof Deno.errors.NotADirectory)
      ) throw error;
      throw new TossSyntaxError(
        importLocation,
        `Unable to read imported file ${JSON.stringify(display)}.`,
      );
    }
    const macroImports: ResolvedMacroImport[] = [];
    const importedLibraries = new Set<string>();
    for (const request of findMacroImports(source, display)) {
      const candidate = resolve(dirname(canonical), request.path);
      let libraryCanonical: string;
      try {
        libraryCanonical = await Deno.realPath(candidate);
      } catch (error) {
        if (
          !(error instanceof Deno.errors.NotFound ||
            error instanceof Deno.errors.NotCapable ||
            error instanceof Deno.errors.PermissionDenied ||
            error instanceof Deno.errors.NotADirectory ||
            error instanceof Deno.errors.IsADirectory)
        ) throw error;
        const detail = error instanceof Deno.errors.NotFound
          ? "Macro library not found"
          : "Unable to resolve macro library";
        throw new TossSyntaxError(
          request.location,
          `${detail}: ${JSON.stringify(request.path)}.`,
        );
      }
      macroLibraries.add(libraryCanonical);
      if (importedLibraries.has(libraryCanonical)) {
        macroImports.push({ location: request.location, definitions: [] });
        continue;
      }
      importedLibraries.add(libraryCanonical);
      let librarySource: string;
      try {
        librarySource = await Deno.readTextFile(libraryCanonical);
      } catch (error) {
        if (
          !(error instanceof Deno.errors.NotFound ||
            error instanceof Deno.errors.NotCapable ||
            error instanceof Deno.errors.PermissionDenied ||
            error instanceof Deno.errors.IsADirectory ||
            error instanceof Deno.errors.NotADirectory)
        ) throw error;
        throw new TossSyntaxError(
          request.location,
          `Unable to read macro library ${JSON.stringify(request.path)}.`,
        );
      }
      macroImports.push({
        location: request.location,
        definitions: parseMacroLibrary(librarySource, libraryCanonical),
      });
    }
    const expressions = expandProgram(source, {
      file: display,
      imports: macroImports,
    });
    const analysis = analyzeModule(expressions, display, imported);
    if (!imported) entryExport = analysis.exported;
    modules.push({
      canonical,
      expressions,
      imports: analysis.imports,
      importIds: [],
    });
    const importIds: number[] = [];
    for (const dependency of analysis.imports) {
      validatePath(dependency.path, dependency.location);
      const candidate = resolve(dirname(canonical), dependency.path);
      let real: string;
      try {
        real = await Deno.realPath(candidate);
      } catch (error) {
        if (
          !(error instanceof Deno.errors.NotFound ||
            error instanceof Deno.errors.NotCapable ||
            error instanceof Deno.errors.PermissionDenied ||
            error instanceof Deno.errors.NotADirectory ||
            error instanceof Deno.errors.IsADirectory)
        ) throw error;
        const detail = error instanceof Deno.errors.NotFound
          ? "Imported file not found"
          : "Unable to resolve imported file";
        throw new TossSyntaxError(
          dependency.location,
          `${detail}: ${JSON.stringify(dependency.path)}.`,
        );
      }
      const dependencyId = await load(real, real, true, dependency.location);
      importIds.push(dependencyId);
      edges.push({ from: id, to: dependencyId, location: dependency.location });
    }
    modules[id] = {
      canonical,
      expressions,
      imports: analysis.imports,
      importIds,
    };
    return id;
  }

  const entry = await load(entryCanonical, input, false);
  if (format === "esm" && entryExport === undefined) {
    throw new TossSyntaxError(
      modules[entry]?.expressions[0]?.location ?? {
        file: input,
        line: 1,
        column: 1,
      },
      "ES module output requires exactly one top-level %export.",
    );
  }
  await validateModuleOutput({
    ...(output === undefined ? {} : { output }),
    input,
    moduleSources: modules.map((module) => module.canonical),
    macroLibraries,
    ...(runtimeImport === undefined ? {} : { runtimeImport }),
    ...(failureObserverImport === undefined ? {} : { failureObserverImport }),
  });
  const bundle = finalizeModuleGraph(modules, entry, edges);
  return {
    javascript: generateBundle(bundle, entry, options),
    sources: [...modules.map((module) => module.canonical), ...macroLibraries],
  };
}
