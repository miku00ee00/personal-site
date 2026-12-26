import type { ComponentProps } from "react";

import { Snake } from "#components/snake/snake.component";

import { snakePalette } from "./palette";

const TerminalSnake = (
  props: Omit<ComponentProps<typeof Snake>, "palette">,
) => <Snake {...props} palette={snakePalette} />;

export default TerminalSnake;
