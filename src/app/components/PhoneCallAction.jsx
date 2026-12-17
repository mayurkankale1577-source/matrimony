"use client";

import { useId, useState } from "react";

export default function PhoneCallAction({ phone = "", className = "", containerClassName = "" }) {
  const phoneNumber = String(phone).replace(/[^\d+]/g, "");
  const [hintOpen, setHintOpen] = useState(false);
  const tooltipId = useId();

  if (phoneNumber) {
    return (
      <a href={`tel:${phoneNumber}`} aria-label="फोन करा" className={className}>
        <span aria-hidden="true">📞</span>
      </a>
    );
  }

  return (
    <span className={`group relative inline-flex ${containerClassName}`}>
      <button
        type="button"
        aria-label="फोन नंबर जोडलेला नाही"
        aria-describedby={tooltipId}
        aria-expanded={hintOpen}
        onClick={() => setHintOpen((open) => !open)}
        onBlur={() => setHintOpen(false)}
        className={`${className} cursor-help`}
      >
        <span aria-hidden="true">📞</span>
      </button>
      <span
        id={tooltipId}
        role="tooltip"
        className={`pointer-events-none absolute bottom-[calc(100%+0.5rem)] left-1/2 z-30 w-max max-w-[min(80vw,15rem)] -translate-x-1/2 rounded-md bg-slate-900 px-3 py-2 text-center text-xs font-medium text-white shadow-lg transition-opacity ${
          hintOpen
            ? "visible opacity-100"
            : "invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
        }`}
      >
        फोन नंबर जोडलेला नाही
      </span>
    </span>
  );
}
