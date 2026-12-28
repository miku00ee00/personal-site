"use client";
import { flushSync } from "react-dom";

let transition: ViewTransition | undefined;
let revision = 0;

/** Commit one complete appearance before the new snapshot is captured. */
export const applyThemeChange = (
  page: Document,
  apply: () => void,
  animate: boolean,
) => {
  const current = ++revision;
  transition?.skipTransition();
  const commit = () => {
    if (current !== revision) return;
    flushSync(apply);
    // Resolve component color transitions before taking the new-theme snapshot.
    page.documentElement.getBoundingClientRect();
    for (const animation of page.getAnimations()) {
      if (
        typeof CSSTransition !== "undefined" &&
        animation instanceof CSSTransition &&
        /color|fill|stroke|shadow|background|filter/.test(
          animation.transitionProperty,
        )
      )
        animation.finish();
    }
  };
  if (!animate) {
    apply();
    return;
  }
  if (
    typeof page.startViewTransition !== "function" ||
    page.visibilityState !== "visible"
  ) {
    commit();
    return;
  }
  const active = page.startViewTransition(commit);
  transition = active;
  void active.ready
    .then(() => {
      for (const animation of page.getAnimations()) {
        const effect = animation.effect;
        if (
          effect instanceof KeyframeEffect &&
          effect.pseudoElement?.startsWith("::view-transition")
        ) {
          effect.updateTiming({
            duration: 300,
            easing: "ease-in-out",
          });
        }
      }
    })
    .catch(() => {
      /* A newer preference can skip an obsolete snapshot. */
    });
  void active.finished.finally(() => {
    if (transition === active) transition = undefined;
  });
};
