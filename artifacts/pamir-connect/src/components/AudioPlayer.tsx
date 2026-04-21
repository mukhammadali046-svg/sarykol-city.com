import { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";

function fmt(s: number) {
  if (!isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function AudioPlayer({ url, isMine }: { url: string; isMine: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setCurrent(a.currentTime);
    const onLoaded = () => {
      if (isFinite(a.duration)) setDuration(a.duration);
    };
    const onEnd = () => { setPlaying(false); setCurrent(0); };
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onLoaded);
    a.addEventListener("durationchange", onLoaded);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onLoaded);
      a.removeEventListener("durationchange", onLoaded);
      a.removeEventListener("ended", onEnd);
    };
  }, []);

  const toggle = () => {
    const a = audioRef.current; if (!a) return;
    if (playing) { a.pause(); setPlaying(false); }
    else { a.play().then(() => setPlaying(true)).catch(() => {}); }
  };

  const onSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = audioRef.current; if (!a || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    a.currentTime = ratio * duration;
    setCurrent(a.currentTime);
  };

  const progress = duration > 0 ? (current / duration) * 100 : 0;
  const btnBg = isMine ? "bg-white/25 hover:bg-white/35" : "bg-primary/15 hover:bg-primary/25";
  const trackBg = isMine ? "bg-white/25" : "bg-foreground/10";
  const fillBg = isMine ? "bg-white" : "bg-primary";
  const textColor = isMine ? "text-white/80" : "text-muted-foreground";
  const iconColor = isMine ? "text-white" : "text-primary";

  return (
    <div className="flex items-center gap-2.5 min-w-[180px] py-1">
      <button onClick={toggle} className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${btnBg} ${iconColor} transition-colors`}>
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
      </button>
      <div className="flex-1 flex flex-col gap-0.5">
        <div onClick={onSeek} className={`h-1 w-full rounded-full ${trackBg} cursor-pointer`}>
          <div className={`h-full rounded-full ${fillBg} transition-all`} style={{ width: `${progress}%` }} />
        </div>
        <span className={`text-[10px] tabular-nums ${textColor}`}>
          {playing || current > 0 ? fmt(current) : fmt(duration)}
        </span>
      </div>
      <audio ref={audioRef} src={url} preload="metadata" />
    </div>
  );
}
