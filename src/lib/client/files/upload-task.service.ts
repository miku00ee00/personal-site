import type { createTusTransfer } from "./tus-upload.service";
import type { ReportUpload, UploadOptions, UploadTarget } from "./upload.type";

export class UploadRejectedError extends Error {}

export function createUploadTask(
  source: File,
  options: UploadOptions,
  transfer?: typeof createTusTransfer,
) {
  let file = source;
  let next = 0;
  let prepared:
    | { target: UploadTarget; transport: ReturnType<typeof createTusTransfer> }
    | undefined;
  let controller: AbortController | undefined;

  async function start(report: ReportUpload = () => {}): Promise<string> {
    controller = new AbortController();
    const { signal } = controller;
    const extensions = options.extensions ?? [];
    for (; next < extensions.length; next++) {
      const extension = extensions[next];
      const label = extension.label;
      report({ status: "preparing", label });
      const processed = await extension.process(file, {
        signal,
        onProgress: (percentage) =>
          report({ status: "preparing", label, percentage }),
      });
      signal.throwIfAborted();
      file = processed;
    }
    if (!prepared || prepared.transport.expired()) {
      report({ status: "preparing", label: "Preparing" }, 0, file.size);
      const [target, send] = await Promise.all([
        options.prepare(file),
        transfer ??
          import("./tus-upload.service").then(
            (module) => module.createTusTransfer,
          ),
      ]);
      signal.throwIfAborted();
      prepared = { target, transport: send(file, target) };
    }
    const { target, transport } = prepared;
    await transport.start(signal, report);
    signal.throwIfAborted();
    return target.url;
  }
  return {
    start,
    pause: () => controller?.abort(),
    cancel() {
      controller?.abort();
      prepared?.transport.cancel();
    },
  };
}
