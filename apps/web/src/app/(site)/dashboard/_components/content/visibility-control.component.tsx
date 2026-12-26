import type { Status } from "#modules/content/content.schema";

import { SegmentedToggle } from "./segmented-toggle.component";
const options = [
  { value: "hide", label: "Hide" },
  { value: "show", label: "Show" },
] as const;
export function VisibilityControl({
  value,
  onChange,
  disabled = false,
  label = "Visibility",
}: Readonly<{
  value: Status;
  onChange: (value: Status) => void;
  disabled?: boolean;
  label?: string;
}>) {
  return (
    <SegmentedToggle
      variant="surface"
      size="sm"
      label={label}
      value={value}
      options={options}
      onChange={onChange}
      disabled={disabled}
    />
  );
}
