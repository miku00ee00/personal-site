import { expect, test } from "bun:test";

import { createUploadQueue, summarizeUploads } from "./upload-queue.service";
import { UploadRejectedError } from "./upload-task.service";
import type { ReportUpload, UploadItem } from "./upload.type";

function setup() {
  const runs: Array<{
    report: ReportUpload;
    finish: () => void;
    fail: (error?: Error) => void;
    name: string;
  }> = [];
  let items: readonly UploadItem[] = [];
  let completions = 0;
  const queue = createUploadQueue(
    (file) => ({
      start(report: ReportUpload = () => {}) {
        return new Promise<string>((resolve, reject) => {
          report({ status: "uploading", speed: 0 });
          runs.push({
            report,
            name: file.name,
            finish: () => resolve("url"),
            fail: (error = new Error("Interrupted")) => reject(error),
          });
        });
      },
      pause: () => {},
      cancel: () => {},
    }),
    (snapshot, completed) => {
      items = snapshot;
      if (completed) completions++;
    },
  );
  const add = (names: string[]) =>
    queue.add(names.map((name) => new File(["data"], name)));
  const statuses = () => items.map((item) => item.phase.status);
  return {
    queue,
    add,
    runs,
    statuses,
    progress: () => summarizeUploads(items).percentage,
    completions: () => completions,
  };
}

test("caps concurrency, keeps appending, and ignores cancelled or paused attempts", async () => {
  const { queue, add, runs, statuses, completions } = setup();
  add(["a", "b", "c", "d"]);
  add(["e"]);
  expect(runs.map((run) => run.name)).toEqual(["a", "b", "c"]);
  queue.change("pause", 1);
  queue.change("cancel", 2);
  expect(runs.map((run) => run.name)).toEqual(["a", "b", "c", "d", "e"]);
  queue.change("resume", 1);
  runs[0].finish();
  runs[1].report({ status: "uploading", speed: 123 }, 4);
  runs[2].fail();
  await Bun.sleep(0);
  expect(statuses()).toEqual([
    "uploading",
    "cancelled",
    "failed",
    "uploading",
    "uploading",
  ]);
  expect(runs[5].name).toBe("a");
  queue.change("retry");
  expect(statuses()[2]).toBe("queued");
  runs[3].finish();
  await Bun.sleep(0);
  expect(runs[6].name).toBe("c");
  expect(completions()).toBe(1);
  queue.change("remove", 2);
  queue.change("remove", 4);
  expect(statuses()).toEqual(["uploading", "uploading", "uploading"]);
});

test("pause and resume all respect slots, and progress is weighted by bytes", () => {
  const { queue, add, runs, statuses, progress } = setup();
  add(["a", "b", "c", "d"]);
  queue.change("pause");
  expect(statuses()).toEqual(["paused", "paused", "paused", "paused"]);
  queue.change("resume");
  expect(statuses()).toEqual(["uploading", "uploading", "uploading", "queued"]);
  runs[3].report({ status: "uploading", speed: 0 }, 6, 12);
  expect(progress()).toBe(25);
  queue.change("cancel");
  expect(statuses()).toEqual([
    "cancelled",
    "cancelled",
    "cancelled",
    "cancelled",
  ]);
});

test("failed and cancelled files do not dilute active transfer progress", async () => {
  const { queue, add, runs, progress } = setup();
  add(["a", "b", "c"]);
  runs[0].fail();
  queue.change("cancel", 2);
  runs[2].report({ status: "uploading", speed: 0 }, 2, 4);
  await Bun.sleep(0);
  expect(progress()).toBe(50);
});

test("validation errors cannot be retried and the next batch starts fresh", async () => {
  const { queue, add, runs, statuses } = setup();
  add(["oversized"]);
  runs[0].fail(new UploadRejectedError("Too large"));
  await Bun.sleep(0);
  queue.change("retry");
  expect(statuses()).toEqual(["rejected"]);
  expect(runs).toHaveLength(1);
  add(["valid"]);
  expect(statuses()).toEqual(["uploading"]);
  runs[1].finish();
  await Bun.sleep(0);
  add(["next"]);
  expect(statuses()).toEqual(["uploading"]);
});
