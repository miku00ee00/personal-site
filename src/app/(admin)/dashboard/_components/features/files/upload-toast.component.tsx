import * as stylex from "@stylexjs/stylex";
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCw,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast, type ExternalToast } from "sonner";

import IconButton from "#components/ui/icon-button.component";
import {
  summarizeUploads,
  type createUploadQueue,
} from "#lib/client/files/upload-queue.service";
import type { UploadItem } from "#lib/client/files/upload.type";
import { formatSize } from "#lib/shared/files/file.helper";

import { styles } from "./upload-toast.style";

type Change = ReturnType<typeof createUploadQueue>["change"];

function Action({
  label,
  icon: Icon,
  onClick,
  expanded,
}: Readonly<{
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  expanded?: boolean;
}>) {
  return (
    <IconButton
      size="sm"
      magnetic={false}
      aria-label={label}
      title={label}
      aria-expanded={expanded}
      onClick={onClick}
    >
      <Icon size={15} aria-hidden />
    </IconButton>
  );
}

function UploadRow({
  item,
  change,
}: Readonly<{
  item: UploadItem;
  change: Change;
}>) {
  const { name, id, phase, loaded, total } = item;
  const status = phase.status;
  const progress = total ? Math.floor((loaded * 100) / total) : 0;
  const label = phaseLabel(phase, progress);
  const action = (
    title: string,
    command: Parameters<Change>[0],
    icon: LucideIcon,
  ) => (
    <Action
      label={`${title} ${name}`}
      icon={icon}
      onClick={() => change(command, id)}
    />
  );
  const transfer =
    phase.status === "uploading" && phase.speed > 0 && loaded < total
      ? `${formatSize(loaded)} / ${formatSize(total)} · ${formatSize(phase.speed)}/s · ${Math.ceil((total - loaded) / phase.speed)}s left`
      : `${formatSize(loaded)} / ${formatSize(total)}`;
  const removable = status === "failed" || status === "rejected";
  return (
    <div {...stylex.props(styles.row)}>
      <div {...stylex.props(styles.details)}>
        <div {...stylex.props(styles.row)}>
          <span title={name} {...stylex.props(styles.name)}>
            {name}
          </span>
          <span title={transfer} {...stylex.props(styles.status)}>
            {label}
          </span>
        </div>
        {(phase.status === "failed" || phase.status === "rejected") && (
          <span role="alert" {...stylex.props(styles.error)}>
            {phase.message}
          </span>
        )}
      </div>
      {(status === "uploading" || status === "retrying") &&
        action("Pause", "pause", Pause)}
      {status === "paused" && action("Resume", "resume", Play)}
      {status === "failed" && action("Retry", "retry", RotateCw)}
      {removable
        ? action("Dismiss", "remove", X)
        : action("Cancel", "cancel", X)}
    </div>
  );
}

function phaseLabel(phase: UploadItem["phase"], progress: number) {
  if (phase.status === "preparing")
    return phase.percentage === undefined
      ? phase.label
      : `${phase.label} ${Math.round(phase.percentage)}%`;
  if (phase.status === "uploading")
    return progress === 100 ? "Finishing" : `${progress}%`;
  if (phase.status === "retrying")
    return phase.attempt
      ? `Retrying (${phase.attempt})`
      : "Waiting for network";
  return {
    queued: "Waiting",
    paused: "Paused",
    completed: "Completed",
    failed: "Failed",
    rejected: "Skipped",
    cancelled: "Cancelled",
  }[phase.status];
}

export function showUploadToast(
  id: string,
  items: readonly UploadItem[],
  change: Change,
  expanded: boolean,
  toggle: () => void,
) {
  const { completed, active, paused, failed, cancelled, rejected, percentage } =
    summarizeUploads(items);
  const single = items.length === 1;
  const options: ExternalToast = {
    id,
    dismissible: true,
    duration: 3000,
  };
  const summary = `${completed} of ${items.length} uploaded`;
  if (!active && !paused && !failed) {
    if (rejected) {
      toast.error(
        <>
          {!single && (
            <div>
              {summary} · {rejected} skipped
            </div>
          )}
          <div {...stylex.props(styles.list)}>
            {items.map(
              ({ id, name, phase }) =>
                phase.status === "rejected" && (
                  <div key={id}>
                    {name} — {phase.message}
                  </div>
                ),
            )}
          </div>
        </>,
        { ...options, duration: 6000 },
      );
    } else if (cancelled) {
      toast(
        single ? "Upload cancelled." : `${summary} · ${cancelled} cancelled`,
        options,
      );
    } else {
      toast.success(
        single ? `Uploaded ${items[0].name}` : `${completed} files uploaded.`,
        options,
      );
    }
    return;
  }

  const showDetails = expanded || failed || rejected > 0;
  const pending = items.filter(
    (item) =>
      item.phase.status !== "completed" && item.phase.status !== "cancelled",
  );
  toast(
    single ? (
      <UploadRow item={items[0]} change={change} />
    ) : (
      <>
        <div {...stylex.props(styles.row)}>
          <span {...stylex.props(styles.name)}>{summary}</span>
          <span {...stylex.props(styles.status)}>
            {active ? `${percentage}%` : paused ? "Paused" : "Failed"}
          </span>
          {active && (
            <Action
              label="Pause all"
              icon={Pause}
              onClick={() => change("pause")}
            />
          )}
          {paused && (
            <Action
              label="Resume all"
              icon={Play}
              onClick={() => change("resume")}
            />
          )}
          {failed && (
            <Action
              label="Retry failed"
              icon={RotateCw}
              onClick={() => change("retry")}
            />
          )}
          {(active || paused) && (
            <Action
              label="Cancel all"
              icon={X}
              onClick={() => change("cancel")}
            />
          )}
          {!failed && !rejected && (
            <Action
              label={expanded ? "Hide details" : "File details"}
              icon={expanded ? ChevronUp : ChevronDown}
              expanded={expanded}
              onClick={toggle}
            />
          )}
        </div>
        {showDetails && (
          <div {...stylex.props(styles.list)}>
            {pending.map((item) => (
              <UploadRow key={item.id} item={item} change={change} />
            ))}
          </div>
        )}
      </>
    ),
    { ...options, duration: Infinity, dismissible: false },
  );
}
