import { useState, useEffect, useRef } from "react";
import { Search, ArrowLeft, Send, Loader2, Image, X, Users, Mic, Music } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import type { ChatThread, Message } from "@/types";
import AudioRecorder from "@/components/AudioRecorder";
import AudioPlayer from "@/components/AudioPlayer";
import MusicCard from "@/components/MusicCard";

function isVoiceUrl(url: string): boolean {
  try {
    const name = (new URL(url, window.location.origin).pathname.split("/").pop() || "").toLowerCase();
    if (name.startsWith("voice-") || name.includes("/voice-")) return true;
    const ext = name.split(".").pop() || "";
    return ext === "webm" || ext === "ogg" || ext === "wav";
  } catch {
    return url.includes("voice-") || /\.(webm|ogg|wav)(\?|$)/i.test(url);
  }
}

function getAvatar(p: any) {
  return p?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.name || "user"}`;
}

function formatTime(dateStr?: string | null) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  return isToday
    ? d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

function threadName(t: ChatThread) {
  if (t.isGroup) return t.group?.name || "Группа";
  return t.user?.name || "Чат";
}

function threadAvatar(t: ChatThread) {
  if (t.isGroup) {
    return t.group?.coverUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${t.group?.name}`;
  }
  return getAvatar(t.user);
}

const MediaPreview = ({ url, type, name, onRemove }: { url: string; type: string; name?: string; onRemove: () => void }) => (
  <div className="relative inline-block">
    {type === "video" ? (
      <video src={url} className="h-24 w-24 rounded-lg object-cover" />
    ) : type === "audio" ? (
      <div className="flex h-24 w-56 items-center gap-2 rounded-lg bg-secondary px-3">
        <Music className="h-8 w-8 text-primary flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-foreground truncate">{name || "Аудио"}</p>
          <audio src={url} controls className="mt-1 w-full" style={{ height: 28 }} />
        </div>
      </div>
    ) : (
      <img src={url} alt="" className="h-24 w-24 rounded-lg object-cover" />
    )}
    <button onClick={onRemove} className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-white">
      <X className="h-3 w-3" />
    </button>
  </div>
);

const ChatView = ({ thread, onBack }: { thread: ChatThread; onBack: () => void }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<{ url: string; type: string; name?: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let interval: ReturnType<typeof setInterval> | null = null;

    const load = async (initial: boolean) => {
      try {
        const list = await api.threads.messages(thread.id);
        if (cancelled) return;
        setMessages((prev) => {
          const serverIds = new Set(list.map((m: any) => m.id));
          const optimistic = prev.filter((m: any) => !serverIds.has(m.id) && String(m.id).startsWith("tmp-"));
          const merged = [...list, ...optimistic];
          const lastPrev = prev[prev.length - 1]?.id;
          const lastNew = merged[merged.length - 1]?.id;
          if (prev.length === merged.length && lastPrev === lastNew) {
            return prev;
          }
          const grew = merged.length > prev.length;
          if (grew || initial) {
            setTimeout(() => {
              const el = bottomRef.current;
              if (el) {
                const container = el.parentElement;
                if (container) {
                  const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200;
                  if (nearBottom || initial) el.scrollIntoView({ behavior: initial ? "auto" : "smooth" });
                }
              }
            }, 50);
          }
          return merged;
        });
        if (user) api.threads.markRead(thread.id, user.id).catch(() => {});
      } catch (e) {
        if (initial) console.error(e);
      } finally {
        if (initial && !cancelled) setLoading(false);
      }
    };

    load(true);
    interval = setInterval(() => load(false), 2500);

    const onVisibility = () => {
      if (document.visibilityState === "visible") load(false);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [thread.id, user?.id]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaFile(file);
    const localUrl = URL.createObjectURL(file);
    const type = file.type.startsWith("video")
      ? "video"
      : file.type.startsWith("audio")
        ? "audio"
        : "image";
    setMediaPreview({ url: localUrl, type, name: file.name });
    e.target.value = "";
  };

  const sendMessage = async () => {
    if (!user) { alert("Вы не вошли в аккаунт"); return; }
    if (!newMsg.trim() && !mediaFile) return;
    if (sending) return;

    const text = newMsg.trim();
    const file = mediaFile;
    const localPreview = mediaPreview;
    const tmpId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    setSending(true);
    setNewMsg("");
    setMediaFile(null);
    setMediaPreview(null);

    setMessages((m) => [
      ...m,
      {
        id: tmpId,
        threadId: thread.id,
        sender: { id: user.id, name: (user as any).name, avatarUrl: (user as any).avatarUrl } as any,
        text,
        mediaUrl: localPreview?.url,
        mediaType: localPreview?.type,
        read: false,
        createdAt: new Date().toISOString(),
      } as any,
    ]);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

    try {
      let mediaUrl: string | undefined;
      let mediaType: string | undefined;
      if (file) {
        setUploading(true);
        try {
          const result = await api.upload(file);
          mediaUrl = result.url;
          mediaType = result.mediaType;
        } finally {
          setUploading(false);
        }
      }
      const msg = await api.threads.send(thread.id, {
        senderId: user.id,
        text,
        mediaUrl,
        mediaType,
      });
      setMessages((m) => m.map((x: any) => (x.id === tmpId ? msg : x)));
    } catch (e: any) {
      console.error("[send] failed:", e);
      setMessages((m) => m.filter((x: any) => x.id !== tmpId));
      if (text) setNewMsg(text);
      if (file) { setMediaFile(file); setMediaPreview(localPreview); }
      alert(`Ошибка отправки: ${e?.message || "проверьте подключение"}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg flex flex-col" style={{ height: "calc(100vh - 80px)" }}>
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="relative">
            <img src={threadAvatar(thread)} alt="" className="h-9 w-9 rounded-full bg-muted object-cover" />
            {thread.isGroup && (
              <div className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                <Users className="h-2.5 w-2.5 text-primary-foreground" />
              </div>
            )}
          </div>
          <div>
            <p className="font-display font-semibold text-sm text-foreground">{threadName(thread)}</p>
            <p className="text-xs text-muted-foreground">{thread.isGroup ? `${thread.group?.memberCount || ""} участников` : thread.user?.institution}</p>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-8">Нет сообщений. Начните общение!</p>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender?.id === user?.id;
            return (
              <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                {!isMe && (
                  <img src={getAvatar(msg.sender)} alt="" className="h-7 w-7 rounded-full bg-muted object-cover mr-2 mt-1 flex-shrink-0" />
                )}
                <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                  {!isMe && thread.isGroup && (
                    <span className="text-[10px] font-semibold text-primary ml-1">{msg.sender?.name}</span>
                  )}
                  <div className={`rounded-2xl px-3 py-2 ${isMe ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-card border border-border rounded-bl-sm"}`}>
                    {msg.mediaUrl && msg.mediaType === "audio" ? (
                      isVoiceUrl(msg.mediaUrl)
                        ? <AudioPlayer url={msg.mediaUrl} isMine={isMe} />
                        : <MusicCard url={msg.mediaUrl} isMine={isMe} />
                    ) : msg.mediaUrl && msg.mediaType === "video" ? (
                      <video src={msg.mediaUrl} controls className="max-w-full rounded-lg mb-1" style={{ maxHeight: 200 }} />
                    ) : msg.mediaUrl ? (
                      <img src={msg.mediaUrl} alt="" className="max-w-full rounded-lg mb-1 cursor-pointer" style={{ maxHeight: 200 }} onClick={() => window.open(msg.mediaUrl!, "_blank")} />
                    ) : null}
                    {msg.text && <p className="text-sm">{msg.text}</p>}
                    <p className={`text-[10px] mt-0.5 ${isMe ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                      {formatTime(msg.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border bg-card/95 backdrop-blur p-3">
        {mediaPreview && !recordingAudio && (
          <div className="mb-2 flex items-center gap-2">
            <MediaPreview url={mediaPreview.url} type={mediaPreview.type} name={mediaPreview.name} onRemove={() => { setMediaFile(null); setMediaPreview(null); }} />
          </div>
        )}
        {recordingAudio ? (
          <AudioRecorder
            sending={sending}
            onCancel={() => setRecordingAudio(false)}
            onSend={async (blob) => {
              if (!user || sending) return;
              setSending(true);
              setUploading(true);
              try {
                const ext = blob.type.includes("mp4") ? "m4a" : "webm";
                const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: blob.type });
                const result = await api.upload(file);
                const msg = await api.threads.send(thread.id, {
                  senderId: user.id,
                  text: "",
                  mediaUrl: result.url,
                  mediaType: "audio",
                });
                setMessages((m) => [...m, msg]);
                setRecordingAudio(false);
                setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
              } catch (e) { console.error(e); }
              finally { setSending(false); setUploading(false); }
            }}
          />
        ) : (
          <div className="flex gap-2 items-end">
            <button onClick={() => fileInputRef.current?.click()} className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0 pb-2.5" title="Фото или видео">
              <Image className="h-5 w-5" />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*,video/*,audio/*" className="hidden" onChange={handleFileSelect} />
            <textarea
              value={newMsg}
              onChange={(e) => setNewMsg(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder="Написать сообщение..."
              rows={1}
              className="flex-1 rounded-xl bg-secondary px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              style={{ maxHeight: 100, overflowY: "auto" }}
            />
            {newMsg.trim() || mediaFile ? (
              <button
                onClick={sendMessage}
                disabled={sending}
                className="rounded-xl bg-primary p-2.5 text-primary-foreground disabled:opacity-50 hover:opacity-90 transition-opacity flex-shrink-0"
                title="Отправить"
              >
                {sending || uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            ) : (
              <button
                onClick={() => setRecordingAudio(true)}
                className="rounded-xl bg-primary p-2.5 text-primary-foreground hover:opacity-90 transition-opacity flex-shrink-0"
                title="Голосовое сообщение"
              >
                <Mic className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const MessagesPage = () => {
  const { user } = useAuth();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedThread, setSelectedThread] = useState<ChatThread | null>(null);
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState<any[]>([]);
  const [searchingPeople, setSearchingPeople] = useState(false);

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setPeople([]);
      return;
    }
    let cancelled = false;
    setSearchingPeople(true);
    const t = setTimeout(async () => {
      try {
        const list = await api.profiles.list({ search: q });
        if (!cancelled) setPeople((list || []).filter((p: any) => p.id !== user?.id));
      } catch {
        if (!cancelled) setPeople([]);
      } finally {
        if (!cancelled) setSearchingPeople(false);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [search, user?.id]);

  const openWithUser = async (otherId: string) => {
    if (!user) return;
    try {
      const existing = threads.find((t: any) => !t.isGroup && t.user?.id === otherId);
      if (existing) {
        setSelectedThread(existing);
        return;
      }
      const created = await api.threads.create({ user1Id: user.id, user2Id: otherId });
      setThreads(prev => [created, ...prev]);
      setSelectedThread(created);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (!user) return;
    const loadAndOpenThread = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const openUserId = params.get("withUser");
        const openThreadId = params.get("threadId");

        const list = await api.threads.list(user.id);
        setThreads(list);

        if (openUserId) {
          let target = list.find((t: any) => !t.isGroup && t.user?.id === openUserId);
          if (!target) {
            target = await api.threads.create({ user1Id: user.id, user2Id: openUserId });
            setThreads(prev => [target!, ...prev]);
          }
          setSelectedThread(target || null);
          window.history.replaceState({}, "", window.location.pathname);
        } else if (openThreadId) {
          const target = list.find((t: any) => t.id === openThreadId);
          if (target) setSelectedThread(target);
          window.history.replaceState({}, "", window.location.pathname);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadAndOpenThread();
  }, [user?.id]);

  if (selectedThread) {
    return <ChatView thread={selectedThread} onBack={() => setSelectedThread(null)} />;
  }

  const filtered = threads.filter((t) =>
    threadName(t).toLowerCase().includes(search.toLowerCase())
  );

  const existingUserIds = new Set(threads.filter((t: any) => !t.isGroup && t.user?.id).map((t: any) => t.user.id));
  const peopleNotInChats = people.filter((p) => !existingUserIds.has(p.id));

  return (
    <div className="mx-auto max-w-lg">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
        <h1 className="font-display text-xl font-bold text-foreground mb-3">Сообщения</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск..." className="w-full rounded-lg bg-secondary py-2 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
      </header>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div>
          {filtered.length === 0 && peopleNotInChats.length === 0 && search.trim().length < 2 && (
            <div className="text-center py-16 px-4">
              <p className="text-muted-foreground text-sm">
                {threads.length === 0 ? "Нет чатов. Вступите в группу, чтобы общаться с её участниками!" : "Чаты не найдены"}
              </p>
            </div>
          )}
          {filtered.length === 0 && peopleNotInChats.length === 0 && search.trim().length >= 2 && !searchingPeople && (
            <div className="text-center py-16 px-4">
              <p className="text-muted-foreground text-sm">Никого не найдено</p>
            </div>
          )}

          {filtered.length > 0 && (
            <div className="divide-y divide-border">
              {filtered.map((thread) => (
                <button key={thread.id} onClick={() => setSelectedThread(thread)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-secondary/50 transition-colors">
                  <div className="relative flex-shrink-0">
                    <img src={threadAvatar(thread)} alt="" className="h-12 w-12 rounded-full bg-muted object-cover" />
                    {thread.isGroup && (
                      <div className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                        <Users className="h-3 w-3 text-primary-foreground" />
                      </div>
                    )}
                    {thread.unread > 0 && (
                      <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
                        {thread.unread}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-semibold text-sm text-foreground truncate">{threadName(thread)}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">{formatTime(thread.lastMessageTime)}</span>
                    </div>
                    <p className={`text-xs truncate mt-0.5 ${thread.unread > 0 ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                      {thread.lastMessage || "Нет сообщений"}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {peopleNotInChats.length > 0 && (
            <div>
              <p className="px-4 pt-4 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Люди</p>
              <div className="divide-y divide-border">
                {peopleNotInChats.map((p) => (
                  <button key={p.id} onClick={() => openWithUser(p.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-secondary/50 transition-colors">
                    <img src={p.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.name || "user"}`} alt="" className="h-12 w-12 rounded-full bg-muted object-cover flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-semibold text-sm text-foreground truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{p.institution || p.role || "Написать сообщение"}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {searchingPeople && search.trim().length >= 2 && peopleNotInChats.length === 0 && (
            <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          )}
        </div>
      )}
    </div>
  );
};

export default MessagesPage;
