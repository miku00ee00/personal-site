export type Entry = Readonly<
  {
    key: string;
    name: string;
    siteHref?: string;
  } & (
    | { kind: "directory"; children: readonly Entry[] }
    | { kind: "file"; href: string }
    | { kind: "link"; siteHref: string }
    | { kind: "program"; key: "snake" }
  )
>;

export type DirectoryEntry = Extract<Entry, { kind: "directory" }>;
export type FileEntry = Extract<Entry, { kind: "file" }>;
export type LinkEntry = Extract<Entry, { kind: "link" }>;

export type Statistics = Readonly<{ likes: number; visits: number }>;
