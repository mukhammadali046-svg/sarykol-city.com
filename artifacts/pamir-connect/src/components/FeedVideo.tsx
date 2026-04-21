import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Play } from "lucide-react";

let currentlyPlaying: HTMLVideoElement | null = null;

interface Props {
  src: string;
  poster?: string;
}

const FeedVideo = ({ src, poster }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    const el = containerRef.current;
    if (!v || !el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
          if (currentlyPlaying && currentlyPlaying !== v) {
            try { currentlyPlaying.pause(); } catch {}
          }
          currentlyPlaying = v;
          v.play().catch(() => {});
        } else {
          if (!v.paused) v.pause();
          if (currentlyPlaying === v) currentlyPlaying = null;
        }
      },
      { threshold: [0, 0.6, 1] }
    );
    observer.observe(el);

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onLoadedData = () => setLoaded(true);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("loadeddata", onLoadedData);

    return () => {
      observer.disconnect();
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("loadeddata", onLoadedData);
      if (currentlyPlaying === v) currentlyPlaying = null;
    };
  }, [src]);

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    setMuted(m => !m);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      if (currentlyPlaying && currentlyPlaying !== v) {
        try { currentlyPlaying.pause(); } catch {}
      }
      currentlyPlaying = v;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full bg-black" onClick={togglePlay}>
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        className="w-full max-h-[480px] object-contain bg-black"
        muted={muted}
        playsInline
        loop
        preload="metadata"
        controls={false}
      />
      {!playing && loaded && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-full bg-black/50 p-4">
            <Play className="h-8 w-8 text-white" fill="white" />
          </div>
        </div>
      )}
      {!loaded && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        </div>
      )}
      <button
        onClick={toggleMute}
        className="absolute bottom-2 right-2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 transition-colors"
        aria-label={muted ? "Включить звук" : "Выключить звук"}
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
    </div>
  );
};

export default FeedVideo;
