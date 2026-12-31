export type Weather = {
  condition: "Clear" | "Cloudy" | "Fog" | "Drizzle" | "Rain" | "Snow" | "Storm";
  day: boolean;
  observedAt: number;
};

export const weatherLifetime = 45 * 60_000;

export const isCurrent = (weather: Weather, now: number) => {
  const age = now - weather.observedAt;
  return age >= -5 * 60_000 && age < weatherLifetime;
};
