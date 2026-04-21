import { useEffect, useRef, useState } from "react";
import { Play, Pause, Music, Download } from "lucide-react";
// @ts-ignore - jsmediatags has no types
import jsmediatags from "jsmediatags/dist/jsmediatags.min.js";

function fmt(s: number) {
  if (!isFinite(s) || s < 0) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function filenameFromUrl(url: string): string {
  try {
    const path = new URL(url, window.location.origin).pathname;
    const name = decodeURIComponent(path.split("/").pop() || "");
    return name.replace(/\.[^.]+$/, "");
  } catch {
    return "Аудиофайл";
  }
}

type Tags = {
  title?: string;
  artist?: string;
  album?: string;
  cover?: string;
};

export default function MusicCard({ url, isMine }: { url: string; isMine: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [tags, setTags] = useState<Tags>({});
  const fallbackName = filenameFromUrl(url);

  useEffect(() => {
    let cancelled = false;
    const ext = (url.split(".").pop() || "").toLowerCase().split("?")[0];
    const taggable = ["mp3", "m4a", "mp4", "flac", "aac"];
    if (!taggable.includes(ext)) return;
    try {
      jsmediatags.read(url, {
        onSuccess: (result: any) => {
          if (cancelled) return;
          const t = result.tags || {};
          let cover: string | undefined;
          try {
            if (t.picture) {
              const { data, format } = t.picture;
              let b64 = "";
              for (let i = 0; i < data.length; i++) b64 += String.fromCharCode(data[i]);
              cover = `data:${format};base64,${btoa(b64)}`;
            }
          } catch {}
          setTags({
            title: t.title || undefined,
            artist: t.artist || undefined,
            album: t.album || undefined,
            cover,
          });
        },
        onError: () => {},
      });
    } catch {}
    return () => { cancelled = true; };
  }, [url]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setCurrent(a.currentTime);
    const onLoaded = () => { if (isFinite(a.duration)) setDuration(a.duration); };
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
  const title = tags.title || fallbackName;
  const artist = tags.artist || (tags.album ? tags.album : "MP3 файл");

  const cardBg = isMine ? "bg-white/10 border-white/20" : "bg-secondary border-border";
  const trackBg = isMine ? "bg-white/25" : "bg-foreground/10";
  const fillBg = isMine ? "bg-white" : "bg-primary";
  const subText = isMine ? "text-white/80" : "text-muted-foreground";
  const titleText = isMine ? "text-white" : "text-foreground";
  const btnBg = isMine ? "bg-white text-primary" : "bg-primary text-primary-foreground";

  return (
    <div className={`flex flex-col gap-2 rounded-xl border p-2.5 mb-1 ${cardBg}`} style={{ minWidth: 240, maxWidth: 280 }}>
      <div className="flex items-center gap-2.5">
        <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg">
          {tags.cover ? (
            <img src={tags.cover} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className={`flex h-full w-full items-center justify-center ${isMine ? "bg-white/20" : "bg-primary/15"}`}>
              <Music className={`h-6 w-6 ${isMine ? "text-white" : "text-primary"}`} />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold truncate ${titleText}`}>{title}</p>
          <p className={`text-xs truncate ${subText}`}>{artist}</p>
        </div>
        <a
          href={url}
          download
          onClick={(e) => e.stopPropagation()}
          className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${isMine ? "text-white/70 hover:text-white" : "text-muted-foreground hover:text-foreground"} transition-colors`}
          title="Скачать"
        >
          <Download className="h-3.5 w-3.5" />
        </a>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={toggle} className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${btnBg} hover:opacity-90 transition-opacity`}>
          {playing ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current ml-0.5" />}
        </button>
        <div className="flex-1 flex flex-col gap-0.5">
          <div onClick={onSeek} className={`h-1 w-full rounded-full ${trackBg} cursor-pointer`}>
            <div className={`h-full rounded-full ${fillBg} transition-all`} style={{ width: `${progress}%` }} />
          </div>
          <div className={`flex justify-between text-[10px] tabular-nums ${subText}`}>
            <span>{fmt(current)}</span>
            <span>{fmt(duration)}</span>
          </div>
        </div>
      </div>
      <audio ref={audioRef} src={url} preload="metadata" crossOrigin="anonymous" />
    </div>
  );
}
