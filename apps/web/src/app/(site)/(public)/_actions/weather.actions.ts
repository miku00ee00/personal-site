"use server";

import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import { findKey } from "es-toolkit";
import { cacheLife } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { getJson, runApp } from "#modules/app.layer";

import { isCurrent, type Weather } from "../_helpers/weather.helper";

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

const forecast = z
  .object({
    current: z.object({
      time: z.int(),
      weather_code: z.int(),
      is_day: z.literal([0, 1]),
    }),
  })
  .transform(({ current }): Weather | null => {
    const condition = findKey(codes, (values) =>
      values.includes(current.weather_code),
    );
    if (!condition) return null;
    return {
      condition,
      day: current.is_day === 1,
      observedAt: current.time * 1000,
    };
  });

const queryWeather = async (latitude: number, longitude: number) => {
  "use cache";
  const weather = await getJson(
    "https://api.open-meteo.com/v1/forecast",
    {
      latitude,
      longitude,
      current: "weather_code,is_day",
      timeformat: "unixtime",
    },
    { redirect: "error" },
  ).pipe(
    Effect.timeout(3500),
    Effect.map((body) => forecast.safeParse(body).data ?? null),
    Effect.orElseSucceed(() => null),
    runApp,
  );

  cacheLife(
    weather
      ? { revalidate: 900, expire: 1200 }
      : { revalidate: 60, expire: 120 },
  );
  return weather;
};

const normalizeCoordinate = (value: string | null, limit: number) => {
  if (!value || !/^-?\d+(?:\.\d+)?$/.test(value)) return null;
  const degrees = Number(value);
  return Math.abs(degrees) <= limit ? Math.round(degrees * 4) / 4 : null;
};

export const getWeather = async (): Promise<Weather | null> =>
  Effect.gen(function* () {
    const request = yield* Effect.promise(() => headers());
    const latitude = normalizeCoordinate(
      request.get("x-vercel-ip-latitude"),
      90,
    );
    const longitude = normalizeCoordinate(
      request.get("x-vercel-ip-longitude"),
      180,
    );

    if (latitude === null || longitude === null) return null;
    const weather = yield* Effect.promise(() =>
      queryWeather(latitude, longitude),
    );
    return weather && isCurrent(weather, yield* Clock.currentTimeMillis)
      ? weather
      : null;
  }).pipe(runApp);
