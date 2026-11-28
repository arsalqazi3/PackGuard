"use client";

import { useEffect } from "react";
import { initLight } from "@/lib/light-behaviour";
import { initDark } from "@/lib/dark-behaviour";

// The pages are static markup. This runs the page's small script once after hydration.
// The guard keeps React's development double-mount from starting timers twice.
export default function Behaviour({ page }: { page: "light" | "dark" }) {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.enhanced) return;
    root.dataset.enhanced = "true";
    if (page === "light") initLight();
    else initDark();
  }, [page]);
  return null;
}
