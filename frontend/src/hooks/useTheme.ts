import { useEffect, useState } from "react";

type ResolvedTheme = "light" | "dark";

function resolveTheme(stored: string | null): ResolvedTheme {
  if (stored === "light" || stored === "dark") return stored;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return "light";
}

export function useTheme() {
  const [stored, setStored] = useState<string | null>(() =>
    localStorage.getItem("theme"),
  );
  const [resolved, setResolved] = useState<ResolvedTheme>(() =>
    resolveTheme(localStorage.getItem("theme")),
  );

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    function apply() {
      const next = resolveTheme(stored);
      document.documentElement.dataset.theme = next;
      setResolved(next);
    }
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [stored]);

  const toggle = () => {
    const next: ResolvedTheme = resolved === "dark" ? "light" : "dark";
    localStorage.setItem("theme", next);
    setStored(next);
  };

  return { theme: resolved, toggle };
}
