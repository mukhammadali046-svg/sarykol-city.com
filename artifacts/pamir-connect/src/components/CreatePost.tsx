import { useState, useRef } from "react";
import { ImagePlus, Send, X, Loader2, Video } from "lucide-react";
import { api } from "@/lib/api";

interface CreatePostProps {
  avatar: string;
  onPost: (content: string, mediaUrl?: string, mediaType?: string) => void;
  placeholder?: string;
}

const CreatePost = ({ avatar, onPost, placeholder = "Что нового?" }: CreatePostProps) => {
  const [text, setText] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video" | "">("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url, mediaType: mt } = await api.upload(file);
      setMediaUrl(url);
      setMediaType(mt.startsWith("video") ? "video" : "image");
    } catch {
      console.error("Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if ((!text.trim() && !mediaUrl) || submitting) return;
    setSubmitting(true);
    try {
      await onPost(text.trim(), mediaUrl || undefined, mediaType || undefined);
      setText("");
      setMediaUrl("");
      setMediaType("");
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = (text.trim().length > 0 || mediaUrl) && !uploading && !submitting;

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <img src={avatar} alt="" className="h-9 w-9 rounded-full bg-muted object-cover flex-shrink-0" />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && e.ctrlKey) handleSubmit(); }}
          placeholder={placeholder}
          rows={mediaUrl ? 2 : 3}
          className="flex-1 resize-none bg-transparent text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none leading-relaxed"
        />
      </div>

      {mediaUrl && (
        <div className="relative mt-3 rounded-xl overflow-hidden border border-border">
          {mediaType === "video" ? (
            <video src={mediaUrl} className="w-full max-h-52 object-cover bg-muted" controls />
          ) : (
            <img src={mediaUrl} alt="preview" className="w-full max-h-52 object-cover bg-muted" />
          )}
          <button
            onClick={() => { setMediaUrl(""); setMediaType(""); }}
            className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">{uploading ? "Загрузка..." : "Фото/Видео"}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50 hover:opacity-90 transition-opacity"
        >
          {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          Опубликовать
        </button>
      </div>
    </div>
  );
};

export default CreatePost;
