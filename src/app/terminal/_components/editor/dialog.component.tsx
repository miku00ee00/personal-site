import type { ComponentPropsWithoutRef } from "react";

const show = (dialog: HTMLDialogElement) => {
  dialog.showModal();
  return () => dialog.close();
};

export const Dialog = (props: ComponentPropsWithoutRef<"dialog">) => (
  <dialog {...props} ref={show} />
);
