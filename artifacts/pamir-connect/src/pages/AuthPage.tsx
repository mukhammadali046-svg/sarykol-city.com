import { useState, useRef, useEffect } from "react";
import { Loader2, Mountain, Phone, Mail, ArrowLeft, CheckCircle2, Send, Users, ShieldCheck, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";

type AuthMethod = "phone" | "email";
type PhoneStep = "enterPhone" | "enterCode";
type EmailMode = "login" | "register";

const COUNTRY_CODES = [
  { code: "+992", flag: "🇹🇯", name: "Таджикистан" },
  { code: "+996", flag: "🇰🇬", name: "Кыргызстан" },
  { code: "+7", flag: "🇷🇺", name: "Россия" },
  { code: "+7", flag: "🇰🇿", name: "Казахстан" },
  { code: "+380", flag: "🇺🇦", name: "Украина" },
  { code: "+49", flag: "🇩🇪", name: "Германия" },
];

const PhoneLogin = () => {
  const { signInWithPhone } = useAuth();
  const [step, setStep] = useState<PhoneStep>("enterPhone");
  const [countryCode, setCountryCode] = useState("+992");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [fullPhone, setFullPhone] = useState("");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [name, setName] = useState("");
  const [isNew, setIsNew] = useState(false);
  const [demoCode, setDemoCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const codeRefs = useRef<(HTMLInputElement | null)[]>([]);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber.trim()) { setError("Введите номер телефона"); return; }
    const full = countryCode + phoneNumber.replace(/\D/g, "");
    setLoading(true);
    setError("");
    try {
      const res = await api.auth.phoneRequest(full);
      setFullPhone(full);
      setIsNew(res.isNew);
      setDemoCode(res.code);
      setStep("enterCode");
    } catch (err: any) {
      setError(err.message || "Ошибка отправки кода");
    } finally {
      setLoading(false);
    }
  };

  const handleCodeInput = (idx: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const newCode = [...code];
    newCode[idx] = val.slice(-1);
    setCode(newCode);
    setError("");
    if (val && idx < 5) codeRefs.current[idx + 1]?.focus();
    if (newCode.every(c => c !== "") && !val.includes(" ")) {
      verifyCode(newCode.join(""));
    }
  };

  const handleCodeKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !code[idx] && idx > 0) {
      codeRefs.current[idx - 1]?.focus();
    }
  };

  const verifyCode = async (codeStr: string) => {
    if (isNew && !name.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await api.auth.phoneVerify({ phone: fullPhone, code: codeStr, name: name.trim() || undefined });
      signInWithPhone(res.token, res.user);
    } catch (err: any) {
      setError(err.message || "Неверный код");
      setCode(["", "", "", "", "", ""]);
      codeRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const codeStr = code.join("");
    if (codeStr.length < 6) { setError("Введите 6-значный код"); return; }
    await verifyCode(codeStr);
  };

  useEffect(() => {
    if (step === "enterCode") {
      setTimeout(() => codeRefs.current[0]?.focus(), 100);
    }
  }, [step]);

  if (step === "enterPhone") {
    return (
      <form onSubmit={handleRequestCode} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <div>
          <label className="block text-xs font-semibold text-foreground/70 mb-2">Номер телефона</label>
          <div className="flex gap-2">
            <div className="relative">
              <select
                value={countryCode}
                onChange={e => setCountryCode(e.target.value)}
                className="appearance-none rounded-2xl border-2 border-primary/30 bg-white pl-3 pr-7 py-3 text-sm font-semibold text-foreground focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
              >
                {COUNTRY_CODES.map(c => (
                  <option key={c.code + c.name} value={c.code}>{c.flag} {c.code}</option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">▾</span>
            </div>
            <input
              type="tel"
              value={phoneNumber}
              onChange={e => { setPhoneNumber(e.target.value); setError(""); }}
              placeholder="900 12 34 56"
              autoComplete="tel"
              inputMode="tel"
              className="flex-1 rounded-2xl border-2 border-border bg-white px-4 py-3 text-base font-medium text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1.5 ml-1">Формат: +992 XXX XX XX XX</p>
        </div>

        {error && <div className="rounded-xl bg-destructive/10 px-3 py-2.5 text-xs text-destructive font-medium animate-in fade-in">{error}</div>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-gradient-to-r from-primary to-teal-500 py-4 font-display text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 disabled:opacity-60 flex items-center justify-center gap-2 hover:shadow-xl hover:shadow-primary/40 active:scale-[0.98] transition-all"
        >
          {loading ? <><Loader2 className="h-5 w-5 animate-spin" /> Отправляю...</> : <>Начать сейчас <Sparkles className="h-4 w-4" /></>}
        </button>

        <p className="text-center text-[11px] text-muted-foreground leading-relaxed flex items-center justify-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          Без спама. Мы отправим только код подтверждения
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={handleVerifySubmit} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <button
        type="button"
        onClick={() => { setStep("enterPhone"); setCode(["", "", "", "", "", ""]); setError(""); }}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Изменить номер
      </button>

      <div className="text-center py-1">
        <p className="text-sm font-semibold text-foreground">{fullPhone}</p>
        <p className="text-xs text-muted-foreground mt-0.5">Введите код подтверждения</p>
      </div>

      {demoCode && (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 px-4 py-3 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-amber-600 flex-shrink-0" />
          <div>
            <p className="text-xs font-semibold text-amber-800">Ваш код подтверждения:</p>
            <p className="text-2xl font-mono font-bold text-amber-700 tracking-widest">{demoCode}</p>
          </div>
        </div>
      )}

      {isNew && (
        <div>
          <label className="block text-xs font-semibold text-foreground/70 mb-1.5">Ваше имя *</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Как вас зовут?"
            autoComplete="name"
            className="w-full rounded-2xl border-2 border-border bg-white px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all"
          />
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-foreground/70 mb-2">Код из 6 цифр</label>
        <div className="flex gap-2 justify-center">
          {code.map((digit, idx) => (
            <input
              key={idx}
              ref={el => { codeRefs.current[idx] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={e => handleCodeInput(idx, e.target.value)}
              onKeyDown={e => handleCodeKeyDown(idx, e)}
              className="h-13 w-11 rounded-xl border-2 border-border bg-white text-center text-xl font-bold text-foreground focus:outline-none focus:ring-4 focus:ring-primary/20 focus:border-primary transition-all"
            />
          ))}
        </div>
      </div>

      {error && <div className="rounded-xl bg-destructive/10 px-3 py-2.5 text-xs text-destructive font-medium">{error}</div>}

      <button
        type="submit"
        disabled={loading || code.some(c => !c) || (isNew && !name.trim())}
        className="w-full rounded-2xl bg-gradient-to-r from-primary to-teal-500 py-4 font-display text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 disabled:opacity-60 flex items-center justify-center gap-2 hover:shadow-xl active:scale-[0.98] transition-all"
      >
        {loading ? <><Loader2 className="h-5 w-5 animate-spin" /> Вход...</> : "Подтвердить"}
      </button>

      <p className="text-center text-xs text-muted-foreground">
        Не получили код?{" "}
        <button type="button" onClick={() => handleRequestCode({ preventDefault: () => {} } as any)} className="text-primary font-semibold hover:underline">
          Отправить снова
        </button>
      </p>
    </form>
  );
};

const EmailLogin = () => {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<EmailMode>("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ email: "", password: "", name: "", city: "", bio: "" });

  const update = (field: string, value: string) => { setForm(f => ({ ...f, [field]: value })); setError(""); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) { setError("Введите email и пароль"); return; }
    if (mode === "register" && !form.name) { setError("Введите ваше имя"); return; }
    if (mode === "register" && form.password.length < 6) { setError("Пароль минимум 6 символов"); return; }
    setLoading(true);
    setError("");
    try {
      if (mode === "login") {
        await signIn(form.email.trim(), form.password);
      } else {
        await signUp({ email: form.email.trim(), password: form.password, name: form.name.trim(), city: form.city.trim() || undefined, bio: form.bio.trim() || undefined });
      }
    } catch (err: any) {
      setError(err.message || "Произошла ошибка");
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full rounded-2xl border-2 border-border bg-white px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all";

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex rounded-2xl bg-secondary/60 p-1">
        <button onClick={() => { setMode("login"); setError(""); }} className={`flex-1 rounded-xl py-2 text-sm font-semibold transition-all ${mode === "login" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground"}`}>Войти</button>
        <button onClick={() => { setMode("register"); setError(""); }} className={`flex-1 rounded-xl py-2 text-sm font-semibold transition-all ${mode === "register" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground"}`}>Регистрация</button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === "register" && (
          <div>
            <label className="block text-xs font-semibold text-foreground/70 mb-1.5">Полное имя *</label>
            <input value={form.name} onChange={e => update("name", e.target.value)} placeholder="Ваше имя" className={inputCls} />
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-foreground/70 mb-1.5">Email *</label>
          <input type="email" value={form.email} onChange={e => update("email", e.target.value)} placeholder="email@example.com" autoComplete="email" className={inputCls} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-foreground/70 mb-1.5">Пароль *</label>
          <input type="password" value={form.password} onChange={e => update("password", e.target.value)} placeholder={mode === "register" ? "Минимум 6 символов" : "••••••••"} autoComplete={mode === "login" ? "current-password" : "new-password"} className={inputCls} />
        </div>
        {mode === "register" && (
          <div>
            <label className="block text-xs font-semibold text-foreground/70 mb-1.5">Город</label>
            <input value={form.city} onChange={e => update("city", e.target.value)} placeholder="Ваш город" className={inputCls} />
          </div>
        )}
        {error && <div className="rounded-xl bg-destructive/10 px-3 py-2.5 text-xs text-destructive font-medium">{error}</div>}
        <button type="submit" disabled={loading} className="w-full rounded-2xl bg-gradient-to-r from-primary to-teal-500 py-4 font-display text-base font-bold text-primary-foreground shadow-lg shadow-primary/30 disabled:opacity-60 flex items-center justify-center gap-2 hover:shadow-xl active:scale-[0.98] transition-all">
          {loading ? <><Loader2 className="h-5 w-5 animate-spin" />{mode === "login" ? "Вход..." : "Создание..."}</> : (mode === "login" ? "Войти" : "Создать аккаунт")}
        </button>
      </form>
    </div>
  );
};

const AuthPage = () => {
  const [method, setMethod] = useState<AuthMethod>("phone");
  const [inviter, setInviter] = useState<any>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteId = params.get("invite");
    if (inviteId) {
      fetch(`/api/invite/${inviteId}`)
        .then(r => r.ok ? r.json() : null)
        .then(data => { if (data?.name) setInviter(data); })
        .catch(() => {});
    }
  }, []);

  const handleTelegram = () => {
    window.open("https://t.me/sarykol_city_bot", "_blank");
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-b from-emerald-50 via-teal-50/50 to-white flex items-center justify-center p-4">
      <div className="pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-teal-300/20 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-0 h-40 w-40 rounded-full bg-amber-200/30 blur-2xl" />

      <div className="relative w-full max-w-sm">
        {inviter && (
          <div className="mb-4 rounded-2xl border border-primary/20 bg-white/80 backdrop-blur px-4 py-3 flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
            <img
              src={inviter.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${inviter.name}`}
              alt={inviter.name}
              className="h-10 w-10 rounded-full bg-muted object-cover flex-shrink-0"
            />
            <div>
              <p className="text-xs text-muted-foreground">Вас приглашает</p>
              <p className="font-display font-bold text-sm text-foreground">{inviter.name}</p>
              {inviter.city && <p className="text-xs text-muted-foreground">{inviter.city}</p>}
            </div>
          </div>
        )}

        <div className="text-center mb-5 animate-in fade-in slide-in-from-top-3 duration-500">
          <div className="relative mx-auto mb-3 h-20 w-20">
            <div className="absolute inset-0 rounded-3xl bg-primary/30 blur-xl animate-pulse" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-teal-600 shadow-xl shadow-primary/40 hover:scale-105 transition-transform duration-300">
              <Mountain className="h-10 w-10 text-white" strokeWidth={2.5} />
            </div>
          </div>
          <h1 className="font-display text-3xl font-extrabold bg-gradient-to-r from-primary to-teal-600 bg-clip-text text-transparent">SaryKol City</h1>
          <p className="text-sm text-muted-foreground mt-1.5 px-4 leading-snug">
            {inviter ? `Присоединяйтесь к ${inviter.name}!` : "Локальная социальная сеть для людей, бизнеса и возможностей"}
          </p>

          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur border border-primary/20 px-3 py-1 shadow-sm">
            <Users className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-semibold text-foreground">Уже 1000+ пользователей</span>
          </div>
        </div>

        <div className="rounded-3xl border border-white bg-white/90 backdrop-blur-md p-5 shadow-2xl shadow-primary/10">
          <div className="flex rounded-2xl bg-secondary/60 p-1 mb-5">
            <button
              onClick={() => setMethod("phone")}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${method === "phone" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Phone className="h-4 w-4" /> Телефон
            </button>
            <button
              onClick={() => setMethod("email")}
              className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${method === "email" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Mail className="h-4 w-4" /> Email
            </button>
          </div>

          {method === "phone" ? <PhoneLogin /> : <EmailLogin />}

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">или</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTelegram}
            className="w-full rounded-2xl border-2 border-[#229ED9]/30 bg-[#229ED9]/5 hover:bg-[#229ED9]/10 py-3 font-semibold text-sm text-[#1a7eb0] flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <Send className="h-4 w-4" />
            Войти через Telegram
          </button>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-5 px-4 leading-relaxed">
          Объединяем людей, сервисы и жизнь города
        </p>
        <p className="text-center text-[10px] text-muted-foreground/70 mt-1.5">
          Создатель платформы · <span className="font-semibold text-foreground/70">Таштанбеков Мухаммад-Али</span>
        </p>
      </div>
    </div>
  );
};

export default AuthPage;
