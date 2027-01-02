import { usePlayback } from "#hooks/audio/playback.hook";
import { sendToDesk } from "#terminal/browser/desk.browser";
import { useDesk } from "#terminal/components/navigation/frame.hook";

export const useMusic = () => {
  const desk = useDesk();
  const local = usePlayback();
  const playback = desk
    ? desk.player
    : local && {
        title: local.track.title,
        active: local.active,
        error: local.state === "error",
      };
  const music = (playing: boolean) => {
    if (!playback) return "No playable tracks";
    if (desk) sendToDesk({ type: "terminal:music", playing });
    else if (local && local.active !== playing) local.toggle();
    return `${playing ? "Play" : "Pause"} ${playback.title}`;
  };
  return { playback, music };
};
