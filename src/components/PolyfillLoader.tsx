"use client";

import { useEffect } from "react";

export function PolyfillLoader() {
  useEffect(() => {
    if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
      import("@oddbird/popover-polyfill").catch(() => {});
    }
  }, []);

  return null;
}
