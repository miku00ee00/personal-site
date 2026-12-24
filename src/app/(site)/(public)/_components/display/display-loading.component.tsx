import * as stylex from "@stylexjs/stylex";

import Loading from "#site/components/ui/loading.component";
import { space } from "#site/design/tokens/layout.stylex";

import { displayMaterial } from "../../_design/materials.stylex";
const styles = stylex.create({
  root: {
    height: "100%",
    minHeight: 0,
    padding: space.md,
    color: displayMaterial.phosphor,
  },
});
export function DisplayLoading() {
  return <Loading tone="inherit" xstyle={styles.root} />;
}
