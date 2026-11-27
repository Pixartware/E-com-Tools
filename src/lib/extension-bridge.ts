"use client";

export interface ExtensionBridgeResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  version?: string;
}

export interface ExtensionProductPage {
  market?: string;
  kind?: string;
  title?: string;
  brand?: string;
  bullets?: string[];
  description?: string;
  images?: number;
  imageUrls?: string[];
}

export interface ExtensionTemplateField {
  key: string;
  label: string;
  kind: "text" | "select" | "multi" | "check";
  value: string;
}

export interface ExtensionTemplatePayload {
  _id?: string;
  name: string;
  category?: string;
  fields: ExtensionTemplateField[];
  shop?: string;
}

/**
 * Send a request to the installed E-com Tools Chrome Extension content bridge (`site-bridge.js`).
 * Resolves with `null` if the extension does not respond within `timeoutMs`.
 */
export function askExtension<T = unknown>(
  payload: Record<string, unknown>,
  timeoutMs = 1500
): Promise<ExtensionBridgeResponse<T> | null> {
  if (typeof window === "undefined") return Promise.resolve(null);

  return new Promise((resolve) => {
    const id = `et_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let settled = false;

    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };

    const onMessage = (e: MessageEvent) => {
      if (
        e.source !== window ||
        e.origin !== window.location.origin ||
        e.data?.etBridge !== "answer" ||
        e.data?.id !== id
      ) {
        return;
      }
      if (settled) return;
      settled = true;
      cleanup();
      resolve((e.data?.data as ExtensionBridgeResponse<T>) ?? null);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(null);
    }, timeoutMs);

    window.addEventListener("message", onMessage);
    window.postMessage({ etBridge: "ask", id, ...payload }, window.location.origin);
  });
}

/** Check whether the E-com Tools Chrome Extension bridge is active on this page. */
export async function isExtensionInstalled(): Promise<string | null> {
  const res = await askExtension({ type: "ping" }, 600);
  if (res?.ok) return res.version || "1.0.0";
  return null;
}
