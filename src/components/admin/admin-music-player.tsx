"use client";

import { useEffect, useRef } from "react";

const AUDIO_SRC = "/audio/imi-theme.mp3?v=2";
const ADMIN_VOL = 0.35;

export function AdminMusicPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = ADMIN_VOL;
    let disposed = false;

    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "pointerup",
      "mousedown",
      "touchstart",
      "touchend",
      "click",
      "keydown",
    ];

    const startAudible = async () => {
      if (disposed) return false;
      try {
        audio.muted = false;
        audio.volume = ADMIN_VOL;
        if (audio.paused) {
          await audio.play();
        }
        return !audio.paused && !audio.muted;
      } catch {
        return false;
      }
    };

    const detach = () => {
      for (const ev of events) {
        window.removeEventListener(ev, unlock, true);
      }
    };

    const unlock = () => {
      if (disposed) return;
      void startAudible().then((ok) => {
        if (ok) detach();
      });
    };

    void startAudible().then((ok) => {
      if (!ok && !disposed) {
        for (const ev of events) {
          window.addEventListener(ev, unlock, { capture: true, passive: true });
        }
      }
    });

    const onPause = () => {
      if (!disposed) void startAudible();
    };

    const onVisibility = () => {
      if (!disposed && document.visibilityState === "visible" && (audio.paused || audio.muted)) {
        void startAudible();
      }
    };

    audio.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      detach();
      audio.removeEventListener("pause", onPause);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <audio
      id="imi-admin-bgm"
      ref={audioRef}
      src={AUDIO_SRC}
      autoPlay
      loop
      preload="auto"
      playsInline
      className="hidden"
      aria-hidden="true"
      suppressHydrationWarning
    />
  );
}
