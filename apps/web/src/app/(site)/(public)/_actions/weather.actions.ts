"use server";

import { cacheLife } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { ENV } from "#env/env.service";

import {
  isCurrent,
  weatherSchema,
  type Weather,
} from "../_helpers/weather.schema";

const coordinate = (value: string | null, limit: number) => {
  if (!value || !/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const degrees = Number(value);
  return Math.abs(degrees) <= limit ? Math.round(degrees * 4) / 4 : null;
};

// https://open-meteo.com/en/docs#weathervariables
const codes = {
  Clear: [0, 1],
  Cloudy: [2, 3],
  Fog: [45, 48],
  Drizzle: [51, 53, 55, 56, 57],
  Rain: [61, 63, 65, 66, 67, 80, 81, 82],
  Snow: [71, 73, 75, 77, 85, 86],
  Storm: [95, 96, 97, 99],
} satisfies Record<Weather["condition"], number[]>;

const forecast = z.object({
  current: z.object({
    time: z.int(),
    weather_code: z.int(),
    is_day: z.literal([0, 1]),
  }),
});

const fetchWeather = async (
  latitude: number,
  longitude: number,
): Promise<Weather | null> => {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("current", "weather_code,is_day");
  url.searchParams.set("timeformat", "unixtime");
  try {
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return null;
    const { current } = forecast.parse(await response.json());
    const condition = weatherSchema.shape.condition.options.find((name) =>
      codes[name].includes(current.weather_code),
    );
    if (!condition) return null;
    return {
      condition,
      day: current.is_day === 1,
      observedAt: current.time * 1000,
    };
  } catch {
    return null;
  }
};

const queryWeather = async (latitude: number, longitude: number) => {
  "use cache";
  const weather = await fetchWeather(latitude, longitude);
  cacheLife(
    weather
      ? { revalidate: 900, expire: 1200 }
      : { revalidate: 60, expire: 120 },
  );
  return weather;
};

export const getWeather = async (): Promise<Weather | null> => {
  if (!ENV.VERCEL || ENV.NODE_ENV !== "production") return null;

  // Discard precision before constructing either the cache key or the request.
  const request = await headers();
  const latitude = coordinate(request.get("x-vercel-ip-latitude"), 90);
  const longitude = coordinate(request.get("x-vercel-ip-longitude"), 180);
  if (latitude === null || longitude === null) return null;

  const weather = await queryWeather(latitude, longitude);
  return weather && isCurrent(weather, Date.now()) ? weather : null;
};
