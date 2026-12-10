"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Volume2 } from "lucide-react";

const AUDIO_SRC = "/audio/imi-theme.mp3?v=2";
const DEFAULT_VOL = 0.45;
const SESSION_KEY = "imi_bgm_entered";

export function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [entered, setEntered] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const playAudio = async (resetToStart = false) => {
    const audio = audioRef.current;
    if (!audio) return false;
    try {
      audio.muted = false;
      audio.volume = DEFAULT_VOL;
      if (resetToStart && audio.readyState >= 1 && audio.currentTime > 0.1) {
        try {
          audio.currentTime = 0;
        } catch {
          // Abaikan jika browser belum siap seek
        }
      }
      if (audio.paused) {
        await audio.play();
      }
      return !audio.paused && !audio.muted;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = DEFAULT_VOL;
    let disposed = false;

    const tryAutoEnter = async () => {
      const ok = await playAudio(false);
      if (ok && !disposed) {
        try {
          sessionStorage.setItem(SESSION_KEY, "1");
        } catch {
          // Abaikan jika sessionStorage dibatasi
        }
        setEntered(true);
      }
    };

    void tryAutoEnter();

    const onPause = () => {
      if (!disposed && entered) {
        void playAudio(false);
      }
    };

    const onVisibility = () => {
      if (!disposed && entered && document.visibilityState === "visible" && (audio.paused || audio.muted)) {
        void playAudio(false);
      }
    };

    audio.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      audio.removeEventListener("pause", onPause);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [entered]);

  useEffect(() => {
    if (entered) {
      document.body.style.overflow = "";
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [entered]);

  const handleEnter = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.muted = false;
      audio.volume = DEFAULT_VOL;
      if (audio.readyState >= 1 && audio.currentTime > 0.1) {
        try {
          audio.currentTime = 0;
        } catch {
          // Abaikan jika browser belum siap seek
        }
      }
      void audio.play().catch(() => {});
    }
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Abaikan jika sessionStorage dibatasi
    }
    setLeaving(true);
    window.setTimeout(() => {
      setEntered(true);
    }, 260);
  };

  return (
    <>
      <audio
        id="imi-bgm"
        ref={audioRef}
        src={AUDIO_SRC}
        loop
        preload="auto"
        playsInline
        className="hidden"
        aria-hidden="true"
        suppressHydrationWarning
      />

      {!entered && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="imi-splash-title"
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#08090a] px-6 text-center transition-opacity duration-300 ${
            leaving ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          {/* Latar aksen merah balap */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(225,6,0,0.22),transparent_62%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#e10600] to-transparent"
          />

          <div className="relative z-10 flex max-w-lg flex-col items-center">
            <img
              src="/brand/imi-banten.png"
              alt="Logo IMI Provinsi Banten"
              className="h-24 w-auto object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.65)] sm:h-28"
            />

            <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.26em] text-red">
              Portal Resmi · Provinsi Banten
            </p>

            <h1
              id="imi-splash-title"
              className="display mt-2 text-[34px] leading-[1.02] tracking-tight text-white sm:text-[48px]"
            >
              IKATAN MOTOR INDONESIA
              <span className="mt-1 block text-[#e10600]">PROVINSI BANTEN</span>
            </h1>

            <p className="mt-4 max-w-md text-[13px] leading-relaxed text-white/60 sm:text-[14px]">
              Informasi kejuaraan daerah, pendaftaran event balap, pembuatan &amp; cetak KIS, serta kolaborasi sponsor &amp; UMKM.
            </p>

            <button
              type="button"
              onClick={handleEnter}
              autoFocus
              className="btn btn-lg mt-8 touch-manipulation cursor-pointer px-8 py-4 text-[13px] font-extrabold uppercase tracking-[0.16em] shadow-[0_0_32px_rgba(225,6,0,0.45)] transition hover:scale-[1.02]"
            >
              Masuk ke Portal <ArrowRight className="h-4 w-4" />
            </button>

            <p className="mt-5 inline-flex items-center gap-2 text-[11px] text-white/40">
              <Volume2 className="h-3.5 w-3.5 text-red" />
              Musik tema IMI Banten otomatis diputar saat masuk
            </p>
          </div>
        </div>
      )}
    </>
  );
}
