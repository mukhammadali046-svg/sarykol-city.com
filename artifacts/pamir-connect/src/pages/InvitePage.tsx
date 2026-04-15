import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { Loader2, MapPin, Building, UserPlus, Users, MessageCircle, ShoppingBag } from "lucide-react";

/* Animated counter */
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = 0;
    const step = Math.ceil(to / 40);
    const timer = setInterval(() => {
      start += step;
      if (start >= to) { setVal(to); clearInterval(timer); }
      else setVal(start);
    }, 30);
    return () => clearInterval(timer);
  }, [to]);
  return <>{val}{suffix}</>;
}

export default function InvitePage() {
  const [, params] = useRoute("/invite/:id");
  const [, navigate] = useLocation();
  const inviterId = params?.id;
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [memberCount, setMemberCount] = useState(0);

  useEffect(() => {
    if (!inviterId) return;
    fetch(`/api/invite/${inviterId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { setProfile(data); setLoading(false); })
      .catch(() => setLoading(false));

    fetch("/api/profiles")
      .then(r => r.ok ? r.json() : [])
      .then(list => setMemberCount(Array.isArray(list) ? list.length : 0))
      .catch(() => {});
  }, [inviterId]);

  const handleJoin = () => navigate(`/auth?invite=${inviterId}`);

  const avatar = profile?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.name || "user"}`;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "linear-gradient(135deg, #0d9488 0%, #0f766e 50%, #134e4a 100%)" }}>
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-white/80 mx-auto mb-3" />
          <p className="text-white/60 text-sm">Загрузка...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "linear-gradient(160deg, #0d9488 0%, #065f46 60%, #064e3b 100%)" }}>

      {/* Animated decorative circles */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, rgba(255,255,255,0.4) 0%, transparent 70%)", animation: "pulse 4s ease-in-out infinite" }} />
        <div className="absolute top-1/3 -left-16 h-48 w-48 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, rgba(255,255,255,0.5) 0%, transparent 70%)", animation: "pulse 5s ease-in-out infinite 1s" }} />
        <div className="absolute -bottom-10 right-1/4 h-56 w-56 rounded-full opacity-15"
          style={{ background: "radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 70%)", animation: "pulse 6s ease-in-out infinite 2s" }} />
        {/* Floating dots */}
        {[...Array(8)].map((_, i) => (
          <div key={i} className="absolute rounded-full bg-white/20"
            style={{
              width: Math.random() * 6 + 3, height: Math.random() * 6 + 3,
              top: `${10 + i * 11}%`, left: `${5 + i * 12}%`,
              animation: `pulse ${3 + i * 0.5}s ease-in-out infinite ${i * 0.3}s`
            }} />
        ))}
      </div>

      {/* Content */}
      <div className="relative flex-1 flex flex-col items-center justify-center px-5 py-10 z-10">

        {/* App badge */}
        <div className="flex items-center gap-2 mb-8 bg-white/15 backdrop-blur-sm rounded-full px-4 py-2 border border-white/20">
          <div className="h-6 w-6 rounded-lg bg-white/90 flex items-center justify-center">
            <span className="text-primary font-bold text-xs">S</span>
          </div>
          <span className="text-white font-display font-bold text-sm">SaryKol City</span>
          <span className="text-white/50 text-xs">·</span>
          <span className="text-white/70 text-xs">Социальная сеть</span>
        </div>

        {profile ? (
          <>
            {/* Invitation text */}
            <p className="text-white/70 text-sm mb-6 text-center">Личное приглашение от</p>

            {/* Inviter avatar - large with glow */}
            <div className="relative mb-5">
              {/* Glow rings */}
              <div className="absolute inset-0 rounded-full" style={{ boxShadow: "0 0 0 8px rgba(255,255,255,0.1), 0 0 0 16px rgba(255,255,255,0.05)", borderRadius: "50%" }} />
              <div className="absolute inset-0 rounded-full animate-ping opacity-20 bg-white" style={{ animationDuration: "3s" }} />
              <img src={avatar} alt={profile.name}
                className="relative h-28 w-28 rounded-full object-cover border-4 border-white/80 shadow-2xl" />
              {/* Online dot */}
              <div className="absolute bottom-1 right-1 h-5 w-5 rounded-full bg-green-400 border-2 border-white shadow-lg" />
            </div>

            {/* Name */}
            <h1 className="font-display text-3xl font-bold text-white text-center mb-1">{profile.name}</h1>

            {/* Location & org */}
            <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
              {profile.city && (
                <span className="flex items-center gap-1 text-white/70 text-sm">
                  <MapPin className="h-3.5 w-3.5" /> {profile.city}
                </span>
              )}
              {profile.institution && (
                <span className="flex items-center gap-1 text-white/70 text-sm">
                  <Building className="h-3.5 w-3.5" /> {profile.institution}
                </span>
              )}
            </div>

            {/* Bio */}
            {profile.bio && (
              <p className="text-white/60 text-sm text-center max-w-xs leading-relaxed mb-6 italic">
                «{profile.bio}»
              </p>
            )}

            {/* Invite callout box */}
            <div className="w-full max-w-xs rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 px-5 py-4 text-center mb-8">
              <p className="text-white font-semibold text-base mb-1">
                {profile.name.split(" ")[0]} хочет дружить с вами!
              </p>
              <p className="text-white/65 text-xs leading-relaxed">
                Присоединитесь — добавьте в друзья, общайтесь в чате и исследуйте сообщество
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="h-28 w-28 rounded-full bg-white/20 flex items-center justify-center mb-5 border-4 border-white/30">
              <UserPlus className="h-12 w-12 text-white/60" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white text-center mb-2">Вас приглашают!</h1>
            <p className="text-white/70 text-sm text-center mb-8">Присоединяйтесь к сообществу SaryKol City</p>
          </>
        )}

        {/* Stats row */}
        {memberCount > 0 && (
          <div className="flex gap-3 mb-8 w-full max-w-xs">
            <div className="flex-1 rounded-2xl bg-white/10 border border-white/15 py-3 px-2 text-center">
              <p className="font-display font-bold text-white text-lg leading-none">
                <Counter to={memberCount} />
              </p>
              <p className="text-white/60 text-[10px] mt-1 flex items-center justify-center gap-1">
                <Users className="h-2.5 w-2.5" /> участников
              </p>
            </div>
            <div className="flex-1 rounded-2xl bg-white/10 border border-white/15 py-3 px-2 text-center">
              <p className="font-display font-bold text-white text-lg leading-none">∞</p>
              <p className="text-white/60 text-[10px] mt-1 flex items-center justify-center gap-1">
                <MessageCircle className="h-2.5 w-2.5" /> общение
              </p>
            </div>
            <div className="flex-1 rounded-2xl bg-white/10 border border-white/15 py-3 px-2 text-center">
              <p className="font-display font-bold text-white text-lg leading-none">🛍</p>
              <p className="text-white/60 text-[10px] mt-1 flex items-center justify-center gap-1">
                <ShoppingBag className="h-2.5 w-2.5" /> магазин
              </p>
            </div>
          </div>
        )}

        {/* CTA button */}
        <button onClick={handleJoin}
          className="w-full max-w-xs rounded-2xl bg-white py-4 font-display font-bold text-primary text-lg flex items-center justify-center gap-2.5 shadow-2xl hover:shadow-white/30 active:scale-[0.97] transition-all"
          style={{ boxShadow: "0 8px 32px rgba(255,255,255,0.25)" }}>
          <UserPlus className="h-5 w-5" />
          {profile ? `Принять приглашение` : "Зарегистрироваться"}
        </button>

        {/* Already have account */}
        <button onClick={handleJoin}
          className="mt-4 text-white/60 text-sm hover:text-white/90 transition-colors underline underline-offset-2">
          Уже есть аккаунт? Войти
        </button>

        {/* Bottom branding */}
        <p className="mt-10 text-white/30 text-xs text-center">
          SaryKol City · Объединяем людей Памира
        </p>
      </div>
    </div>
  );
}
