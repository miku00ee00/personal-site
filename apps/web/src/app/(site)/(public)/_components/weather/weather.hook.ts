import { once, sample } from "es-toolkit";
import { useAtomValue, useStore } from "jotai";
import { useEffect, useState } from "react";

import { ENV } from "#env/env.browser";
import { getWindow, getDocument, onDocumentEvent } from "#modules/browser";

import { getWeather } from "../../_actions/weather.actions";
import {
  isCurrent,
  weatherLifetime,
  type Weather,
} from "../../_helpers/weather.schema";
import {
  ambientEnabledAtom,
  ambientSettingsAtom,
  automaticWeatherAtom,
} from "./ambient.atom";
import { ambientTheme } from "./ambient.helper";

const previewWeather = once((): Weather | null => {
  const samples = new Map<string, Weather["condition"]>([
    ["clear", "Clear"],
    ["night", "Clear"],
    ["cloudy", "Cloudy"],
    ["fog", "Fog"],
    ["rain", "Rain"],
    ["snow", "Snow"],
    ["storm", "Storm"],
  ]);
  const name =
    new URLSearchParams(getWindow().location.search).get("weather") ??
    sample([...samples.keys()]);
  const condition = samples.get(name);
  return condition
    ? { condition, day: name !== "night", observedAt: Date.now() }
    : null;
});

const useWeather = () => {
  const store = useStore();
  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => {
    if (ENV.NODE_ENV === "development") {
      setWeather(previewWeather());
      return;
    }
    const page = getDocument();
    let timer: ReturnType<typeof setTimeout>;
    let disposed = false;
    let pending = false;
    let cached: Weather | null = null;
    let refreshAt = 0;
    const refresh = async () => {
      pending = true;
      cached = await getWeather().catch(() => null);
      if (disposed) return;
      pending = false;
      refreshAt = Date.now() + 15 * 60_000;
      update();
    };
    const update = () => {
      clearTimeout(timer);
      if (!store.get(automaticWeatherAtom)) {
        setWeather(null);
        return;
      }
      if (page.hidden) return;
      const now = Date.now();
      const current = cached && isCurrent(cached, now) ? cached : null;
      setWeather(current);
      if (!pending && now >= refreshAt) void refresh();

      // Expire old readings even if a replacement is still in flight.
      const expiry = current ? current.observedAt + weatherLifetime : Infinity;
      const next = pending ? expiry : Math.min(refreshAt, expiry);
      if (Number.isFinite(next)) timer = setTimeout(update, next - now);
    };
    // Mount the stored preferences before deciding whether to fetch.
    const unsubscribe = store.sub(automaticWeatherAtom, update);
    update();
    const unlisten = onDocumentEvent("visibilitychange", update);
    return () => {
      unsubscribe();
      disposed = true;
      clearTimeout(timer);
      unlisten();
    };
  }, [store]);
  return weather;
};

export const useWeatherAppearance = () => {
  const enabled = useAtomValue(ambientEnabledAtom);
  const settings = useAtomValue(ambientSettingsAtom);
  const weather = useWeather();
  const scene = enabled ? ambientTheme(settings.scene, weather) : null;
  return { scene, settings };
};
