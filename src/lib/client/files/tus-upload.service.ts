import { Upload, DetailedError } from "tus-js-client";

import type { ReportUpload, UploadTarget } from "./upload.type";

const expired = (status: number) => [401, 403, 404, 410].includes(status);

export function createTusTransfer(file: File, target: UploadTarget) {
  let session: string | null = null;
  let restart = false;

  async function start(signal: AbortSignal, report: ReportUpload) {
    let sampleTime = performance.now();
    let sampleBytes: number | undefined;
    let speed = 0;
    report({ status: "uploading", speed }, undefined, file.size);
    try {
      await new Promise<void>((resolve, reject) => {
        const upload = new Upload(file, {
          endpoint: session ? null : target.endpoint,
          uploadUrl: session,
          chunkSize: target.chunkSize,
          metadata: target.metadata,
          headers: target.headers,
          storeFingerprintForResuming: false,
          uploadDataDuringCreation: true,
          retryDelays: [1000, 3000, 5000],
          async onBeforeRequest() {
            signal.throwIfAborted();
            if (!navigator.onLine) {
              report({ status: "retrying", attempt: 0 });
              await new Promise<void>((online, aborted) => {
                window.addEventListener("online", () => online(), {
                  once: true,
                  signal,
                });
                signal.addEventListener("abort", () => aborted(signal.reason), {
                  once: true,
                });
              });
              signal.throwIfAborted();
            }
          },
          onUploadUrlAvailable() {
            if (signal.aborted) return;
            session = upload.url;
            // Never let a failed HEAD silently replace a known session.
            upload.options.endpoint = null;
          },
          onShouldRetry(error, attempt, options) {
            const status = error.originalResponse?.getStatus() ?? 0;
            if (
              signal.aborted ||
              !(
                status === 0 ||
                status >= 500 ||
                [408, 423, 429].includes(status)
              )
            )
              return false;
            const after = error.originalResponse?.getHeader("Retry-After");
            if (status === 429 && after && options.retryDelays) {
              const wait = /^\d+$/.test(after)
                ? Number(after) * 1000
                : Date.parse(after) - Date.now();
              if (Number.isFinite(wait))
                options.retryDelays[attempt] = Math.max(
                  wait,
                  options.retryDelays[attempt],
                );
            }
            sampleBytes = undefined;
            report({ status: "retrying", attempt: attempt + 1 });
            return true;
          },
          onChunkComplete(_, accepted, total) {
            // Fast chunks can finish between throttled progress samples.
            if (!signal.aborted && accepted !== total)
              report({ status: "uploading", speed }, accepted, total);
          },
          onProgress(loaded, total) {
            if (signal.aborted) return;
            const now = performance.now();
            if (sampleBytes === undefined || loaded < sampleBytes) speed = 0;
            else {
              const elapsed = now - sampleTime;
              if (elapsed < 200 && loaded !== total) return;
              if (elapsed > 0)
                speed = ((loaded - sampleBytes) * 1000) / elapsed;
            }
            sampleTime = now;
            sampleBytes = loaded;
            report({ status: "uploading", speed }, loaded, total);
          },
          onSuccess: () => resolve(),
          onError: reject,
        });
        const stop = () => {
          void upload.abort();
          reject(signal.reason);
        };
        signal.addEventListener("abort", stop, { once: true });
        upload.start();
      });
    } catch (error) {
      signal.throwIfAborted();
      const status =
        error instanceof DetailedError
          ? (error.originalResponse?.getStatus() ?? 0)
          : 0;
      // A final PATCH or creation response can be lost after Storage committed the file.
      if (await target.exists()) return;
      signal.throwIfAborted();
      restart = expired(status);
      if (restart) throw new Error("Upload expired. Retry to start over.");
      if (status === 409)
        throw new Error("Upload conflict. Retry or select the file again.");
      if (status === 413) throw new Error("File exceeds the storage limit.");
      throw new Error("Upload interrupted. Check your connection and retry.");
    }
  }

  function cancel() {
    if (session)
      void Upload.terminate(session, {
        headers: target.headers,
        retryDelays: null,
      }).catch(() => {
        // Offline cancellation leaves the temporary upload to expire in Storage.
      });
  }
  return { start, cancel, expired: () => restart };
}
