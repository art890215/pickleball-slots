"use client";

import { useState } from "react";

export function CopyButton({
  text,
  label = "Copy link",
  className = "inline-flex min-h-9 items-center rounded-md border border-field bg-white px-3 text-[13px] font-semibold text-ink hover:border-ink hover:bg-surface",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt("Copy:", text);
        }
      }}
      className={className}
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}
