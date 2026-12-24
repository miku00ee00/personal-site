import * as stylex from "@stylexjs/stylex";
import { Provider } from "jotai/react";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { getTerminalDirectory } from "#lib/server/desk/terminal-directory.service";
import { TerminalScreen } from "#terminal/components/workspace/workspace.component";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

import "./_design/stylex.css";

const styles = stylex.create({
  terminal: {
    backgroundColor: ansi.background,
    color: ansi.text,
    colorScheme: "dark",
    display: "block",
    width: "100%",
    height: "100dvh",
    containerName: "terminal",
    containerType: "size",
    overflow: "clip",
    cursor: "auto",
    textAlign: "left",
    fontFamily: '"DejaVu Sans Mono", Menlo, "Liberation Mono", monospace',
    fontWeight: 400,
    lineHeight: 1.48,
    fontStyle: "normal",
    fontVariantLigatures: "none",
    "::selection": { backgroundColor: ansi.text, color: ansi.background },
  },
});

// A passkey challenge sets a cookie between prompts. Keep the workspace
// mounted when Next refreshes a different page segment in response.
const Screen = async () => {
  const documentRequest =
    (await headers()).get("sec-fetch-dest") === "document";
  const data = await getTerminalDirectory().catch((error: unknown) => {
    unstable_rethrow(error);
    console.error("Could not read terminal directory.", error);
    return null;
  });

  return (
    <main {...stylex.props(styles.terminal)} aria-label="Nest terminal">
      <TerminalScreen data={data} documentRequest={documentRequest} />
    </main>
  );
};

const TerminalLayout = ({ children }: Readonly<{ children: ReactNode }>) => (
  <html lang="en">
    <body>
      <Provider>
        {children}
        <Suspense
          fallback={<div {...stylex.props(styles.terminal)} aria-busy="true" />}
        >
          <Screen />
        </Suspense>
      </Provider>
    </body>
  </html>
);

export default TerminalLayout;
