"use client";

import * as stylex from "@stylexjs/stylex";
import { ImageOff } from "lucide-react";
import { useCallback, useState, type ComponentPropsWithoutRef } from "react";

import { lightbox } from "#design/interaction.stylex";
import type { StyleInput } from "#design/style.type";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";

import { styles } from "./image.style";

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
  xstyle?: StyleInput;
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
