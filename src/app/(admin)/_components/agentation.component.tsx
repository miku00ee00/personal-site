"use client";
import dynamic from "next/dynamic";
const DevTools =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("agentation").then((pkg) => pkg.Agentation), {
        ssr: false,
      })
    : () => null;
export default DevTools;
