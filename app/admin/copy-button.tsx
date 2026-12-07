"use client";

import { useEffect, useRef, useState } from "react";

export function CopyButton({ text, label = "Copiază" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt("Copiază linkul:", text);
    }
  }

  return (
    <button type="button" onClick={copy} className={btn} aria-live="polite">
      {copied ? "Copiat!" : label}
    </button>
  );
}

const btn =
  "rounded-md border border-black/20 px-2.5 py-1 text-xs font-medium hover:bg-black/5 dark:border-white/20 dark:hover:bg-white/10";
