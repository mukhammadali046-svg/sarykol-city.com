import { useState, useEffect, useRef, useCallback } from "react";
import {
  Settings, Loader2, LogOut, Camera, X, Check,
  FileText, CalendarDays, Users, Car, Phone, Mail, MapPin, Building,
  UserPlus, UserCheck, UserMinus, Search, Link, Share2, UserX, Bell,
  ChevronRight, Copy, MessageCircle, Mountain,
} from "lucide-react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import CreatePost from "@/components/CreatePost";
import PostCard from "@/components/PostCard";

function getAvatar(p: any) {
  return p?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.name || "user"}`;
}

const EditProfileModal = ({ onClose }: { onClose: () => void }) => {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: user?.name || "",
    institution: (user as any)?.institution || "",
    city: (user as any)?.city || "",
    bio: (user as any)?.bio || "",
    avatarUrl: user?.avatarUrl || "",
  });
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleAvatarUpload = async (file: File) => {
    setUploading(true);
    try { const { url } = await api.upload(file); set("avatarUrl", url); }
    catch { setError("Ошибка загрузки фото"); }
    finally { setUploading(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError("Введите имя"); return; }
    setSaving(true);
    try {
      await updateUser({ name: form.name.trim(), institution: form.institution.trim() || undefined, city: form.city.trim() || undefined, bio: form.bio.trim() || undefined, avatarUrl: form.avatarUrl.trim() || undefined });
      onClose();
    } catch (err: any) { setError(err.message || "Ошибка сохранения"); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-xl overflow-y-auto" style={{ maxHeight: "calc(100vh - 120px)" }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-base">Редактировать профиль</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        <div className="flex justify-center mb-5">
          <div className="relative">
            <img src={form.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${form.name}`} alt="" className="h-24 w-24 rounded-full bg-muted object-cover ring-2 ring-primary/20" />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleAvatarUpload(f); }} />
          </div>
        </div>
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Имя *</label>
            <input value={form.name} onChange={e => set("name", e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Место работы / ВУЗ</label>
              <input value={form.institution} onChange={e => set("institution", e.target.value)} placeholder="Организация" className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Город</label>
              <input value={form.city} onChange={e => set("city", e.target.value)} placeholder="Ваш город" className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">О себе</label>
            <textarea value={form.bio} onChange={e => set("bio", e.target.value)} rows={3} placeholder="Расскажите о себе..." className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
          </div>
          {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          <button type="submit" disabled={saving || uploading} className="w-full rounded-xl bg-primary py-2.5 font-semibold text-sm text-primary-foreground disabled:opacity-60 flex items-center justify-center gap-2">
            {saving ? <><Loader2 className="h-4 w-4 animate-spin" /> Сохранение...</> : <><Check className="h-4 w-4" /> Сохранить</>}
          </button>
        </form>
      </div>
    </div>
  );
};

const InviteModal = ({ user, onClose }: { user: any; onClose: () => void }) => {
  const [copied, setCopied] = useState(false);
  const base = window.location.origin + (import.meta.env.BASE_URL?.replace(/\/$/, "") || "");
  const inviteLink = `${base}/invite/${user.id}`;

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(inviteLink); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = inviteLink;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "SaryKol City", text: `${user.name} приглашает вас в SaryKol City 🏔️`, url: inviteLink });
        return;
      } catch {}
    }
    handleCopy();
  };

  const avatar = user.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>

        {/* Hero gradient top */}
        <div className="relative bg-gradient-to-br from-primary via-primary/90 to-emerald-600 px-6 pt-8 pb-10 text-center overflow-hidden">
          {/* Decorative blobs */}
          <div className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute -bottom-4 -left-8 h-20 w-20 rounded-full bg-white/10" />
          <div className="absolute top-1/2 right-4 h-10 w-10 rounded-full bg-white/5" />

          <button onClick={onClose} className="absolute top-4 right-4 rounded-full bg-white/20 p-1.5 hover:bg-white/30 transition-colors">
            <X className="h-4 w-4 text-white" />
          </button>

          {/* Avatar with pulse ring */}
          <div className="relative inline-block mb-4">
            <div className="absolute inset-0 rounded-full bg-white/30 animate-ping" style={{ animationDuration: "2s" }} />
            <div className="absolute -inset-2 rounded-full bg-white/15" />
            <img src={avatar} alt={user.name}
              className="relative h-20 w-20 rounded-full object-cover border-4 border-white shadow-xl" />
          </div>

          <h2 className="font-display text-xl font-bold text-white mb-1">{user.name}</h2>
          <p className="text-white/80 text-sm">приглашает вас в сообщество</p>

          {/* App name badge */}
          <div className="inline-flex items-center gap-1.5 mt-3 rounded-full bg-white/20 px-3 py-1">
            <Mountain className="h-3.5 w-3.5 text-white" />
            <span className="text-white font-display font-bold text-sm">SaryKol City</span>
          </div>
        </div>

        {/* Bottom white card */}
        <div className="bg-card px-6 py-5">
          <p className="text-center text-sm text-muted-foreground mb-5 leading-relaxed">
            Отправьте ссылку другу — он увидит ваш профиль и сможет присоединиться
          </p>

          {/* Link box */}
          <div className="rounded-2xl bg-secondary border border-border px-4 py-3 mb-5 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Ваша ссылка</p>
              <p className="text-xs font-mono text-foreground truncate">{inviteLink}</p>
            </div>
            <button onClick={handleCopy}
              className={`flex-shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${copied ? "bg-green-500 text-white" : "bg-primary/10 text-primary hover:bg-primary/20"}`}>
              {copied ? <><Check className="h-3.5 w-3.5 inline mr-1" />Скопировано</> : <><Copy className="h-3.5 w-3.5 inline mr-1" />Копировать</>}
            </button>
          </div>

          {/* Share button - always visible and prominent */}
          <button onClick={handleShare}
            className="w-full rounded-2xl bg-primary py-4 font-display font-bold text-primary-foreground flex items-center justify-center gap-2.5 text-base shadow-lg shadow-primary/30 hover:opacity-95 active:scale-[0.98] transition-all">
            <Share2 className="h-5 w-5" />
            Поделиться ссылкой
          </button>

          {/* Platforms hint */}
          <p className="text-center text-[11px] text-muted-foreground mt-3">
            WhatsApp · Telegram · Instagram · или любой мессенджер
          </p>
        </div>
      </div>
    </div>
  );
};

const FindPeopleModal = ({ user, onClose }: { user: any; onClose: () => void }) => {
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, { status: string; id?: string }>>({});
  const [sending, setSending] = useState<Record<string, boolean>>({});

  const load = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const results = await api.friends.suggestions(user.id, q);
      setPeople(results);
      const statusResults = await Promise.all(results.map(p => api.friends.status(user.id, p.id)));
      const map: Record<string, any> = {};
      results.forEach((p, i) => { map[p.id] = statusResults[i]; });
      setStatuses(map);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [user.id]);

  useEffect(() => {
    const t = setTimeout(() => load(search), 300);
    return () => clearTimeout(t);
  }, [search, load]);

  const handleAdd = async (targetId: string) => {
    setSending(s => ({ ...s, [targetId]: true }));
    try {
      await api.friends.sendRequest(user.id, targetId);
      setStatuses(s => ({ ...s, [targetId]: { status: "pending", isRequester: true } }));
    } catch (e: any) {
      console.error(e);
    } finally {
      setSending(s => ({ ...s, [targetId]: false }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-card shadow-xl max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border">
          <h2 className="font-display font-bold text-base">Найти людей</h2>
          <button onClick={onClose}><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>

        <div className="px-4 py-3 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Поиск по имени..."
              className="w-full rounded-xl border border-border bg-background pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : people.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              {search ? "Никого не найдено" : "Введите имя для поиска"}
            </div>
          ) : (
            <div className="p-4 space-y-2">
              {people.map(p => {
                const st = statuses[p.id];
                const isSending = sending[p.id];
                return (
                  <div key={p.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                    <img src={getAvatar(p)} alt={p.name} className="h-11 w-11 rounded-full bg-muted object-cover flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-semibold text-sm text-foreground truncate">{p.name}</p>
                      {(p.institution || p.city) && (
                        <p className="text-xs text-muted-foreground truncate">{[p.institution, p.city].filter(Boolean).join(" · ")}</p>
                      )}
                    </div>
                    {st?.status === "accepted" ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-primary"><UserCheck className="h-3.5 w-3.5" /> Друг</span>
                    ) : st?.status === "pending" ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground"><UserMinus className="h-3.5 w-3.5" /> Отправлено</span>
                    ) : (
                      <button
                        onClick={() => handleAdd(p.id)}
                        disabled={isSending}
                        className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 flex-shrink-0"
                      >
                        {isSending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                        Добавить
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const FriendsTab = ({ user }: { user: any }) => {
  const [, navigate] = useLocation();
  const [friends, setFriends] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<Record<string, boolean>>({});
  const [responding, setResponding] = useState<Record<string, boolean>>({});

  const load = async () => {
    try {
      const [fr, rq] = await Promise.all([
        api.friends.list(user.id),
        api.friends.requests(user.id),
      ]);
      setFriends(fr);
      setRequests(rq);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user.id]);

  const handleRespond = async (friendshipId: string, action: "accept" | "reject") => {
    setResponding(s => ({ ...s, [friendshipId]: true }));
    try {
      await api.friends.respond(friendshipId, action, user.id);
      await load();
    } catch (e) { console.error(e); }
    finally { setResponding(s => ({ ...s, [friendshipId]: false })); }
  };

  const handleRemove = async (friendshipId: string) => {
    setRemoving(s => ({ ...s, [friendshipId]: true }));
    try {
      await api.friends.remove(friendshipId, user.id);
      setFriends(f => f.filter(fr => fr.id !== friendshipId));
    } catch (e) { console.error(e); }
    finally { setRemoving(s => ({ ...s, [friendshipId]: false })); }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      {requests.length > 0 && (
        <section>
          <h3 className="font-display font-semibold text-sm text-foreground mb-2 flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            Запросы в друзья
            <span className="rounded-full bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5">{requests.length}</span>
          </h3>
          <div className="space-y-2">
            {requests.map(r => (
              <div key={r.id} className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
                <button onClick={() => r.user?.id && navigate(`/user/${r.user.id}`)} className="flex-shrink-0">
                  <img src={getAvatar(r.user)} alt={r.user?.name} className="h-11 w-11 rounded-full bg-muted object-cover hover:ring-2 hover:ring-primary transition-all" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-sm text-foreground truncate">{r.user?.name}</p>
                  {(r.user?.institution || r.user?.city) && (
                    <p className="text-xs text-muted-foreground truncate">{[r.user?.institution, r.user?.city].filter(Boolean).join(" · ")}</p>
                  )}
                </div>
                <div className="flex gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => handleRespond(r.id, "accept")}
                    disabled={responding[r.id]}
                    className="rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
                  >
                    {responding[r.id] ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={() => handleRespond(r.id, "reject")}
                    disabled={responding[r.id]}
                    className="rounded-lg bg-secondary px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted border border-border disabled:opacity-60"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="font-display font-semibold text-sm text-foreground mb-2 flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          Друзья
          <span className="text-muted-foreground font-normal">{friends.length}</span>
        </h3>
        {friends.length === 0 ? (
          <div className="text-center py-8 rounded-xl border border-dashed border-border">
            <UserPlus className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Пока нет друзей</p>
            <p className="text-xs text-muted-foreground mt-1">Найдите людей в разделе «Найти людей»</p>
          </div>
        ) : (
          <div className="space-y-2">
            {friends.map(f => (
              <div key={f.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                <button onClick={() => f.user?.id && navigate(`/user/${f.user.id}`)} className="flex-shrink-0">
                  <img src={getAvatar(f.user)} alt={f.user?.name} className="h-11 w-11 rounded-full bg-muted object-cover hover:ring-2 hover:ring-primary transition-all" />
                </button>
                <div className="flex-1 min-w-0">
                  <button onClick={() => f.user?.id && navigate(`/user/${f.user.id}`)} className="text-left w-full">
                    <p className="font-display font-semibold text-sm text-foreground truncate hover:text-primary transition-colors">{f.user?.name}</p>
                    {(f.user?.institution || f.user?.city) && (
                      <p className="text-xs text-muted-foreground truncate">{[f.user?.institution, f.user?.city].filter(Boolean).join(" · ")}</p>
                    )}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => f.user?.id && navigate(`/messages?withUser=${f.user.id}`)}
                    className="rounded-lg bg-primary/10 border border-primary/20 p-2 text-primary hover:bg-primary/20 transition-colors"
                    title="Написать"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleRemove(f.id)}
                    disabled={removing[f.id]}
                    className="rounded-lg bg-secondary border border-border p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-60"
                    title="Удалить из друзей"
                  >
                    {removing[f.id] ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserX className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const StatCard = ({ icon: Icon, value, label, color }: { icon: any; value: number; label: string; color: string }) => (
  <div className="flex flex-col items-center gap-1 rounded-xl bg-card border border-border p-3 flex-1">
    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${color}`}>
      <Icon className="h-4 w-4" />
    </div>
    <span className="font-display font-bold text-lg text-foreground">{value}</span>
    <span className="text-[10px] text-muted-foreground font-medium text-center leading-tight">{label}</span>
  </div>
);

const SuggestionsTab = ({ user }: { user: any }) => {
  const [, navigate] = useLocation();
  const [people, setPeople] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState<Record<string, boolean>>({});
  const [added, setAdded] = useState<Record<string, boolean>>({});

  const load = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const results = await api.friends.suggestions(user.id, q || undefined);
      setPeople(results);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [user.id]);

  useEffect(() => { load(""); }, []);

  useEffect(() => {
    const t = setTimeout(() => load(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  const handleAdd = async (personId: string) => {
    setSending(s => ({ ...s, [personId]: true }));
    try {
      await api.friends.sendRequest(user.id, personId);
      setAdded(a => ({ ...a, [personId]: true }));
    } catch (e) { console.error(e); }
    finally { setSending(s => ({ ...s, [personId]: false })); }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Поиск людей..."
          className="w-full rounded-xl bg-secondary pl-9 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : people.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Никого не найдено</p>
        </div>
      ) : (
        <div className="space-y-2">
          {people.map(p => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              <button onClick={() => navigate(`/user/${p.id}`)} className="flex-shrink-0">
                <img src={p.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.name}`} alt={p.name} className="h-11 w-11 rounded-full bg-muted object-cover hover:ring-2 hover:ring-primary transition-all" />
              </button>
              <div className="flex-1 min-w-0">
                <button onClick={() => navigate(`/user/${p.id}`)} className="text-left">
                  <p className="font-display font-semibold text-sm text-foreground hover:text-primary transition-colors">{p.name}</p>
                  {(p.institution || p.city) && (
                    <p className="text-xs text-muted-foreground truncate">{[p.institution, p.city].filter(Boolean).join(" · ")}</p>
                  )}
                </button>
              </div>
              {added[p.id] ? (
                <span className="flex items-center gap-1.5 rounded-xl bg-primary/10 border border-primary/20 px-3 py-1.5 text-xs font-semibold text-primary flex-shrink-0">
                  <Check className="h-3.5 w-3.5" /> Отправлено
                </span>
              ) : (
                <button
                  onClick={() => handleAdd(p.id)}
                  disabled={sending[p.id]}
                  className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60 transition-opacity flex-shrink-0"
                >
                  {sending[p.id] ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserPlus className="h-3.5 w-3.5" />}
                  Добавить
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

type ProfileTab = "posts" | "suggestions" | "friends";

const ProfilePage = () => {
  const { user, signOut } = useAuth();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<ProfileTab>("posts");
  const [stats, setStats] = useState<{ posts: number; events: number; groups: number; rides: number } | null>(null);
  const [friendCount, setFriendCount] = useState(0);
  const [requestCount, setRequestCount] = useState(0);
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showInvite, setShowInvite] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        const [st, fr, rq] = await Promise.all([
          api.profiles.stats(user.id),
          api.friends.list(user.id),
          api.friends.requests(user.id),
        ]);
        setStats(st);
        setFriendCount(fr.length);
        setRequestCount(rq.length);
      } catch (e) { console.error(e); }
    };
    load();
  }, [user?.id]);

  useEffect(() => {
    if (!user || tab !== "posts") return;
    setPostsLoading(true);
    api.posts.listByAuthor(user.id, user.id)
      .then(ps => setMyPosts(ps))
      .catch(console.error)
      .finally(() => setPostsLoading(false));
  }, [tab, user?.id]);

  const handleNewPost = async (content: string, mediaUrl?: string) => {
    if (!user) return;
    const post = await api.posts.create({ authorId: user.id, content, imageUrl: mediaUrl });
    setMyPosts(ps => [post, ...ps]);
    setStats(s => s ? { ...s, posts: s.posts + 1 } : s);
  };

  const handleDeletePost = (postId: string) => {
    setMyPosts(ps => ps.filter(p => p.id !== postId));
    setStats(s => s ? { ...s, posts: Math.max(0, s.posts - 1) } : s);
  };

  if (!user) return null;
  const u = user as any;

  return (
    <div className="mx-auto max-w-lg">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-bold text-foreground">Профиль</h1>
          <div className="flex items-center gap-1">
            <button onClick={() => setTab("suggestions")} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors" title="Найти людей">
              <Search className="h-5 w-5" />
            </button>
            {u.phone === "+992007669480" && (
              <button onClick={() => navigate("/admin/whatsapp")} className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 transition-colors" title="WhatsApp подключение">
                <span className="text-base">💬</span>
              </button>
            )}
            <button onClick={() => setShowEdit(true)} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors">
              <Settings className="h-5 w-5" />
            </button>
            <button onClick={signOut} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="p-4 space-y-4">
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
          <div className="h-20 bg-gradient-to-br from-primary/30 via-primary/10 to-accent/20" />
          <div className="px-5 pb-5">
            <div className="flex items-end justify-between -mt-10 mb-3">
              <div className="relative">
                <img src={getAvatar(user)} alt={user.name} className="h-20 w-20 rounded-2xl bg-muted object-cover ring-4 ring-card shadow-md" />
                <button onClick={() => setShowEdit(true)} className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                onClick={() => setShowInvite(true)}
                className="flex items-center gap-1.5 rounded-xl bg-primary/10 border border-primary/20 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
              >
                <Link className="h-3.5 w-3.5" /> Пригласить
              </button>
            </div>

            <h2 className="font-display text-xl font-bold text-card-foreground">{user.name}</h2>

            <div className="mt-1.5 space-y-1">
              {u.institution && <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Building className="h-3.5 w-3.5 flex-shrink-0" /><span>{u.institution}</span></div>}
              {u.city && <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5 flex-shrink-0" /><span>{u.city}</span></div>}
              {u.phone && <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Phone className="h-3.5 w-3.5 flex-shrink-0" /><span>{u.phone}</span></div>}
              {u.email && <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Mail className="h-3.5 w-3.5 flex-shrink-0" /><span>{u.email}</span></div>}
            </div>

            {u.bio && <p className="text-sm text-muted-foreground mt-2.5 leading-relaxed">{u.bio}</p>}

            <div className="mt-3 flex items-center gap-1.5 text-primary bg-primary/10 rounded-xl px-3 py-2 w-fit">
              <Users className="h-4 w-4" />
              <span className="font-display font-bold text-sm">{friendCount} друзей</span>
            </div>
          </div>
        </div>

        {stats && (
          <div className="flex gap-2">
            <StatCard icon={FileText} value={stats.posts} label="Постов" color="bg-blue-100 text-blue-600" />
            <StatCard icon={CalendarDays} value={stats.events} label="Событий" color="bg-primary/10 text-primary" />
            <StatCard icon={Users} value={friendCount} label="Друзей" color="bg-violet-100 text-violet-600" />
            <StatCard icon={Car} value={stats.rides} label="Маршрутов" color="bg-amber-100 text-amber-600" />
          </div>
        )}

        <div className="rounded-xl border border-border overflow-hidden">
          <div className="flex divide-x divide-border">
            {([
              { key: "posts", label: "Посты", icon: FileText },
              { key: "suggestions", label: "Рекомендации", icon: UserPlus },
              { key: "friends", label: `Друзья${friendCount > 0 ? ` (${friendCount})` : ""}`, icon: Users },
            ] as { key: ProfileTab; label: string; icon: any }[]).map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex-1 flex items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors relative ${tab === key ? "bg-primary/5 text-primary" : "text-muted-foreground hover:bg-secondary"}`}
              >
                <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="truncate">{label}</span>
                {key === "friends" && requestCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-white text-[9px] font-bold">{requestCount}</span>
                )}
              </button>
            ))}
          </div>

          <div className="p-4">
            {tab === "posts" && (
              <div className="space-y-3">
                <CreatePost
                  avatar={getAvatar(user)}
                  onPost={handleNewPost}
                  placeholder="Поделитесь чем-нибудь с сообществом..."
                />
                {postsLoading ? (
                  <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
                ) : myPosts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-10 w-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">У вас ещё нет публикаций</p>
                    <p className="text-xs mt-1">Напишите что-нибудь выше!</p>
                  </div>
                ) : (
                  myPosts.map(post => (
                    <PostCard key={post.id} post={post} onDelete={handleDeletePost} />
                  ))
                )}
              </div>
            )}
            {tab === "suggestions" && <SuggestionsTab user={user} />}
            {tab === "friends" && <FriendsTab user={user} />}
          </div>
        </div>
      </div>

      {showEdit && <EditProfileModal onClose={() => setShowEdit(false)} />}
      {showInvite && <InviteModal user={user} onClose={() => setShowInvite(false)} />}
    </div>
  );
};

export default ProfilePage;
