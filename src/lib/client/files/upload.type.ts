export type UploadExtension = Readonly<{
  label: string;
  process: (
    file: File,
    context: Readonly<{
      signal: AbortSignal;
      onProgress: (percentage: number) => void;
    }>,
  ) => File | Promise<File>;
}>;

export type UploadTarget = Readonly<{
  endpoint: string;
  chunkSize: number;
  headers: Readonly<Record<string, string>>;
  metadata: Readonly<Record<string, string>>;
  url: string;
  exists: () => Promise<boolean>;
}>;

export type UploadOptions = Readonly<{
  prepare: (file: File) => Promise<UploadTarget>;
  extensions?: readonly UploadExtension[];
}>;

export type UploadPhase =
  | { status: "preparing"; label: string; percentage?: number }
  | { status: "uploading"; speed: number }
  | { status: "retrying"; attempt: number };

export type UploadItem = Readonly<{
  id: number;
  name: string;
  loaded: number;
  total: number;
  phase:
    | UploadPhase
    | { status: "queued" | "paused" | "cancelled" | "completed" }
    | { status: "failed" | "rejected"; message: string };
}>;

export type ReportUpload = (
  phase: UploadPhase,
  loaded?: number,
  total?: number,
) => void;
