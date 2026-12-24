import type { ReactNode } from "react";

import "./_design/stylex.css";

const TerminalLayout = ({ children }: Readonly<{ children: ReactNode }>) => (
  <html lang="en">
    <body>{children}</body>
  </html>
);

export default TerminalLayout;
