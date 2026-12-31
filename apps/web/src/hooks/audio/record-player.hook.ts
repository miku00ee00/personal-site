"use client";
import { useAtomValue } from "jotai";
import { useCallback, useEffect, useRef, useState } from "react";

import { playbackModeAtom } from "#atoms/audio/record-preferences.atom";
import type { AudioTrack } from "#modules/audio/audio.schema";
import { clampPosition, nextRecordTrack } from "#modules/audio/playback.helper";
import { onWindowEvent } from "#modules/browser";

import { createLiveSpectrum } from "./live-spectrum.browser";
import { useRecordSession } from "./record-session.hook";

type PlaybackState = "idle" | "loading" | "playing" | "blocked" | "error";
type Intent = "idle" | "playing";
export function useRecordPlayer(playlist: readonly AudioTrack[]) {
  const tracks = useRef(playlist);
  tracks.current = playlist;
  const playbackMode = useAtomValue(playbackModeAtom);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [spectrum] = useState(createLiveSpectrum);
  useEffect(() => spectrum.dispose, [spectrum]);
  const intent = useRef<Intent>("idle");
  const request = useRef(0);
  const {
    getSession,
    setSession,
    isReady,
    setReady,
    getPendingPosition,
    setPendingPosition,
    position,
    setPosition,
    duration,
    setDuration,
    track,
    setTrackId,
    persist,
    capture,
    captureProgress,
    readSession,
    subscribeSession,
  } = useRecordSession(audioRef, playlist);
  const [state, setState] = useState<PlaybackState>("idle");
  const [mediaSrc, setMediaSrc] = useState<string | null>(null);
  const active = state === "loading" || state === "playing";

  useEffect(() => {
    if (!active) spectrum.pause();
  }, [active, spectrum]);

  const prepareTrack = useCallback(
    (selected: AudioTrack, time: number) => {
      setTrackId(selected.id);
      setPosition(time);
      setDuration(selected.duration);
      setPendingPosition(time);
      setMediaSrc(null);
      const audio = audioRef.current;
      if (audio?.hasAttribute("src")) {
        audio.removeAttribute("src");
        audio.load();
      }
    },
    [setTrackId, setPosition, setDuration, setPendingPosition],
  );

  const stop = useCallback(() => {
    request.current++;
    intent.current = "idle";
    audioRef.current?.pause();
    capture();
    persist();

    setState("idle");
  }, [capture, persist]);
  const play = async (selected = track) => {
    const audio = audioRef.current;
    if (!audio || !isReady()) return;
    const id = ++request.current;
    intent.current = "playing";

    setState("loading");
    audio.volume = 0.45;
    if (audio.error || audio.getAttribute("src") !== selected.src) {
      setPendingPosition(getSession().positions[selected.id] ?? 0);
      audio.src = selected.src;
      setMediaSrc(selected.src);
    }
    try {
      spectrum.start(audio);
      await audio.play();
      if (request.current === id) setState("playing");
    } catch (error) {
      if (request.current !== id) return;
      intent.current = "idle";

      setState(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "blocked"
          : "error",
      );
    }
  };
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const restore = () => {
      const restored = readSession();
      if (isReady() && restored === getSession()) return;
      request.current++;
      intent.current = "idle";
      audioRef.current?.pause();
      setState("idle");

      setSession(restored);
      const selected =
        tracks.current.find((item) => item.id === restored.trackId) ??
        tracks.current[0];
      prepareTrack(selected, restored.positions[selected.id] ?? 0);
      setReady(true);
    };
    // Native storage subscriptions also reconcile changes from other tabs without autoplay.
    const unsubscribe = subscribeSession(() => {
      if (isReady()) restore();
    });
    restore();
    const page = audio.ownerDocument;
    const onVisibility = () => {
      if (page.hidden) stop();
    };
    page.addEventListener("visibilitychange", onVisibility);
    const offPagehide = onWindowEvent("pagehide", stop);
    return () => {
      audio.pause();
      capture(audio);
      stop();
      setReady(false);
      unsubscribe();
      page.removeEventListener("visibilitychange", onVisibility);
      offPagehide();
    };
  }, [
    capture,
    stop,
    readSession,
    subscribeSession,
    audioRef,
    getSession,
    setSession,
    isReady,
    setReady,
    prepareTrack,
  ]);

  useEffect(() => {
    if (!isReady()) return;
    const selected =
      playlist.find((item) => item.id === getSession().trackId) ?? playlist[0];
    const src = audioRef.current?.getAttribute("src");
    if (selected.id === getSession().trackId && (!src || src === selected.src))
      return;
    stop();
    setSession({ ...getSession(), trackId: selected.id });
    prepareTrack(selected, getSession().positions[selected.id] ?? 0);
    persist();
  }, [playlist, getSession, isReady, persist, prepareTrack, setSession, stop]);

  const select = (direction: -1 | 1) => {
    if (!isReady() || !audioRef.current) return;
    const nextIntent = intent.current;
    stop();
    const selected = nextRecordTrack(
      playlist,
      getSession().trackId,
      playbackMode,
      direction,
      Math.random(),
    );
    setSession({
      ...getSession(),
      trackId: selected.id,
      positions: { ...getSession().positions, [selected.id]: 0 },
    });
    prepareTrack(selected, 0);
    persist();
    if (nextIntent !== "idle") void play(selected);
  };
  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!isReady() || !audio) return;
    const time = clampPosition(value, duration);
    setPendingPosition(audio.readyState >= 1 ? null : time);
    if (audio.readyState >= 1) audio.currentTime = time;
    setSession({
      ...getSession(),
      positions: {
        ...getSession().positions,
        [getSession().trackId]: time,
      },
    });
    setPosition(time);
    persist();
  };
  return {
    audioRef,
    sampleSpectrum: spectrum.sample,
    state,
    active,
    mediaRequested: mediaSrc === track.src,
    track,
    position,
    duration,
    seek,
    previous: () => select(-1),
    next: () => select(1),
    toggle: () => {
      if (intent.current === "playing") stop();
      else void play();
    },
    onMetadata: () => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      setDuration(audio.duration);
      const pending = getPendingPosition();
      if (pending !== null) {
        audio.currentTime = clampPosition(pending, audio.duration);
        setPendingPosition(null);
      }
      capture();
    },
    onTimeUpdate: captureProgress,
    onError: () => {
      if (!audioRef.current?.error) return;
      stop();
      setState("error");
    },
    onEnded: () => {
      const audio = audioRef.current;
      if (!audio || intent.current === "idle") return;
      setSession({
        ...getSession(),
        positions: {
          ...getSession().positions,
          [getSession().trackId]: 0,
        },
      });
      audio.currentTime = 0;
      setPosition(0);
      persist();
      if (playbackMode === "repeat-one") void play();
      else select(1);
    },
    onPause: () => {
      const audio = audioRef.current;
      if (audio?.paused && !audio.ended && intent.current !== "idle") stop();
    },
    onWaiting: () => {
      if (intent.current !== "idle") setState("loading");
    },
    onPlaying: () => {
      if (intent.current !== "idle") setState("playing");
      else audioRef.current?.pause();
    },
  };
}
