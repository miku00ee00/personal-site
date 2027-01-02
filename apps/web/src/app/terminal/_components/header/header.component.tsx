import * as stylex from "@stylexjs/stylex";
import { Maximize2, Minimize2, Power } from "lucide-react";

import { useRequiredContext } from "#hooks/required-context.hook";
import { sendToDesk, shutdown } from "#terminal/browser/desk.browser";
import { AuthContext } from "#terminal/components/auth-context.const";
import { useDesk } from "#terminal/components/navigation/frame.hook";
import { common } from "#terminal/design/common.style";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";
import { useMusic } from "#terminal/hooks/music.hook";

import { Clock } from "./clock.component";
import { Prompt } from "./prompt.component";

const styles = stylex.create({
  header: { gap: { default: "1ch", [media.narrow]: "0.5ch" } },
  title: { flexGrow: "1", flexShrink: "1", flexBasis: "0%", whiteSpace: "pre" },
  shortTitle: {
    "::before": {
      content: { default: "none", [media.tiny]: '"$ "' },
      color: ansi.green,
    },
  },
  track: { maxWidth: "26%" },
});

export const Header = ({
  title,
  home = false,
  onShutdown = shutdown,
}: Readonly<{
  title: string;
  home?: boolean;
  onShutdown?: () => void;
}>) => {
  const authenticated = useRequiredContext(AuthContext);
  const desk = useDesk();
  const enlarged = desk?.enlarged;
  const { playback, music } = useMusic();
  return (
    <header {...stylex.props(common.row, styles.header)}>
      <h1
        {...stylex.props(
          common.ellipsis,
          styles.title,
          !home && styles.shortTitle,
        )}
      >
        <Prompt authenticated={authenticated} reading={!home} />
        {title}
      </h1>
      {home && playback?.error && (
        <span {...stylex.props(common.dim, common.optional)}>
          Audio unavailable
        </span>
      )}
      {home && playback?.active && (
        <button
          type="button"
          onClick={() => music(false)}
          {...stylex.props(
            common.control,
            common.dim,
            common.ellipsis,
            styles.track,
            common.optional,
          )}
        >
          Ⅱ {playback.title}
        </button>
      )}
      <Clock reading={!home} />
      {desk && (
        <>
          <button
            type="button"
            aria-label={enlarged ? "Restore terminal" : "Enlarge terminal"}
            title={enlarged ? "Restore terminal" : "Enlarge terminal"}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => sendToDesk({ type: "terminal:toggle" })}
            {...stylex.props(common.control, common.headerAction)}
          >
            {enlarged ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <button
            type="button"
            aria-label="Shut down terminal"
            title="Shut down terminal"
            onMouseDown={(event) => event.preventDefault()}
            onClick={onShutdown}
            {...stylex.props(common.control, common.headerAction)}
          >
            <Power size={15} />
          </button>
        </>
      )}
    </header>
  );
};
