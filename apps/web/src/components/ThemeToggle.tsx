"use client";

import { useEffect, useSyncExternalStore } from "react";

type ThemePreference = "system" | "light" | "dark";

const STORAGE_KEY = "heart-risk-theme";
const THEME_ORDER: readonly ThemePreference[] = ["system", "light", "dark"];
const listeners = new Set<() => void>();

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") {
    return "system";
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return "system";
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function nextPreference(current: ThemePreference): ThemePreference {
  const index = THEME_ORDER.indexOf(current);
  return THEME_ORDER[(index + 1) % THEME_ORDER.length] ?? "system";
}

function labelFor(pref: ThemePreference): string {
  switch (pref) {
    case "light":
      return "Theme: Light";
    case "dark":
      return "Theme: Dark";
    case "system":
      return "Theme: Auto";
  }
}

export function ThemeToggle() {
  const preference = useSyncExternalStore<ThemePreference>(
    subscribe,
    readStoredPreference,
    () => "system",
  );

  useEffect(() => {
    if (preference === "system") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", preference);
    }
  }, [preference]);

  function handleCycle() {
    const next = nextPreference(preference);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access restrictions
    }
    notify();
  }

  return (
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={handleCycle}
      aria-label={`Switch colour theme (currently ${preference})`}
    >
      {labelFor(preference)}
    </button>
  );
}
