import { z } from "zod";

import type { Weather } from "../../_helpers/weather.schema";

export const ambientSettings = z.object({
  scene: z.enum([
    "auto",
    "sunlight",
    "starlight",
    "clouds",
    "mist",
    "rain",
    "snow",
  ]),
  intensity: z.number().min(10).max(100),
  speed: z.number().min(0).max(2),
});
export type AmbientSettings = z.infer<typeof ambientSettings>;
export type AmbientTheme = Exclude<AmbientSettings["scene"], "auto">;
export const defaults: AmbientSettings = {
  scene: "auto",
  intensity: 100,
  speed: 1,
};

export const ambientTheme = (
  scene: AmbientSettings["scene"],
  weather: Weather | null | undefined,
): AmbientTheme | null => {
  if (scene !== "auto") return scene;
  if (!weather) return null;
  const { condition, day } = weather;
  switch (condition) {
    case "Clear":
      return day ? "sunlight" : "starlight";
    case "Cloudy":
      return "clouds";
    case "Fog":
      return "mist";
    case "Drizzle":
    case "Rain":
    case "Storm":
      return "rain";
    case "Snow":
      return "snow";
  }
};
