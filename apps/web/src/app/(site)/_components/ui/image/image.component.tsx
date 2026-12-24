"use client";

import * as stylex from "@stylexjs/stylex";
import { ImageOff } from "lucide-react";
import { useCallback, useState, type ComponentPropsWithoutRef } from "react";

import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";

import { viewer, lightbox } from "./image.stylex";

const sunrise = stylex.keyframes({
  "0%": { transform: "translateY(0px)", opacity: 0.65 },
  "50%": { transform: "translateY(-1.5px)", opacity: 1 },
  "100%": { transform: "translateY(0px)", opacity: 0.65 },
});
const fadeIn = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });

const styles = stylex.create({
  root: {
    position: "relative",
    width: "100%",
    transitionProperty:
      "color, background-color, border-color, opacity, box-shadow, transform, translate, scale",
    transitionDuration: motionToken.fast,
    transitionTimingFunction: "ease",
  },
  framed: {
    borderTopLeftRadius: shape.control,
    borderTopRightRadius: shape.control,
    borderBottomRightRadius: shape.control,
    borderBottomLeftRadius: shape.control,
    borderTopWidth: shape.fine,
    borderRightWidth: shape.fine,
    borderBottomWidth: shape.fine,
    borderLeftWidth: shape.fine,
    borderTopStyle: "solid",
    borderRightStyle: "solid",
    borderBottomStyle: "solid",
    borderLeftStyle: "solid",
    borderTopColor: {
      default: color.line,
      ":hover": color.borderStrong,
    },
    borderRightColor: {
      default: color.line,
      ":hover": color.borderStrong,
    },
    borderBottomColor: {
      default: color.line,
      ":hover": color.borderStrong,
    },
    borderLeftColor: {
      default: color.line,
      ":hover": color.borderStrong,
    },
    backgroundColor: color.surfaceMuted,
  },
  unframed: {
    borderTopLeftRadius: "0",
    borderTopRightRadius: "0",
    borderBottomRightRadius: "0",
    borderBottomLeftRadius: "0",
    borderTopStyle: "none",
    borderRightStyle: "none",
    borderBottomStyle: "none",
    borderLeftStyle: "none",
    backgroundColor: "transparent",
  },
  fixedSize: {
    aspectRatio: "1",
  },
  preview: {
    overflow: "hidden",
  },
  button: {
    position: "relative",
    cursor: { default: "pointer", ":disabled": "default" },
  },
  fluidButton: {
    display: "block",
    minWidth: "100%",
  },
  fixedButton: {
    height: "100%",
    width: "100%",
  },
  image: {
    display: "block",
    height: "auto",
    maxWidth: "none",
  },
  thumbnailImage: {
    display: "block",
    height: "100%",
    width: "100%",
  },
  fluidImage: {
    width: "100%",
    maxWidth: "100%",
  },
  contain: {
    objectFit: "contain",
  },
  cover: {
    objectFit: "cover",
  },
  placeholder: {
    position: "absolute",
    inset: 0,
    display: "grid",
    placeItems: "center",
    pointerEvents: "none",
    color: color.muted,
    backgroundColor: color.surfaceMuted,
  },
  sun: {
    animationName: { default: sunrise, [media.reduce]: "none" },
    animationDuration: motionToken.wave,
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  },
  reserveSpace: { minHeight: "48px" },
  pendingImage: { opacity: 0 },
  reveal: {
    animationName: { default: fadeIn, [media.reduce]: "none" },
    animationDuration: motionToken.fast,
    animationTimingFunction: "ease-out",
  },
  hoverZoom: {
    transitionProperty: "transform, translate, scale",
    transitionDuration: motionToken.fast,
    transitionTimingFunction: "ease",
    scale: {
      default: null,
      [stylex.when.ancestor(":hover", lightbox)]: 1.05,
    },
  },
  overlay: {
    pointerEvents: "none",
    position: "absolute",
    top: "0px",
    right: "0px",
    bottom: "0px",
    left: "0px",
    backgroundColor: {
      default: "transparent",
      [stylex.when.ancestor(":hover", lightbox)]:
        `color-mix(in srgb, ${viewer.canvas} 10%, transparent)`,
    },
    transitionProperty:
      "color, background-color, border-color, text-decoration-color",
    transitionDuration: motionToken.fast,
    transitionTimingFunction: "ease",
  },
});

interface Props extends ComponentPropsWithoutRef<"div"> {
  /** Image source URL. */
  src?: string;
  /** Accessible image description. */
  alt?: string;
  /** Intrinsic dimensions reserve the image ratio in fluid layouts. */
  width?: number;
  height?: number;
  /** Optional controls rendered over the image container. */
  actionRender?: () => React.ReactNode;
  /** Composable styles for the outer image container. */
  xstyle?: stylex.StyleXStyles;
  /** Image object-fit mode. */
  fit?: "cover" | "contain";
  /** Shows a hover dim overlay when enabled. Disabled by default. */
  overlay?: boolean;
  /** Thumbnail keeps a square frame; fluid uses the image's natural ratio. */
  variant?: "thumbnail" | "fluid";
  /** Enables the default framed thumbnail surface. Disabled by default. */
  framed?: boolean;
}
type PreviewProps = Pick<
  Props,
  "src" | "alt" | "width" | "height" | "variant" | "fit" | "overlay"
>;
type ImageStatus = "loading" | "loaded" | "cached" | "error";

function ImagePreview({
  src,
  alt,
  width,
  height,
  variant,
  fit,
  overlay,
}: PreviewProps) {
  const [status, setStatus] = useState<ImageStatus>(src ? "loading" : "error");
  const syncCompletedImage = useCallback((image: HTMLImageElement | null) => {
    if (image?.complete) setStatus(image.naturalWidth > 0 ? "cached" : "error");
  }, []);
  const isFluid = variant === "fluid";
  const failed = status === "error";
  const showPlaceholder = status === "loading" || failed;
  const unavailable = defaultDictionary.common.imageUnavailable;
  return (
    <button
      type="button"
      disabled={failed}
      aria-label={
        failed
          ? [unavailable, alt].filter(Boolean).join(": ")
          : alt
            ? `Preview ${alt}`
            : "Preview image"
      }
      data-viewer-trigger={failed ? undefined : true}
      data-src={src}
      data-alt={alt}
      {...stylex.props(
        styles.button,
        isFluid ? styles.fluidButton : styles.fixedButton,
        isFluid &&
          showPlaceholder &&
          (!src || !width || !height) &&
          styles.reserveSpace,
      )}
    >
      {src && (
        /* oxlint-disable-next-line next/no-img-element -- The viewer accepts arbitrary remote URLs and preserves natural image dimensions. */
        <img
          ref={syncCompletedImage}
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading="lazy"
          onLoad={() =>
            setStatus((current) => (current === "cached" ? current : "loaded"))
          }
          onError={() => setStatus("error")}
          {...stylex.props(
            isFluid ? styles.image : styles.thumbnailImage,
            isFluid && styles.fluidImage,
            fit === "contain" ? styles.contain : styles.cover,
            !isFluid && styles.hoverZoom,
            showPlaceholder && styles.pendingImage,
            status === "loaded" && styles.reveal,
          )}
        />
      )}
      {showPlaceholder && (
        <span aria-hidden="true" {...stylex.props(styles.placeholder)}>
          {failed ? (
            <ImageOff size={28} strokeWidth={1.5} />
          ) : (
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path d="m3.5 17 5-5 4 4 3-3 5.5 5.5" />
              <circle cx="15.5" cy="9" r="1.6" {...stylex.props(styles.sun)} />
            </svg>
          )}
        </span>
      )}
      {overlay ? <span {...stylex.props(styles.overlay)} /> : null}
    </button>
  );
}
export default function Image({
  src,
  alt,
  width,
  height,
  actionRender,
  xstyle,
  fit = "cover",
  overlay = false,
  variant = "thumbnail",
  framed = false,
  ...props
}: Props) {
  const isFluid = variant === "fluid";
  return (
    <div
      {...props}
      {...stylex.props([
        [styles.root, lightbox],
        framed ? styles.framed : styles.unframed,
        isFluid ? null : styles.fixedSize,
        styles.preview,
        xstyle,
      ])}
    >
      <ImagePreview
        key={src}
        src={src}
        alt={alt}
        width={width}
        height={height}
        variant={variant}
        fit={fit}
        overlay={overlay}
      />
      {actionRender?.()}
    </div>
  );
}
