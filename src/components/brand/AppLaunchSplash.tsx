"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const PWA_RESUME_MIN_HIDDEN_MS = 120_000;
const WEB_HOLD_MS = 860;
const PWA_HOLD_MS = 1040;
const EXIT_DURATION_MS = 340;

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return Boolean(
    window.matchMedia?.("(display-mode: standalone)").matches ||
      window.matchMedia?.("(display-mode: fullscreen)").matches ||
      nav.standalone
  );
}

export function AppLaunchSplash() {
  const pathname = usePathname();
  const [cycle, setCycle] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const cleanupTimerRef = useRef<number | null>(null);
  const hiddenAtRef = useRef<number | null>(null);

  const isStoreRoute = pathname.startsWith("/tienda");

  const clearTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = null;
    }
  }, []);

  const dismissNow = useCallback(() => {
    clearTimers();
    const root = document.documentElement;
    if (!root.dataset.launchSplash) return;
    root.dataset.launchSplash = "leaving";
    cleanupTimerRef.current = window.setTimeout(() => {
      delete root.dataset.launchSplash;
    }, EXIT_DURATION_MS);
  }, [clearTimers]);

  const scheduleDismiss = useCallback(
    (mode: "web" | "pwa") => {
      clearTimers();
      const holdMs = mode === "pwa" ? PWA_HOLD_MS : WEB_HOLD_MS;
      holdTimerRef.current = window.setTimeout(() => {
        dismissNow();
      }, holdMs);
    },
    [clearTimers, dismissNow]
  );

  useEffect(() => {
    const initial = document.documentElement.dataset.launchSplash;
    if (initial === "web" || initial === "pwa") {
      scheduleDismiss(initial);
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }

      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (!hiddenAt || !isStandaloneMode()) return;
      if (
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      if (Date.now() - hiddenAt < PWA_RESUME_MIN_HIDDEN_MS) return;

      document.documentElement.dataset.launchSplash = "pwa";
      setCycle((c) => c + 1);
      scheduleDismiss("pwa");
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearTimers();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [clearTimers, scheduleDismiss]);

  return (
    <div
      data-launch-splash-overlay=""
      role="presentation"
      onClick={dismissNow}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-white bg-grid-light px-6 select-none transition-all duration-300 ease-out"
    >
      {/* Halo violeta suave (coincide con la identidad de Deve) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 radial-glow-light"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-[#6018F8]/14 blur-3xl"
      />

      <div
        key={cycle}
        className="relative flex flex-col items-center text-center"
      >
        {/* Emblema animado con anillo expansivo */}
        <div className="relative flex h-24 w-24 items-center justify-center">
          <span
            aria-hidden="true"
            className="animate-splash-ring absolute inset-0 rounded-[1.85rem] border-2 border-[#6018F8]/45"
          />
          <span
            aria-hidden="true"
            className="animate-splash-ring absolute inset-0 rounded-[1.85rem] border border-violet-400/35"
            style={{ animationDelay: "0.22s" }}
          />
          <div className="animate-splash-mark relative flex h-22 w-22 items-center justify-center rounded-[1.65rem] border border-violet-200/80 bg-white/95 p-3.5 shadow-xl shadow-violet-600/15 backdrop-blur-md">
            <Image
              src="/brand/icon-192.png"
              alt="Deve"
              width={64}
              height={64}
              priority
              className="h-14 w-14 object-contain"
            />
          </div>
        </div>

        {/* Marca + subtítulo contextual */}
        <div className="animate-splash-text mt-5 flex flex-col items-center">
          <span className="font-display text-2xl font-bold tracking-tight text-zinc-950">
            <span className="text-[#6018F8]">D</span>eve
            {isStoreRoute && (
              <span className="ml-1.5 font-semibold text-zinc-500">Tienda</span>
            )}
          </span>
          <span className="mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-violet-700/85">
            {isStoreRoute
              ? "Tecnología · Pedidos WhatsApp"
              : "Desarrollo & Tecnología"}
          </span>
        </div>

        {/* Barra de entrada sutil */}
        <div
          aria-hidden="true"
          className="mt-6 h-[3px] w-28 overflow-hidden rounded-full bg-violet-100"
        >
          <div className="animate-splash-bar h-full w-full origin-left rounded-full bg-gradient-to-r from-[#6018F8] via-violet-500 to-indigo-400" />
        </div>
      </div>
    </div>
  );
}
