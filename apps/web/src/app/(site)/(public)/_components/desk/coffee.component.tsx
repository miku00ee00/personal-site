import * as stylex from "@stylexjs/stylex";

import { media, shape } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";

import { objectShadow } from "../../_design/materials.stylex";
import { objectMarker } from "../../_design/object-feedback.stylex";

const styles = stylex.create({
  coffee: {
    position: "relative",
    width: "100%",
    aspectRatio: "145 / 130",
    containerType: "inline-size",
  },
  saucer: {
    position: "absolute",
    width: "89.6552%",
    aspectRatio: "1",
    borderRadius: shape.round,
    backgroundImage:
      "radial-gradient(circle, light-dark(#ede3d2, #928a77) 46%, light-dark(#d3c6b0, #726b5b) 48%, light-dark(#fcf7ec, #b1a994) 51%, light-dark(#e8ddcb, #8e8571) 69%, light-dark(#cabda5, #655e4e) 71%)",
    boxShadow: objectShadow.lifted,
  },
  vessel: {
    position: "absolute",
    inset: 0,
    transformOrigin: "44.4827% 48.8462%",
    transform: {
      default: "rotate(0deg)",
      [media.motion]: {
        default: null,
        [media.hover]: {
          default: null,
          [stylex.when.ancestor(":hover", objectMarker)]: "rotate(8deg)",
        },
      },
    },
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
  },
  handle: {
    position: "absolute",
    right: "2.7586%",
    top: "36.9231%",
    width: "22.069%",
    aspectRatio: "32 / 25",
    borderWidth: "5.5173cqw",
    borderStyle: "solid",
    borderColor: "light-dark(#ece3d3, #9b927f)",
    borderTopLeftRadius: "calc(500cqw / 145)",
    borderTopRightRadius: "calc(1100cqw / 145)",
    borderBottomRightRadius: "calc(1100cqw / 145)",
    borderBottomLeftRadius: "calc(500cqw / 145)",
    boxShadow: objectShadow.detail,
  },
  cup: {
    position: "absolute",
    width: "62.7586%",
    aspectRatio: "1",
    left: "13.1034%",
    top: "13.8462%",
    borderRadius: shape.round,
    borderWidth: "4.8276cqw",
    borderStyle: "solid",
    borderColor: "light-dark(#fbf5e8, #b9b09b)",
    backgroundImage:
      "radial-gradient(ellipse at 40% 35%, #795039, #4a2d1e 68%, #b89367 71%, #67442d 75%)",
    boxShadow:
      "3px 5px 7px light-dark(#4c392f40, #0004), inset 2px 3px 5px #0006",
  },
  coffeeShine: {
    position: "absolute",
    left: "18.1818%",
    top: "15.5844%",
    width: "62.3377%",
    aspectRatio: "8 / 5",
    borderTopWidth: "1.3794cqw",
    borderTopStyle: "solid",
    borderTopColor: "light-dark(#e9bc8055, #e9bc8040)",
    borderRadius: shape.round,
    transform: "rotate(-25deg)",
  },
});

export function Coffee() {
  return (
    <div {...stylex.props(styles.coffee, objectMarker)}>
      <span {...stylex.props(styles.saucer)} />
      <span {...stylex.props(styles.vessel)}>
        <span {...stylex.props(styles.handle)} />
        <span {...stylex.props(styles.cup)}>
          <i {...stylex.props(styles.coffeeShine)} />
        </span>
      </span>
    </div>
  );
}
