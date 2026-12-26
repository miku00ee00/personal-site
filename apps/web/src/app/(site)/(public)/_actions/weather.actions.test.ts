import {
  afterAll,
  afterEach,
  beforeEach,
  expect,
  mock,
  setSystemTime,
  spyOn,
  test,
  vi,
} from "bun:test";

const request = new Headers({
  "x-vercel-ip-latitude": "37.7749",
  "x-vercel-ip-longitude": "-122.4194",
  "x-forwarded-for": "192.0.2.1",
  cookie: "session=private",
});
const ENV = { VERCEL: true, NODE_ENV: "production" };
const headers = mock(async () => request);
const cacheLife = mock();
await mock.module("#env/env.service", () => ({ ENV }));
await mock.module("next/headers", () => ({ headers }));
await mock.module("next/cache", () => ({ cacheLife }));
const { getWeather } = await import("./weather.actions");

afterAll(() => {
  vi.doUnmock("#env/env.service");
  vi.doUnmock("next/headers");
  vi.doUnmock("next/cache");
});

const current = {
  time: 1_800_000_000,
  weather_code: 85,
  is_day: 0,
};
const snow = {
  condition: "Snow",
  day: false,
  observedAt: current.time * 1000,
} as const;

beforeEach(() => {
  setSystemTime(snow.observedAt);
  cacheLife.mockClear();
});

afterEach(() => {
  setSystemTime();
  ENV.VERCEL = true;
  ENV.NODE_ENV = "production";
});

test("only accepts location headers on a production deployment", async () => {
  using provider = spyOn(globalThis, "fetch").mockRejectedValue(new Error());
  ENV.VERCEL = false;
  expect(await getWeather()).toBeNull();
  ENV.VERCEL = true;
  ENV.NODE_ENV = "development";
  expect(await getWeather()).toBeNull();
  expect(provider).not.toHaveBeenCalled();
});

test("requires both valid coordinates before querying weather", async () => {
  using provider = spyOn(globalThis, "fetch").mockRejectedValue(new Error());
  headers.mockResolvedValueOnce(new Headers());
  expect(await getWeather()).toBeNull();
  for (const [name, value] of [
    ["latitude", ""],
    ["latitude", "90.01"],
    ["longitude", "-180.01"],
    ["longitude", "1,2"],
    ["longitude", "NaN"],
  ]) {
    const invalid = new Headers(request);
    invalid.set(`x-vercel-ip-${name}`, value);
    headers.mockResolvedValueOnce(invalid);
    expect(await getWeather()).toBeNull();
  }
  expect(provider).not.toHaveBeenCalled();
});

test("only sends a quarter-degree cell and returns public conditions", async () => {
  using provider = spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ latitude: 37.75, longitude: -122.5, current }),
  );
  const weather = await getWeather();
  expect(provider).toHaveBeenCalledTimes(1);
  const outgoing = new Request(...provider.mock.calls[0]);
  const url = new URL(outgoing.url);
  expect(url.origin + url.pathname).toBe(
    "https://api.open-meteo.com/v1/forecast",
  );
  expect(Object.fromEntries(url.searchParams)).toEqual({
    latitude: "37.75",
    longitude: "-122.5",
    current: "weather_code,is_day",
    timeformat: "unixtime",
  });
  expect([...outgoing.headers]).toEqual([]);
  expect(weather).toEqual(snow);
  expect(cacheLife).toHaveBeenCalledWith({ revalidate: 900, expire: 1200 });
});

test.each([
  [0, "Clear"],
  [2, "Cloudy"],
  [48, "Fog"],
  [56, "Drizzle"],
  [82, "Rain"],
  [77, "Snow"],
  [97, "Storm"],
] as const)("maps WMO %i to %s", async (code, condition) => {
  using _provider = spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ current: { ...current, weather_code: code, is_day: 1 } }),
  );
  const weather = await getWeather();
  expect(weather).toMatchObject({ condition, day: true });
});

test("skips unavailable or unrecognized conditions", async () => {
  using provider = spyOn(globalThis, "fetch").mockRejectedValue(
    new Error("Timeout"),
  );
  expect(await getWeather()).toBeNull();
  expect(cacheLife).toHaveBeenCalledWith({ revalidate: 60, expire: 120 });
  for (const response of [
    Response.json({ current }, { status: 429 }),
    Response.json({ current: { ...current, is_day: null } }),
    Response.json({ current: { ...current, weather_code: 100 } }),
  ]) {
    provider.mockResolvedValueOnce(response);
    expect(await getWeather()).toBeNull();
  }
});

test("expires stale readings and rejects large clock skew", async () => {
  for (const [age, expected] of [
    [-5 * 60_000 - 1, null],
    [-5 * 60_000, snow],
    [45 * 60_000 - 1, snow],
    [45 * 60_000, null],
  ] as const) {
    using _provider = spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ current }),
    );
    setSystemTime(snow.observedAt + age);
    expect(await getWeather()).toEqual(expected);
  }
});
