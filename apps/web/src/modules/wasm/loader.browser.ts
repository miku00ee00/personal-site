type WasmMemory = { readonly memory: WebAssembly.Memory };
type WasmModule = { default: () => Promise<WasmMemory> };

// wasm-bindgen shares pending initialization and clears it on failure.
export const loadWasm = async <M extends WasmModule>(source: Promise<M>) => {
  const bindings = await source;
  const { memory } = await bindings.default();
  return { ...bindings, memory };
};

export const withWasm =
  <
    M extends WasmModule,
    Args extends [input?: unknown, context?: { signal: AbortSignal }],
    R,
  >(
    load: () => Promise<M>,
    execute: (wasm: M & WasmMemory, ...args: Args) => R,
  ) =>
  async (...args: Args): Promise<Awaited<R> | undefined> => {
    const [, context] = args;
    const wasm = await loadWasm(load());
    if (context?.signal.aborted) return;
    return await execute(wasm, ...args);
  };
