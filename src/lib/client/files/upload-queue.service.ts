import {
  UploadRejectedError,
  type createUploadTask,
} from "./upload-task.service";
import type { UploadItem } from "./upload.type";

type Task = ReturnType<typeof createUploadTask>;
type Entry = { item: UploadItem; task?: Task; attempt?: symbol };

const isActive = (status: UploadItem["phase"]["status"]) =>
  ["queued", "preparing", "uploading", "retrying"].includes(status);

export function createUploadQueue(
  createTask: (file: File) => Task,
  onChange: (items: readonly UploadItem[], completed: boolean) => void,
  concurrency = 3,
) {
  const entries = new Map<number, Entry>();
  let nextId = 0;

  function publish(completed = false) {
    onChange(
      Array.from(entries.values(), (entry) => entry.item),
      completed,
    );
  }

  async function run(entry: Entry, task: Task) {
    const attempt = Symbol();
    entry.attempt = attempt;
    let phase: UploadItem["phase"];
    try {
      await task.start(
        (phase, loaded = entry.item.loaded, total = entry.item.total) => {
          if (entry.attempt !== attempt) return;
          entry.item = { ...entry.item, phase, loaded, total };
          publish();
        },
      );
      phase = { status: "completed" };
    } catch (error) {
      phase = {
        status: error instanceof UploadRejectedError ? "rejected" : "failed",
        message: error instanceof Error ? error.message : "Upload failed.",
      };
    }
    // A pause, cancellation or restart supersedes this attempt.
    if (entry.attempt !== attempt) return;
    entry.attempt = undefined;
    const completed = phase.status === "completed";
    if (completed || phase.status === "rejected") entry.task = undefined;
    entry.item = {
      ...entry.item,
      phase,
      loaded: completed ? entry.item.total : entry.item.loaded,
    };
    schedule(completed);
  }

  function schedule(completed = false) {
    let available = concurrency;
    for (const entry of entries.values()) if (entry.attempt) available--;
    for (const entry of entries.values()) {
      if (available <= 0) break;
      if (entry.attempt || entry.item.phase.status !== "queued" || !entry.task)
        continue;
      available--;
      void run(entry, entry.task);
    }
    publish(completed);
  }

  function add(files: readonly File[]) {
    if (!files.length) return;
    if (![...entries.values()].some((entry) => entry.task)) entries.clear();
    for (const file of files) {
      const id = ++nextId;
      entries.set(id, {
        item: {
          id,
          name: file.name,
          total: file.size,
          loaded: 0,
          phase: { status: "queued" },
        },
        task: createTask(file),
      });
    }
    schedule();
  }

  function change(
    action: "pause" | "resume" | "retry" | "cancel" | "remove",
    id?: number,
  ) {
    for (const [key, entry] of entries) {
      if (id !== undefined && key !== id) continue;
      const status = entry.item.phase.status;
      if (action === "remove") {
        entry.attempt = undefined;
        entry.task?.cancel();
        entries.delete(key);
      } else if (action === "cancel" && entry.task && status !== "failed") {
        entry.attempt = undefined;
        entry.task.cancel();
        entry.task = undefined;
        entry.item = { ...entry.item, phase: { status: "cancelled" } };
      } else if (action === "pause" && isActive(status)) {
        entry.attempt = undefined;
        entry.task?.pause();
        entry.item = { ...entry.item, phase: { status: "paused" } };
      } else if (
        (action === "resume" && status === "paused") ||
        (action === "retry" && status === "failed")
      ) {
        entry.item = { ...entry.item, phase: { status: "queued" } };
      }
    }
    schedule();
  }

  return { add, change };
}

export function summarizeUploads(items: readonly UploadItem[]) {
  let loaded = 0;
  let total = 0;
  let completed = 0;
  let active = false;
  let paused = false;
  let failed = false;
  let cancelled = 0;
  let rejected = 0;
  for (const { phase, loaded: bytes, total: size } of items) {
    const { status } = phase;
    if (status === "failed") failed = true;
    else if (status === "cancelled") cancelled++;
    else if (status === "rejected") rejected++;
    else {
      if (status === "completed") completed++;
      if (status === "paused") paused = true;
      if (isActive(status)) active = true;
      loaded += bytes;
      total += size;
    }
  }
  const percentage = total ? Math.floor((loaded * 100) / total) : 0;
  return { completed, active, paused, failed, cancelled, rejected, percentage };
}
