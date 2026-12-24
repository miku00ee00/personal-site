import type { ValueOf } from "type-fest";

import type { Theme } from "./theme.const";

export type ThemePreference = ValueOf<typeof Theme>;
export type ResolvedTheme = Exclude<ThemePreference, typeof Theme.SYSTEM>;
