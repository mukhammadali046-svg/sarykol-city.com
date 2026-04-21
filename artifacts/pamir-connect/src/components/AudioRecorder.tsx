import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2, Send, Loader2 } from "lucide-react";

type Props = {
  onSend: (blob: Blob, durationSec: number) => Promise<void> | void;
  onCancel: () => void;
  sending?: boolean;
};

function fmt(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export default function AudioRecorder({ onSend, onCancel, sending }: Props) {
  const [recording, setRecording] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;

        const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : "";

        const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        recorderRef.current = rec;
        chunksRef.current = [];

        rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        rec.onstop = () => {
          const b = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
          setBlob(b);
          stream.getTracks().forEach(t => t.stop());
        };

        startedAtRef.current = Date.now();
        rec.start(250);
        timerRef.current = setInterval(() => {
          setSeconds((Date.now() - startedAtRef.current) / 1000);
        }, 200);
      } catch (e: any) {
        setError("Нет доступа к микрофону. Разрешите его в настройках браузера.");
      }
    })();

    return () => {
      cancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
      try { recorderRef.current?.stop(); } catch {}
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  const stop = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setRecording(false);
    try { recorderRef.current?.stop(); } catch {}
  };

  const handleSend = async () => {
    if (!blob) return;
    await onSend(blob, Math.max(1, Math.round(seconds)));
  };

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
        <span className="flex-1">{error}</span>
        <button onClick={onCancel} className="font-semibold">Закрыть</button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-2xl bg-secondary px-3 py-2">
      <button onClick={onCancel} disabled={sending} className="flex h-9 w-9 items-center justify-center rounded-full text-destructive hover:bg-destructive/10" title="Отменить">
        <Trash2 className="h-4 w-4" />
      </button>

      {recording ? (
        <>
          <div className="flex items-center gap-2 flex-1">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-75"></span>
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500"></span>
            </span>
            <span className="text-sm font-medium text-foreground tabular-nums">{fmt(seconds)}</span>
            <span className="text-xs text-muted-foreground">Запись...</span>
          </div>
          <button onClick={stop} className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground hover:opacity-90" title="Остановить">
            <Square className="h-4 w-4 fill-current" />
          </button>
        </>
      ) : (
        <>
          <div className="flex flex-1 items-center gap-2">
            <Mic className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-foreground tabular-nums">{fmt(seconds)}</span>
            <span className="text-xs text-muted-foreground">Готово к отправке</span>
          </div>
          <button onClick={handleSend} disabled={sending || !blob} className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50" title="Отправить">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </>
      )}
    </div>
  );
}
