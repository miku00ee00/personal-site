import { z } from "zod";

export const weatherSchema = z.object({
  condition: z.enum([
    "Clear",
    "Cloudy",
    "Fog",
    "Drizzle",
    "Rain",
    "Snow",
    "Storm",
  ]),
  day: z.boolean(),
  observedAt: z.int(),
});

export type Weather = z.infer<typeof weatherSchema>;
export const weatherLifetime = 45 * 60_000;

export const isCurrent = (weather: Weather, now: number) => {
  const age = now - weather.observedAt;
  return age >= -5 * 60_000 && age < weatherLifetime;
};
