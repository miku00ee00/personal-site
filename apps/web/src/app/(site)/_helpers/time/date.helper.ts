import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

import { ENV } from "#env/env.browser";

import { timeZoneSchema } from "./time-zone.schema";

const DEFAULT_LOCALE = "en";
const APP_TIME_ZONE = timeZoneSchema.parse(ENV.NEXT_PUBLIC_APP_TIMEZONE);

dayjs.extend(utc);
dayjs.extend(timezone);

const toDayjs = (dateInput: string | Date | null | undefined) => {
  if (!dateInput) return null;
  const date = dayjs(dateInput).tz(APP_TIME_ZONE);
  return date.isValid() ? date : null;
};

export const formatTime = (
  dateInput: string | Date | null | undefined,
  format = "MMM D, YYYY",
  fallback = "—",
) => {
  const date = toDayjs(dateInput);
  if (!date) return fallback;
  return date.locale(DEFAULT_LOCALE).format(format);
};

/** Converts a date input to a local datetime string suitable for input[type="datetime-local"] */
export const toDatetimeLocalValue = (
  dateInput: string | Date | null | undefined,
) => {
  const date = toDayjs(dateInput);
  if (!date) return "";

  return date.format("YYYY-MM-DDTHH:mm");
};

/** Converts a datetime-local string in app timezone to UTC ISO string */
export const datetimeLocalToUtcIso = (
  dateInput: string | null | undefined,
  fallback = "",
) => {
  if (!dateInput) return fallback;

  const date = dayjs.tz(dateInput, APP_TIME_ZONE);
  if (!date.isValid()) return fallback;

  return date.utc().toISOString();
};
