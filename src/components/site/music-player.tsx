"use client";

import { useEffect, useRef } from "react";

const AUDIO_SRC = "/audio/imi-theme.mp3?v=2";
const DEFAULT_VOL = 0.45;

// Dieksekusi langsung saat HTML diparse (sebelum hidrasi React) tanpa mengubah atribut DOM
// agar tidak memicu hydration mismatch pada React.
const BOOT_SCRIPT = `(function(){
  if(window.__imiBgmBooted)return;
  var a=document.getElementById('imi-bgm');
  if(!a)return;
  window.__imiBgmBooted=true;
  a.volume=${DEFAULT_VOL};
  var evs=['pointerdown','pointerup','mousedown','touchstart','touchend','click','keydown'];
  function detach(){
    for(var i=0;i<evs.length;i++)window.removeEventListener(evs[i],unlock,true);
  }
  function attach(){
    for(var i=0;i<evs.length;i++)window.addEventListener(evs[i],unlock,{capture:true,passive:true});
  }
  function playAudible(){
    a.muted=false;
    a.volume=${DEFAULT_VOL};
    var p=a.play();
    if(p&&p.then){
      p.then(function(){
        if(!a.muted&&!a.paused)detach();
      }).catch(function(){
        a.muted=true;
        var m=a.play();
        if(m&&m.catch)m.catch(function(){});
        attach();
      });
    }
  }
  function unlock(){playAudible();}
  window.__imiBgmUnlock=unlock;
  a.addEventListener('canplay',function(){if(a.paused||a.muted)playAudible();});
  playAudible();
})();`;

export function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = DEFAULT_VOL;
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
        audio.volume = DEFAULT_VOL;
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

    if (audio.paused || audio.muted) {
      void startAudible().then((ok) => {
        if (!ok && !disposed) {
          for (const ev of events) {
            window.addEventListener(ev, unlock, { capture: true, passive: true });
          }
        }
      });
    }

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
    <>
      <audio
        id="imi-bgm"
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
      <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
    </>
  );
}
