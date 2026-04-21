import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import {
  Bell, MessageCircle, Heart, MessageSquare, UserPlus, UserCheck,
  ShoppingBag, Car, Newspaper, Check, Loader2,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import type { Notification } from "@/types";

const POLL_MS = 8000;

function formatTime(iso: string) {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "только что";
  if (diff < 3600) return `${Math.floor(diff / 60)} мин`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ч`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} дн`;
  return d.toLocaleDateString("ru-RU");
}

function iconFor(type: string) {
  switch (type) {
    case "message": return MessageCircle;
    case "like": return Heart;
    case "comment": return MessageSquare;
    case "friend": return UserPlus;
    case "friend_accept": return UserCheck;
    case "product": return ShoppingBag;
    case "route":
    case "ride": return Car;
    case "post": return Newspaper;
    default: return Bell;
  }
}

function colorFor(type: string) {
  switch (type) {
    case "message": return "text-blue-500 bg-blue-500/10";
    case "like": return "text-rose-500 bg-rose-500/10";
    case "comment": return "text-violet-500 bg-violet-500/10";
    case "friend": return "text-emerald-500 bg-emerald-500/10";
    case "friend_accept": return "text-emerald-500 bg-emerald-500/10";
    case "product": return "text-amber-500 bg-amber-500/10";
    case "route":
    case "ride": return "text-sky-500 bg-sky-500/10";
    case "post": return "text-primary bg-primary/10";
    default: return "text-muted-foreground bg-secondary";
  }
}

function routeFor(n: Notification): string {
  switch (n.type) {
    case "message": return "/messages";
    case "friend":
    case "friend_accept": return n.fromUser ? `/profile/${n.fromUser.id}` : "/profile";
    case "product": return "/shop";
    case "route":
    case "ride": return "/rides";
    case "post":
    case "like":
    case "comment": return "/";
    default: return "/";
  }
}

function getAvatar(p: any) {
  return p?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.name || "user"}`;
}

export default function NotificationsBell() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "default"
  );
  const lastSeenRef = useRef<string | null>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const { count } = await api.notifications.unreadCount(user.id);
        if (cancelled) return;
        setUnread(count);
      } catch {}
    };
    tick();
    const id = setInterval(tick, POLL_MS);
    return () => { cancelled = true; clearInterval(id); };
  }, [user]);

  useEffect(() => {
    if (!user || !open) return;
    setLoading(true);
    api.notifications.list(user.id, { limit: 30 })
      .then((list) => {
        setItems(list || []);
        const newest = list?.[0]?.id;
        if (newest && lastSeenRef.current && newest !== lastSeenRef.current && permission === "granted") {
          const fresh = (list || []).filter((n) => !n.read).slice(0, 1);
          fresh.forEach((n) => {
            try { new Notification("SaryKol City", { body: n.text, icon: "/favicon.ico" }); } catch {}
          });
        }
        if (newest) lastSeenRef.current = newest;
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, open, permission]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const requestPermission = async () => {
    if (!("Notification" in window)) return;
    const p = await Notification.requestPermission();
    setPermission(p);
  };

  const onItemClick = async (n: Notification) => {
    setOpen(false);
    if (!n.read) {
      try {
        await api.notifications.markRead(n.id);
        setItems((prev) => prev.map((x) => x.id === n.id ? { ...x, read: true } : x));
        setUnread((c) => Math.max(0, c - 1));
      } catch {}
    }
    navigate(routeFor(n));
  };

  const markAll = async () => {
    if (!user) return;
    try {
      await api.notifications.markAllRead(user.id);
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnread(0);
    } catch {}
  };

  if (!user) return null;

  return (
    <div className="relative" ref={popRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative text-muted-foreground hover:text-foreground transition-colors"
        title="Уведомления"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-14 sm:top-auto sm:mt-2 z-50 w-auto sm:w-96 max-h-[80vh] flex flex-col rounded-xl border border-border bg-card shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="font-semibold text-foreground">Уведомления</h3>
            <div className="flex items-center gap-2">
              {permission === "default" && (
                <button onClick={requestPermission} className="text-xs text-primary hover:underline">
                  Включить push
                </button>
              )}
              {unread > 0 && (
                <button onClick={markAll} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" title="Прочитать все">
                  <Check className="h-3.5 w-3.5" /> Все
                </button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto flex-1">
            {loading && items.length === 0 ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Bell className="h-10 w-10 mb-2 opacity-30" />
                <p className="text-sm">Пока нет уведомлений</p>
              </div>
            ) : (
              items.map((n) => {
                const Icon = iconFor(n.type);
                const colors = colorFor(n.type);
                return (
                  <button
                    key={n.id}
                    onClick={() => onItemClick(n)}
                    className={`w-full flex items-start gap-3 px-4 py-3 text-left border-b border-border/50 hover:bg-secondary/50 transition-colors ${!n.read ? "bg-primary/5" : ""}`}
                  >
                    <div className="relative flex-shrink-0">
                      {n.fromUser ? (
                        <img src={getAvatar(n.fromUser)} alt="" className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <div className={`h-10 w-10 rounded-full flex items-center justify-center ${colors}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                      )}
                      <div className={`absolute -bottom-0.5 -right-0.5 h-5 w-5 rounded-full flex items-center justify-center ${colors} ring-2 ring-card`}>
                        <Icon className="h-3 w-3" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${!n.read ? "font-medium text-foreground" : "text-foreground/80"}`}>
                        {n.text}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{formatTime(n.createdAt)}</p>
                    </div>
                    {!n.read && (
                      <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
