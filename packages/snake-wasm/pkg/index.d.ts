/* tslint:disable */
/* eslint-disable */

export enum Cell {
    Empty = 0,
    Body = 1,
    Head = 2,
    Food = 3,
}

export enum Direction {
    Up = 0,
    Down = 1,
    Left = 2,
    Right = 3,
}

export class Snake {
    free(): void;
    [Symbol.dispose](): void;
    cells(): number;
    constructor(width: number, height: number, random: number);
    reset(random: number): void;
    step(random: number): void;
    /**
     * Head-first cell indices. Read score + 3 entries before mutating the game.
     */
    trail(): number;
    turn(direction: Direction): void;
    auto: boolean;
    readonly direction: Direction;
    readonly height: number;
    readonly over: boolean;
    readonly width: number;
    readonly score: number;
    readonly won: boolean;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_get_snake_auto: (a: number) => number;
    readonly __wbg_get_snake_direction: (a: number) => number;
    readonly __wbg_get_snake_height: (a: number) => number;
    readonly __wbg_get_snake_over: (a: number) => number;
    readonly __wbg_get_snake_width: (a: number) => number;
    readonly __wbg_set_snake_auto: (a: number, b: number) => void;
    readonly __wbg_snake_free: (a: number, b: number) => void;
    readonly snake_cells: (a: number) => number;
    readonly snake_new: (a: number, b: number, c: number) => [number, number, number];
    readonly snake_reset: (a: number, b: number) => void;
    readonly snake_score: (a: number) => number;
    readonly snake_step: (a: number, b: number) => void;
    readonly snake_trail: (a: number) => number;
    readonly snake_turn: (a: number, b: number) => void;
    readonly snake_won: (a: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
