"use client";

import { useEffect, useState } from "react";
import { Type } from "lucide-react";

export function SeniorModeToggle() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("as_senior_mode") === "1";
      setEnabled(saved);
      document.documentElement.classList.toggle("senior-mode", saved);
    } catch {
      // Ignore
    }
  }, []);

  const toggle = () => {
    const next = !enabled;
    setEnabled(next);
    document.documentElement.classList.toggle("senior-mode", next);
    try {
      localStorage.setItem("as_senior_mode", next ? "1" : "0");
    } catch {
      // Ignore
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title="Aumentar tamanho das letras e botões (Modo Fácil)"
      aria-pressed={enabled}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${
        enabled
          ? "border-festive-green bg-festive-green text-white"
          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
      }`}
    >
      <Type className="h-4 w-4" />
      <span className="hidden sm:inline">{enabled ? "Letra Grande: ON" : "Letra Grande"}</span>
      <span className="sm:hidden">A+</span>
    </button>
  );
}
