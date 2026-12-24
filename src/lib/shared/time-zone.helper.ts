const DEFAULT_TIME_ZONE = "America/New_York";

export const resolveAppTimeZone = (value: string | undefined) => {
  const candidate = value?.trim() || DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("en", { timeZone: candidate }).format(0);
    return candidate;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
};
