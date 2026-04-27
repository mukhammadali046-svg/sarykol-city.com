import { useState, useEffect, useRef, useCallback } from "react";
import { Search, UserPlus, UserCheck, Clock, MessageCircle, MapPin, Star, Loader2, X, TrendingUp } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

function getAvatar(user: any) {
  return user?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.name || "user"}`;
}

const RECENT_KEY = "sarykol_search_recent";
function getRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; }
}
function saveRecent(q: string) {
  const list = [q, ...getRecent().filter(r => r !== q)].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list));
}
function removeRecent(q: string) {
  localStorage.setItem(RECENT_KEY, JSON.stringify(getRecent().filter(r => r !== q)));
}

const FriendButton = ({ profile, currentUserId }: { profile: any; currentUserId: string }) => {
  const [status, setStatus] = useState<"none" | "sent" | "friends" | "loading">("none");

  useEffect(() => {
    if (!currentUserId || profile.id === currentUserId) return;
    api.friends.status(currentUserId, profile.id)
      .then(r => {
        if (r.status === "accepted") setStatus("friends");
        else if (r.status === "pending" && r.isRequester) setStatus("sent");
      })
      .catch(() => {});
  }, [profile.id, currentUserId]);

  if (profile.id === currentUserId) return null;

  const handleAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setStatus("loading");
    try {
      await api.friends.sendRequest(currentUserId, profile.id);
      setStatus("sent");
    } catch {
      setStatus("none");
    }
  };

  if (status === "friends") {
    return (
      <span className="flex items-center gap-1 rounded-xl bg-emerald-100 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">
        <UserCheck className="h-3.5 w-3.5" /> Друзья
      </span>
    );
  }
  if (status === "sent") {
    return (
      <span className="flex items-center gap-1 rounded-xl bg-secondary px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground">
        <UserCheck className="h-3.5 w-3.5" /> Заявка отправлена
      </span>
    );
  }
  return (
    <button
      onClick={handleAdd}
      disabled={status === "loading"}
      className="flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-[11px] font-semibold text-primary-foreground shadow-sm hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
    >
      {status === "loading"
        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
        : <><UserPlus className="h-3.5 w-3.5" /> Добавить</>}
    </button>
  );
};

const UserCard = ({ profile, currentUserId, onChat, onClick }: { profile: any; currentUserId: string; onChat: (id: string) => void; onClick: (id: string) => void }) => (
  <div
    onClick={() => onClick(profile.id)}
    className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer"
  >
    <div className="relative flex-shrink-0">
      <img
        src={getAvatar(profile)}
        alt={profile.name}
        className="h-14 w-14 rounded-2xl object-cover bg-muted"
      />
      {profile.rating >= 100 && (
        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[9px] font-bold text-white shadow">
          ★
        </span>
      )}
    </div>

    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1.5">
        <p className="font-display font-bold text-sm text-foreground truncate">{profile.name}</p>
        {profile.verified && (
          <span className="flex-shrink-0 text-primary">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        )}
      </div>

      {(profile.city || profile.bio) && (
        <div className="mt-0.5 space-y-0.5">
          {profile.city && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 flex-shrink-0" />
              <span className="truncate">{profile.city}</span>
            </div>
          )}
          {profile.bio && (
            <p className="text-xs text-muted-foreground/80 truncate leading-relaxed">{profile.bio}</p>
          )}
        </div>
      )}

      {profile.rating > 0 && (
        <div className="mt-1 flex items-center gap-1">
          <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
          <span className="text-[11px] font-medium text-amber-600">{profile.rating} очков</span>
        </div>
      )}
    </div>

    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
      <FriendButton profile={profile} currentUserId={currentUserId} />
      {profile.id !== currentUserId && (
        <button
          onClick={(e) => { e.stopPropagation(); onChat(profile.id); }}
          className="flex items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:text-primary hover:border-primary transition-all"
        >
          <MessageCircle className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  </div>
);

const SearchPage = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [popular, setPopular] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>(getRecent());
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    api.profiles.list()
      .then(list => setPopular(list.slice(0, 10)))
      .catch(() => {});
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  const doSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    try {
      const data = await api.profiles.list({ search: q.trim() });
      setResults(data);
    } catch { setResults([]); }
    finally { setLoading(false); }
  }, []);

  const handleChange = (val: string) => {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!val.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    debounceRef.current = setTimeout(() => doSearch(val), 350);
  };

  const handleSubmit = (q: string) => {
    if (!q.trim()) return;
    saveRecent(q.trim());
    setRecent(getRecent());
    doSearch(q.trim());
  };

  const handleRecentClick = (q: string) => {
    setQuery(q);
    doSearch(q);
  };

  const handleRemoveRecent = (e: React.MouseEvent, q: string) => {
    e.stopPropagation();
    removeRecent(q);
    setRecent(getRecent());
  };

  const handleProfile = (id: string) => navigate(`/user/${id}`);

  const handleChat = async (targetId: string) => {
    if (!user) return;
    try {
      await api.threads.create({ user1Id: user.id, user2Id: targetId });
    } catch {}
    navigate("/messages");
  };

  const showResults = query.trim().length > 0;
  const displayList = showResults ? results : popular;

  return (
    <div className="mx-auto max-w-lg min-h-screen">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-card/95 backdrop-blur border-b border-border px-4 pt-4 pb-3">
        <h1 className="font-display text-xl font-bold text-foreground mb-3">Поиск людей</h1>
        <form
          onSubmit={(e) => { e.preventDefault(); handleSubmit(query); }}
          className="relative"
        >
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => handleChange(e.target.value)}
            placeholder="Введите имя или город..."
            className="w-full rounded-2xl border-2 border-border bg-secondary pl-11 pr-10 py-3 text-sm font-medium placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); setResults([]); inputRef.current?.focus(); }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>
      </div>

      <div className="px-4 pb-6">
        {/* Recent searches */}
        {!showResults && recent.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Недавние
              </p>
              <button onClick={() => { localStorage.removeItem(RECENT_KEY); setRecent([]); }} className="text-xs text-muted-foreground hover:text-destructive">Очистить</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recent.map(r => (
                <button
                  key={r}
                  onClick={() => handleRecentClick(r)}
                  className="flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-1.5 text-sm font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-all group"
                >
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  {r}
                  <X
                    className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => handleRemoveRecent(e, r)}
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Section title */}
        <div className="mt-4 mb-3 flex items-center gap-1.5">
          {showResults ? (
            <>
              <Search className="h-4 w-4 text-primary" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                {loading ? "Поиск..." : `Результаты: ${results.length}`}
              </p>
            </>
          ) : (
            <>
              <TrendingUp className="h-4 w-4 text-primary" />
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Популярные пользователи</p>
            </>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        )}

        {/* No results */}
        {!loading && showResults && results.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
              <Search className="h-8 w-8 text-primary/60" />
            </div>
            <p className="font-display font-semibold text-foreground">Никого не нашли</p>
            <p className="text-sm text-muted-foreground mt-1">Попробуйте другое имя</p>
          </div>
        )}

        {/* Results / Popular list */}
        {!loading && displayList.length > 0 && (
          <div className="space-y-2">
            {displayList
              .filter(p => p.id !== user?.id || showResults)
              .map(profile => (
                <UserCard
                  key={profile.id}
                  profile={profile}
                  currentUserId={user?.id || ""}
                  onChat={handleChat}
                  onClick={handleProfile}
                />
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
