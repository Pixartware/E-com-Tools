"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/";
const SCRAMBLE_WINDOW = 6;
const DURATION = 420;

interface ScrambleTextProps {
  text: string;
  className?: string;
  pill?: boolean;
  mono?: boolean;
  triggerOnMount?: boolean;
  /** Incrementing this counter from a parent card's onPointerEnter triggers the cipher sweep. */
  triggerSignal?: number;
}

export function ScrambleText({
  text,
  className = "",
  pill = false,
  mono = true,
  triggerOnMount = false,
  triggerSignal = 0,
}: ScrambleTextProps) {
  const [scrambled, setScrambled] = useState<string | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const activeRef = useRef(false);

  const stopAnim = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    activeRef.current = false;
  }, []);

  const triggerScramble = useCallback(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (activeRef.current) return;
    activeRef.current = true;
    stopAnim();
    activeRef.current = true;

    const startTime = performance.now();
    const len = text.length;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / DURATION);
      const revealIndex = Math.floor(progress * (len + SCRAMBLE_WINDOW)) - SCRAMBLE_WINDOW;

      let result = "";
      for (let i = 0; i < len; i++) {
        const ch = text[i];
        if (ch === " " || ch === "\n" || ch === "\t" || i < revealIndex) {
          result += ch;
        } else if (i < revealIndex + SCRAMBLE_WINDOW) {
          result += CHARS[Math.floor(Math.random() * CHARS.length)];
        } else {
          result += ch;
        }
      }

      if (progress < 1) {
        setScrambled(result);
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setScrambled(null);
        activeRef.current = false;
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  }, [stopAnim, text]);

  useEffect(() => {
    if (!triggerOnMount) return;
    const id = setTimeout(() => {
      triggerScramble();
    }, 60);
    return () => {
      clearTimeout(id);
      stopAnim();
    };
  }, [triggerOnMount, triggerScramble, stopAnim]);

  useEffect(() => {
    if (triggerSignal <= 0) return;
    const id = setTimeout(() => {
      triggerScramble();
    }, 0);
    return () => clearTimeout(id);
  }, [triggerSignal, triggerScramble]);

  useEffect(() => stopAnim, [stopAnim]);

  return (
    <span
      onPointerEnter={triggerScramble}
      className={`inline-block transition-colors ${mono ? "font-mono" : ""} ${
        pill ? "link-pill" : ""
      } ${className}`}
    >
      {scrambled ?? text}
    </span>
  );
}
