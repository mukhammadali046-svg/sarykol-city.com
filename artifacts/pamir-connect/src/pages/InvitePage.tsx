import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { Loader2, Mountain, UserPlus, MapPin, Building } from "lucide-react";

export default function InvitePage() {
  const [, params] = useRoute("/invite/:id");
  const [, navigate] = useLocation();
  const inviterId = params?.id;
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!inviterId) return;
    fetch(`/api/invite/${inviterId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { setProfile(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [inviterId]);

  const handleJoin = () => {
    navigate(`/auth?invite=${inviterId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-accent/10 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-lg">
            <Mountain className="h-7 w-7 text-primary-foreground" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">SaryKol City</h1>
          <p className="text-sm text-muted-foreground mt-1">Социальная сеть для всех</p>
        </div>

        {profile ? (
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden mb-5">
            <div className="h-20 bg-gradient-to-r from-primary/30 via-primary/20 to-accent/30" />
            <div className="px-5 pb-5">
              <div className="-mt-9 mb-3">
                <img
                  src={profile.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.name}`}
                  alt={profile.name}
                  className="h-18 w-18 rounded-2xl border-4 border-card object-cover bg-muted"
                  style={{ width: 72, height: 72 }}
                />
              </div>
              <h2 className="font-display text-lg font-bold text-foreground">{profile.name}</h2>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                {profile.city && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {profile.city}
                  </span>
                )}
                {profile.institution && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Building className="h-3 w-3" /> {profile.institution}
                  </span>
                )}
              </div>
              {profile.bio && (
                <p className="text-sm text-muted-foreground mt-2.5 leading-relaxed">{profile.bio}</p>
              )}
              <div className="mt-4 rounded-xl bg-primary/8 border border-primary/15 px-4 py-3 text-center">
                <p className="text-sm text-foreground font-medium">
                  <span className="font-display font-bold text-primary">{profile.name}</span> приглашает вас в SaryKol City
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Зарегистрируйтесь и добавьте в друзья
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-5 mb-5 text-center">
            <p className="text-sm text-muted-foreground">Вас приглашают присоединиться к SaryKol City!</p>
          </div>
        )}

        <button
          onClick={handleJoin}
          className="w-full rounded-2xl bg-primary py-4 font-display font-bold text-primary-foreground flex items-center justify-center gap-2 shadow-lg shadow-primary/25 text-base"
        >
          <UserPlus className="h-5 w-5" />
          {profile ? `Добавить ${profile.name.split(" ")[0]} и зарегистрироваться` : "Зарегистрироваться"}
        </button>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Уже есть аккаунт?{" "}
          <button onClick={handleJoin} className="text-primary font-medium underline underline-offset-2">
            Войти
          </button>
        </p>
      </div>
    </div>
  );
}
