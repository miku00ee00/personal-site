import * as stylex from "@stylexjs/stylex";

import { objectShadow } from "../../_design/materials.stylex";

const styles = stylex.create({
  root: { position: "relative", width: "118px", height: "35px" },
  pencil: {
    position: "absolute",
    left: "52px",
    top: "-34px",
    width: "7px",
    height: "100px",
    backgroundImage:
      "linear-gradient(90deg, #635b46 20%, #a29a7a 25%, #4b4b3d 55%, #353b31 70%)",
    borderRadius: "2px",
    transform: "rotate(75deg)",
    boxShadow: objectShadow.detail,
  },
  tip: {
    position: "absolute",
    bottom: "-17px",
    width: "7px",
    height: "20px",
    backgroundImage: "linear-gradient(#d7b68b 0 70%, #34382c 70%)",
    clipPath: "polygon(0 0,100% 0,50% 100%)",
  },
});
export function Pencil() {
  return (
    <div {...stylex.props(styles.root)}>
      <span {...stylex.props(styles.pencil)}>
        <i {...stylex.props(styles.tip)} />
      </span>
    </div>
  );
}
