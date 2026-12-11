"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";

const AUDIO_SRC = "/audio/imi-theme.mp3?v=2";
const DEFAULT_VIDEO_SRC = "/video/imi-intro.mp4";
const DEFAULT_VOL = 0.45;
const DEFAULT_SKIP_SEC = 10;

export type IntroAdConfig = {
  enabled: boolean;
  title: string;
  videoUrl: string;
  skipSeconds: number;
};

export function MusicPlayer({ ad }: { ad?: IntroAdConfig }) {
  const adEnabled = ad?.enabled ?? true;
  const adTitle = ad?.title || "IMI Provinsi Banten";
  const adVideoUrl = ad?.videoUrl || DEFAULT_VIDEO_SRC;
  const skipDelay = Math.max(0, ad?.skipSeconds ?? DEFAULT_SKIP_SEC);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stage, setStage] = useState<"splash" | "ad" | "done">("splash");
  const [leavingSplash, setLeavingSplash] = useState(false);
  const [skipLeft, setSkipLeft] = useState(skipDelay);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = DEFAULT_VOL;
    let disposed = false;

    const resumeAudio = async () => {
      if (disposed || stage !== "done") return;
      try {
        audio.muted = false;
        audio.volume = DEFAULT_VOL;
        if (audio.paused) {
          await audio.play();
        }
      } catch {
        // Abaikan jika browser menahan di background
      }
    };

    const onPause = () => {
      if (!disposed && stage === "done") {
        void resumeAudio();
      }
    };

    const onVisibility = () => {
      if (!disposed && stage === "done" && document.visibilityState === "visible" && (audio.paused || audio.muted)) {
        void resumeAudio();
      }
    };

    audio.addEventListener("pause", onPause);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      audio.removeEventListener("pause", onPause);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [stage]);

  useEffect(() => {
    if (stage === "done") {
      document.body.style.overflow = "";
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [stage]);

  useEffect(() => {
    if (stage !== "ad") return;
    setSkipLeft(skipDelay);
    if (skipDelay <= 0) return;
    const timer = window.setInterval(() => {
      setSkipLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, skipDelay]);

  const handleEnter = () => {
    const audio = audioRef.current;
    const shouldPlayAd = adEnabled && Boolean(adVideoUrl);

    if (!shouldPlayAd) {
      if (audio) {
        audio.muted = false;
        audio.volume = DEFAULT_VOL;
        void audio.play().catch(() => {});
      }
      setLeavingSplash(true);
      window.setTimeout(() => {
        setStage("done");
      }, 220);
      return;
    }

    // Unlock elemen audio selama gesture klik agar nanti bisa langsung play otomatis saat video selesai (iOS/Android)
    if (audio) {
      audio.muted = false;
      audio.volume = DEFAULT_VOL;
      void audio
        .play()
        .then(() => {
          audio.pause();
          if (audio.readyState >= 1 && audio.currentTime > 0) {
            try {
              audio.currentTime = 0;
            } catch {
              // Abaikan jika browser belum siap seek
            }
          }
        })
        .catch(() => {});
    }

    const video = videoRef.current;
    if (video) {
      video.muted = false;
      if (video.readyState >= 1 && video.currentTime > 0.1) {
        try {
          video.currentTime = 0;
        } catch {
          // Abaikan jika browser belum siap seek
        }
      }
      void video.play().catch(() => {
        video.muted = true;
        void video.play().catch(() => {});
      });
    }

    setLeavingSplash(true);
    window.setTimeout(() => {
      setStage("ad");
    }, 220);
  };

  const closeAd = () => {
    const video = videoRef.current;
    if (video) {
      video.pause();
    }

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

    setStage("done");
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

      {/* Video Iklan saat masuk portal (dimuat di DOM agar langsung play sinkron dalam klik) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Video Iklan IMI Banten"
        className={`fixed inset-0 z-[105] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md transition-opacity duration-300 ${
          stage === "ad" ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="relative w-full max-w-3xl overflow-hidden border border-white/15 bg-[#0a0c0e] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#0d1014] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-red pulse-dot" />
              <span className="font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.2em] text-white/80">
                {adTitle}
              </span>
            </div>
            <button
              type="button"
              disabled={skipLeft > 0}
              onClick={closeAd}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3 py-1.5 font-[family-name:var(--font-cond)] text-[10.5px] font-700 uppercase tracking-[0.14em] transition ${
                skipLeft > 0
                  ? "cursor-not-allowed border-white/10 bg-white/5 text-white/50"
                  : "touch-manipulation cursor-pointer border-white/25 bg-white/10 text-white hover:border-red hover:bg-red"
              }`}
            >
              {skipLeft > 0 ? (
                <>Lewati dalam {skipLeft} detik</>
              ) : (
                <>
                  Lewati Iklan <X className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>

          <div className="relative bg-black" onContextMenu={(e) => e.preventDefault()}>
            <video
              ref={videoRef}
              src={adVideoUrl}
              playsInline
              preload="auto"
              disablePictureInPicture
              controlsList="nodownload noplaybackrate noremoteplayback"
              onPause={() => {
                if (stage === "ad" && videoRef.current && !videoRef.current.ended) {
                  void videoRef.current.play().catch(() => {});
                }
              }}
              onEnded={closeAd}
              className="pointer-events-none max-h-[75vh] w-full select-none object-contain"
            />
          </div>
        </div>
      </div>

      {stage === "splash" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="imi-splash-title"
          className={`fixed inset-0 z-[110] flex flex-col items-center justify-center bg-[#08090a] px-6 text-center transition-opacity duration-300 ${
            leavingSplash ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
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
              className="mt-7 inline-flex touch-manipulation cursor-pointer items-center justify-center gap-2.5 rounded-sm bg-[#e10600] px-7 py-3.5 font-sans text-[12.5px] font-bold uppercase tracking-[0.16em] text-white shadow-[0_10px_28px_rgba(225,6,0,0.35)] transition hover:bg-[#ff1e17] active:translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Masuk ke Portal <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
