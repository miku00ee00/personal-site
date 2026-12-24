"use client";
import { useEffect } from "react";

import {
  MODAL_ANCHOR,
  MODAL_BOUNDARY,
} from "#site/components/ui/modal/modal.const";
import { useModal } from "#site/components/ui/modal/modal.hook";

export default function DashboardModalOptions() {
  const { setDefaultOptions } = useModal();
  useEffect(() => {
    setDefaultOptions({
      boundary: MODAL_BOUNDARY.ANCHOR,
      positionAnchor: MODAL_ANCHOR.DASHBOARD,
    });
    return () => {
      setDefaultOptions({
        boundary: MODAL_BOUNDARY.VIEWPORT,
        positionAnchor: MODAL_ANCHOR.BODY,
      });
    };
  }, [setDefaultOptions]);
  return null;
}
