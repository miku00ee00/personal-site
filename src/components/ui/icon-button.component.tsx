import * as stylex from "@stylexjs/stylex";

import Button, { type ButtonProps } from "./button.component";
const styles = stylex.create({
  button: {
    width: "var(--button-height)",
    paddingTop: "0px",
    paddingRight: "0px",
    paddingBottom: "0px",
    paddingLeft: "0px",
  },
});
type Props = ButtonProps & {
  "aria-label": string;
};
export default function IconButton({
  xstyle,
  variant = "ghost",
  ...props
}: Props) {
  return (
    <Button {...props} variant={variant} xstyle={[styles.button, xstyle]} />
  );
}
