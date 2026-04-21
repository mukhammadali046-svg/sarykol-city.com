import { useState, useEffect, useRef } from "react";
import { Plus, Car, MapPin, Calendar, Phone, Users, ArrowRight, X, Loader2, Camera, MessageCircle, Trash2, ShieldCheck, Clock, AlertCircle, CheckCircle2, FileText, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

const ADMIN_PHONE = "+992007669480";

function getAvatar(p: any) {
  return p?.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${p?.name || "driver"}`;
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

const CITIES = [
  "Москва", "Санкт-Петербург", "Хорог", "Мургаб", "Ишкашим", "Рушан", "Ванч",
  "Душанбе", "Худжанд", "Куляб", "Пенджикент", "Бишкек", "Алматы", "Ош",
];

interface RideFormData {
  fromCity: string; toCity: string; price: string; currency: string;
  departureDate: string; seatsAvailable: string;
  carMake: string; carModel: string; carNumber: string;
  carPhotoUrl: string; contactPhone: string; notes: string;
}

const CreateRideModal = ({ driverApp, onClose, onCreated }: { driverApp: any; onClose: () => void; onCreated: (r: any) => void }) => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<RideFormData>({
    fromCity: "", toCity: "", price: "", currency: "TJS",
    departureDate: "", seatsAvailable: "3",
    carMake: driverApp?.carMake || "", carModel: driverApp?.carModel || "", carNumber: driverApp?.carNumber || "",
    carPhotoUrl: driverApp?.carPhotoUrl || "", contactPhone: driverApp?.phone || "", notes: "",
  });

  const set = (field: keyof RideFormData, value: string) => setForm(f => ({ ...f, [field]: value }));

  const handlePhotoUpload = async (file: File) => {
    setUploading(true);
    try {
      const { url } = await api.upload(file);
      set("carPhotoUrl", url);
    } catch {
      setError("Ошибка загрузки фото");
    } finally { setUploading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fromCity || !form.toCity || !form.price || !form.departureDate || !form.carMake || !form.carNumber || !form.contactPhone) {
      setError("Заполните все обязательные поля"); return;
    }
    setLoading(true); setError("");
    try {
      const ride = await api.rides.create({
        driverId: user!.id,
        fromCity: form.fromCity, toCity: form.toCity,
        price: Number(form.price), currency: form.currency,
        departureDate: new Date(form.departureDate).toISOString(),
        seatsAvailable: Number(form.seatsAvailable) || 3,
        carMake: form.carMake, carModel: form.carModel, carNumber: form.carNumber,
        carPhotoUrl: form.carPhotoUrl || undefined,
        contactPhone: form.contactPhone, notes: form.notes,
      });
      onCreated(ride); onClose();
    } catch (err: any) {
      setError(err.message || "Ошибка создания маршрута");
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-t-3xl bg-card shadow-xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-card px-5 pt-4 pb-3 border-b border-border flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-foreground">Добавить маршрут</h2>
          <button onClick={onClose} className="text-muted-foreground"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Откуда *</label>
              <input list="cities-from" value={form.fromCity} onChange={e => set("fromCity", e.target.value)} placeholder="Город" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              <datalist id="cities-from">{CITIES.map(c => <option key={c} value={c} />)}</datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Куда *</label>
              <input list="cities-to" value={form.toCity} onChange={e => set("toCity", e.target.value)} placeholder="Город" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              <datalist id="cities-to">{CITIES.map(c => <option key={c} value={c} />)}</datalist>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Дата и время выезда *</label>
            <input type="datetime-local" value={form.departureDate} onChange={e => set("departureDate", e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Цена *</label>
              <div className="flex gap-2">
                <input type="number" value={form.price} onChange={e => set("price", e.target.value)} placeholder="500" className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                <select value={form.currency} onChange={e => set("currency", e.target.value)} className="rounded-lg border border-border bg-background px-2 py-2 text-sm">
                  <option value="TJS">сом.</option>
                  <option value="RUB">₽</option>
                  <option value="USD">$</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Мест</label>
              <select value={form.seatsAvailable} onChange={e => set("seatsAvailable", e.target.value)} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm">
                {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Марка *</label>
              <input value={form.carMake} onChange={e => set("carMake", e.target.value)} placeholder="Toyota" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">Модель</label>
              <input value={form.carModel} onChange={e => set("carModel", e.target.value)} placeholder="Camry" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Гос. номер *</label>
            <input value={form.carNumber} onChange={e => set("carNumber", e.target.value.toUpperCase())} placeholder="01 AA 123" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-mono uppercase" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Фото авто</label>
            {form.carPhotoUrl ? (
              <div className="relative inline-block w-full">
                <img src={form.carPhotoUrl} alt="Авто" className="h-24 w-full object-cover rounded-lg" />
                <button type="button" onClick={() => set("carPhotoUrl", "")} className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-white"><X className="h-3 w-3" /></button>
              </div>
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full rounded-lg border-2 border-dashed border-border py-6 text-sm text-muted-foreground hover:border-primary flex flex-col items-center gap-2">
                {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
                <span>{uploading ? "Загрузка..." : "Добавить фото"}</span>
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handlePhotoUpload(f); }} />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Телефон *</label>
            <input type="tel" value={form.contactPhone} onChange={e => set("contactPhone", e.target.value)} placeholder="+992 900 123 456" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">Примечание</label>
            <textarea value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Остановки, условия..." rows={2} className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm resize-none" />
          </div>
          {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          <button type="submit" disabled={loading || uploading} className="w-full rounded-2xl bg-gradient-to-r from-primary to-teal-500 py-3 font-display font-semibold text-primary-foreground disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg shadow-primary/30">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Публикация...</> : "Опубликовать маршрут"}
          </button>
        </form>
      </div>
    </div>
  );
};

interface DriverFormData {
  fullName: string; phone: string; city: string;
  carMake: string; carModel: string; carNumber: string;
  carYear: string; carColor: string;
  carPhotoUrl: string; licensePhotoUrl: string;
  experience: string; routes: string;
}

const DriverApplyModal = ({ existing, onClose, onSubmitted }: { existing: any; onClose: () => void; onSubmitted: (a: any) => void }) => {
  const { user } = useAuth();
  const carPhotoRef = useRef<HTMLInputElement>(null);
  const licenseRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<"car" | "license" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<DriverFormData>({
    fullName: existing?.fullName || user?.name || "",
    phone: existing?.phone || (user as any)?.phone || "",
    city: existing?.city || (user as any)?.city || "",
    carMake: existing?.carMake || "", carModel: existing?.carModel || "",
    carNumber: existing?.carNumber || "", carYear: existing?.carYear || "",
    carColor: existing?.carColor || "",
    carPhotoUrl: existing?.carPhotoUrl || "", licensePhotoUrl: existing?.licensePhotoUrl || "",
    experience: existing?.experience || "", routes: existing?.routes || "",
  });

  const set = (k: keyof DriverFormData, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleUpload = async (file: File, kind: "car" | "license") => {
    setUploading(kind);
    try {
      const { url } = await api.upload(file);
      set(kind === "car" ? "carPhotoUrl" : "licensePhotoUrl", url);
    } catch {
      setError("Ошибка загрузки фото");
    } finally { setUploading(null); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.phone || !form.carMake || !form.carNumber) {
      setError("Заполните: ФИО, телефон, марка авто, гос. номер"); return;
    }
    setLoading(true); setError("");
    try {
      const app = await api.drivers.apply(form);
      onSubmitted(app);
      onClose();
    } catch (err: any) {
      setError(err.message || "Ошибка отправки заявки");
    } finally { setLoading(false); }
  };

  const inputCls = "w-full rounded-xl border-2 border-border bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-t-3xl bg-card shadow-xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-card px-5 pt-4 pb-3 border-b border-border flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10"><Car className="h-4 w-4 text-primary" /></div>
            <h2 className="font-display font-bold text-base text-foreground">Стать водителем</h2>
          </div>
          <button onClick={onClose} className="text-muted-foreground"><X className="h-5 w-5" /></button>
        </div>

        <div className="px-5 pt-4">
          <div className="rounded-2xl bg-gradient-to-br from-primary/10 to-teal-100/50 border border-primary/20 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-foreground">Заявка на проверку</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">Заполните анкету. Администратор проверит данные и одобрит — после этого вы сможете добавлять маршруты.</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Личные данные</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-foreground/70 mb-1">ФИО *</label>
                <input value={form.fullName} onChange={e => set("fullName", e.target.value)} placeholder="Иванов Иван Иванович" className={inputCls} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground/70 mb-1">Телефон *</label>
                  <input type="tel" value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+992 900..." className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground/70 mb-1">Город</label>
                  <input value={form.city} onChange={e => set("city", e.target.value)} placeholder="Хорог" className={inputCls} />
                </div>
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Автомобиль</p>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground/70 mb-1">Марка *</label>
                  <input value={form.carMake} onChange={e => set("carMake", e.target.value)} placeholder="Toyota" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground/70 mb-1">Модель</label>
                  <input value={form.carModel} onChange={e => set("carModel", e.target.value)} placeholder="Land Cruiser" className={inputCls} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground/70 mb-1">Год</label>
                  <input value={form.carYear} onChange={e => set("carYear", e.target.value)} placeholder="2018" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground/70 mb-1">Цвет</label>
                  <input value={form.carColor} onChange={e => set("carColor", e.target.value)} placeholder="Белый" className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground/70 mb-1">Гос. номер *</label>
                <input value={form.carNumber} onChange={e => set("carNumber", e.target.value.toUpperCase())} placeholder="01 AA 123 АВ" className={`${inputCls} font-mono uppercase`} />
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Документы</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground/70 mb-1">Фото авто</label>
                {form.carPhotoUrl ? (
                  <div className="relative">
                    <img src={form.carPhotoUrl} alt="Авто" className="h-24 w-full object-cover rounded-xl border-2 border-border" />
                    <button type="button" onClick={() => set("carPhotoUrl", "")} className="absolute top-1 right-1 h-5 w-5 rounded-full bg-destructive text-white flex items-center justify-center"><X className="h-3 w-3" /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => carPhotoRef.current?.click()} className="w-full h-24 rounded-xl border-2 border-dashed border-border hover:border-primary flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary transition-all">
                    {uploading === "car" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
                    <span className="text-[11px]">{uploading === "car" ? "..." : "Загрузить"}</span>
                  </button>
                )}
                <input ref={carPhotoRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f, "car"); }} />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground/70 mb-1">Фото прав</label>
                {form.licensePhotoUrl ? (
                  <div className="relative">
                    <img src={form.licensePhotoUrl} alt="Права" className="h-24 w-full object-cover rounded-xl border-2 border-border" />
                    <button type="button" onClick={() => set("licensePhotoUrl", "")} className="absolute top-1 right-1 h-5 w-5 rounded-full bg-destructive text-white flex items-center justify-center"><X className="h-3 w-3" /></button>
                  </div>
                ) : (
                  <button type="button" onClick={() => licenseRef.current?.click()} className="w-full h-24 rounded-xl border-2 border-dashed border-border hover:border-primary flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-primary transition-all">
                    {uploading === "license" ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileText className="h-5 w-5" />}
                    <span className="text-[11px]">{uploading === "license" ? "..." : "Загрузить"}</span>
                  </button>
                )}
                <input ref={licenseRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f, "license"); }} />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground/70 mb-1">Опыт вождения</label>
            <input value={form.experience} onChange={e => set("experience", e.target.value)} placeholder="Например: 10 лет, опыт по горным дорогам" className={inputCls} />
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground/70 mb-1">Основные маршруты</label>
            <textarea value={form.routes} onChange={e => set("routes", e.target.value)} placeholder="Хорог — Душанбе, Хорог — Мургаб..." rows={2} className={`${inputCls} resize-none`} />
          </div>

          {error && <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-3 py-2.5 text-xs text-destructive font-medium flex items-start gap-2"><AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />{error}</div>}

          <button type="submit" disabled={loading || uploading !== null} className="w-full rounded-2xl bg-gradient-to-r from-primary to-teal-500 py-3.5 font-display font-bold text-primary-foreground disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg shadow-primary/30 active:scale-[0.98] transition-all">
            {loading ? <><Loader2 className="h-5 w-5 animate-spin" /> Отправка...</> : <><Sparkles className="h-4 w-4" /> Отправить заявку</>}
          </button>
          <p className="text-center text-[11px] text-muted-foreground">Администратор рассмотрит заявку в ближайшее время</p>
        </form>
      </div>
    </div>
  );
};

const DriverStatusCard = ({ app, onApply }: { app: any; onApply: () => void }) => {
  if (!app) {
    return (
      <div className="m-4 rounded-3xl bg-gradient-to-br from-primary via-teal-500 to-emerald-500 p-5 text-white shadow-xl shadow-primary/30 relative overflow-hidden">
        <div className="absolute -top-8 -right-8 h-32 w-32 rounded-full bg-white/10" />
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-white/10" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 backdrop-blur"><Car className="h-5 w-5" /></div>
            <div>
              <p className="font-display font-bold text-base">Стать водителем</p>
              <p className="text-xs text-white/80">Зарабатывайте на маршрутах</p>
            </div>
          </div>
          <p className="text-sm text-white/90 leading-relaxed mb-4">
            Подайте заявку с данными авто и документами. После одобрения вы сможете публиковать свои маршруты и принимать пассажиров.
          </p>
          <button onClick={onApply} className="w-full rounded-2xl bg-white text-primary font-display font-bold py-3 hover:bg-white/95 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-lg">
            <Sparkles className="h-4 w-4" /> Подать заявку
          </button>
        </div>
      </div>
    );
  }

  if (app.status === "pending") {
    return (
      <div className="m-4 rounded-3xl border-2 border-amber-200 bg-amber-50 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-200 flex-shrink-0"><Clock className="h-6 w-6 text-amber-700" /></div>
          <div className="flex-1">
            <p className="font-display font-bold text-amber-900">Заявка на рассмотрении</p>
            <p className="text-xs text-amber-800 mt-1 leading-relaxed">Администратор проверяет ваши данные. Обычно это занимает несколько часов.</p>
            <p className="text-[11px] text-amber-700/80 mt-2 font-mono">{app.carMake} {app.carNumber}</p>
          </div>
        </div>
      </div>
    );
  }

  if (app.status === "rejected") {
    return (
      <div className="m-4 rounded-3xl border-2 border-destructive/30 bg-destructive/5 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/20 flex-shrink-0"><AlertCircle className="h-6 w-6 text-destructive" /></div>
          <div className="flex-1">
            <p className="font-display font-bold text-destructive">Заявка отклонена</p>
            {app.rejectionReason && <p className="text-xs text-destructive/80 mt-1">Причина: {app.rejectionReason}</p>}
            <button onClick={onApply} className="mt-3 rounded-xl bg-destructive text-white px-4 py-2 text-xs font-semibold hover:opacity-90 active:scale-95 transition-all">
              Подать заново
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-4 mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 flex items-center gap-2">
      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
      <p className="text-xs font-semibold text-emerald-800">Вы одобрены как водитель — можете добавлять маршруты</p>
    </div>
  );
};

const AdminApplicationsModal = ({ onClose, onChanged }: { onClose: () => void; onChanged: () => void }) => {
  const [apps, setApps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.drivers.adminList(tab === "pending" ? "pending" : undefined);
      setApps(list);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [tab]);

  const handleAction = async (id: string, action: "approve" | "reject") => {
    let reason = "";
    if (action === "reject") {
      reason = window.prompt("Причина отказа (необязательно):") || "";
    }
    setBusy(id);
    try {
      await api.drivers.adminAction(id, action, reason);
      await load();
      onChanged();
    } catch (e: any) {
      alert(e.message || "Ошибка");
    } finally { setBusy(null); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-sm rounded-t-3xl bg-card shadow-xl max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 bg-card px-5 pt-4 pb-3 border-b border-border z-10">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <h2 className="font-display font-bold text-base">Заявки водителей</h2>
            </div>
            <button onClick={onClose} className="text-muted-foreground"><X className="h-5 w-5" /></button>
          </div>
          <div className="flex rounded-xl bg-secondary p-1">
            <button onClick={() => setTab("pending")} className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${tab === "pending" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>На проверке</button>
            <button onClick={() => setTab("all")} className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${tab === "all" ? "bg-card shadow-sm" : "text-muted-foreground"}`}>Все</button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : apps.length === 0 ? (
          <div className="text-center py-16 px-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mb-3"><Car className="h-7 w-7 text-primary" /></div>
            <p className="text-sm text-muted-foreground">{tab === "pending" ? "Нет заявок на проверку" : "Заявок пока нет"}</p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {apps.map((a) => (
              <div key={a.id} className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <img src={a.userAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${a.userName}`} alt="" className="h-10 w-10 rounded-full bg-muted object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="font-display font-bold text-sm truncate">{a.fullName}</p>
                    <p className="text-xs text-muted-foreground truncate">@{a.userName} · {a.city || "—"}</p>
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    a.status === "approved" ? "bg-emerald-100 text-emerald-700"
                    : a.status === "rejected" ? "bg-destructive/10 text-destructive"
                    : "bg-amber-100 text-amber-700"
                  }`}>{a.status === "approved" ? "Одобрен" : a.status === "rejected" ? "Отклонён" : "На проверке"}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-secondary px-2 py-1.5"><span className="text-muted-foreground">Авто:</span> <span className="font-semibold">{a.carMake} {a.carModel}</span></div>
                  <div className="rounded-lg bg-secondary px-2 py-1.5 font-mono"><span className="text-muted-foreground">№</span> <span className="font-semibold">{a.carNumber}</span></div>
                  {a.carYear && <div className="rounded-lg bg-secondary px-2 py-1.5"><span className="text-muted-foreground">Год:</span> {a.carYear}</div>}
                  {a.carColor && <div className="rounded-lg bg-secondary px-2 py-1.5"><span className="text-muted-foreground">Цвет:</span> {a.carColor}</div>}
                  <div className="col-span-2 rounded-lg bg-secondary px-2 py-1.5"><Phone className="inline h-3 w-3 mr-1" />{a.phone}</div>
                  {a.experience && <div className="col-span-2 rounded-lg bg-secondary px-2 py-1.5"><span className="text-muted-foreground">Опыт:</span> {a.experience}</div>}
                  {a.routes && <div className="col-span-2 rounded-lg bg-secondary px-2 py-1.5"><span className="text-muted-foreground">Маршруты:</span> {a.routes}</div>}
                </div>

                {(a.carPhotoUrl || a.licensePhotoUrl) && (
                  <div className="grid grid-cols-2 gap-2">
                    {a.carPhotoUrl && (
                      <a href={a.carPhotoUrl} target="_blank" rel="noopener" className="block">
                        <img src={a.carPhotoUrl} alt="Авто" className="h-24 w-full object-cover rounded-lg" />
                        <p className="text-[10px] text-center text-muted-foreground mt-1">Фото авто</p>
                      </a>
                    )}
                    {a.licensePhotoUrl && (
                      <a href={a.licensePhotoUrl} target="_blank" rel="noopener" className="block">
                        <img src={a.licensePhotoUrl} alt="Права" className="h-24 w-full object-cover rounded-lg" />
                        <p className="text-[10px] text-center text-muted-foreground mt-1">Водительские права</p>
                      </a>
                    )}
                  </div>
                )}

                {a.status === "pending" && (
                  <div className="flex gap-2 pt-1">
                    <button disabled={busy === a.id} onClick={() => handleAction(a.id, "reject")} className="flex-1 rounded-xl border border-destructive/30 bg-destructive/5 text-destructive py-2 text-xs font-semibold hover:bg-destructive/10 disabled:opacity-50">
                      Отклонить
                    </button>
                    <button disabled={busy === a.id} onClick={() => handleAction(a.id, "approve")} className="flex-1 rounded-xl bg-gradient-to-r from-primary to-teal-500 text-white py-2 text-xs font-bold shadow disabled:opacity-50 flex items-center justify-center gap-1">
                      {busy === a.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <><CheckCircle2 className="h-3 w-3" /> Одобрить</>}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const RideCard = ({ ride, isOwn, onCancel, onChat }: { ride: any; isOwn: boolean; onCancel?: (id: string) => void; onChat: (driverId: string) => void }) => {
  const isCancelled = ride.status === "cancelled";
  return (
    <div className={`rounded-2xl border bg-card overflow-hidden shadow-sm ${isCancelled ? "opacity-60 border-border" : "border-border"}`}>
      {ride.carPhotoUrl && <img src={ride.carPhotoUrl} alt={ride.carMake} className="h-36 w-full object-cover bg-muted" loading="lazy" />}
      <div className="p-4">
        {isCancelled && <span className="inline-block mb-2 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Отменён</span>}
        <div className="flex items-center gap-2 mb-3">
          <MapPin className="h-4 w-4 text-primary flex-shrink-0" />
          <span className="font-display font-bold text-sm text-foreground">{ride.fromCity}</span>
          <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <span className="font-display font-bold text-sm text-foreground">{ride.toCity}</span>
          <span className="ml-auto font-display font-bold text-base text-primary">
            {ride.price.toLocaleString("ru-RU")} {ride.currency === "RUB" ? "₽" : ride.currency === "TJS" ? "сом." : "$"}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 mb-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Calendar className="h-3.5 w-3.5" /><span>{formatDate(ride.departureDate)}</span></div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="h-3.5 w-3.5" /><span>{ride.seatsAvailable} мест</span></div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Car className="h-3.5 w-3.5" /><span>{ride.carMake} {ride.carModel}</span></div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono"><span className="rounded bg-secondary px-1.5 py-0.5">{ride.carNumber}</span></div>
        </div>
        {ride.notes && <p className="text-xs text-muted-foreground mb-3 bg-secondary rounded-lg px-3 py-2">{ride.notes}</p>}
        <div className="border-t border-border pt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img src={getAvatar(ride.driver)} alt={ride.driver?.name} className="h-8 w-8 rounded-full bg-muted object-cover flex-shrink-0" />
            <div className="min-w-0">
              <p className="font-display font-semibold text-xs text-foreground truncate flex items-center gap-1">
                {ride.driver?.name}
                <ShieldCheck className="h-3 w-3 text-emerald-500" />
              </p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" /><span>{ride.contactPhone}</span></div>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {isOwn && !isCancelled && onCancel && (
              <button onClick={() => onCancel(ride.id)} className="rounded-lg bg-destructive/10 px-2.5 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/20 flex items-center gap-1"><Trash2 className="h-3 w-3" /> Отменить</button>
            )}
            {!isOwn && !isCancelled && (
              <button onClick={() => onChat(ride.driver?.id)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90 flex items-center gap-1.5"><MessageCircle className="h-3.5 w-3.5" /> Написать</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const RidesPage = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [rides, setRides] = useState<any[]>([]);
  const [myRides, setMyRides] = useState<any[]>([]);
  const [driverApp, setDriverApp] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [showCreate, setShowCreate] = useState(false);
  const [showApply, setShowApply] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const [driverAppLoaded, setDriverAppLoaded] = useState(false);
  const isAdmin = (user as any)?.phone === ADMIN_PHONE;
  const isApproved = driverApp?.status === "approved";

  const loadAll = async () => {
    try {
      const [all, mine, app] = await Promise.all([
        api.rides.list({ status: "active" }),
        user ? api.rides.list({ driverId: user.id }) : Promise.resolve([]),
        user ? api.drivers.me().catch(() => null) : Promise.resolve(null),
      ]);
      setRides(all); setMyRides(mine); setDriverApp(app); setDriverAppLoaded(true);
      if (isAdmin) {
        try { const pending = await api.drivers.adminList("pending"); setPendingCount(pending.length); } catch {}
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadAll(); /* eslint-disable-next-line */ }, [user?.id]);

  const handleCreated = (ride: any) => {
    setMyRides(r => [ride, ...r]);
    setRides(r => [ride, ...r]);
    setTab("mine");
  };

  const handleCancel = async (rideId: string) => {
    if (!user) return;
    try {
      const updated = await api.rides.cancel(rideId, user.id);
      setMyRides(r => r.map(ride => ride.id === rideId ? updated : ride));
      setRides(r => r.filter(ride => ride.id !== rideId));
    } catch (e) { console.error(e); }
  };

  const handleChat = async (driverId: string) => {
    if (!user || !driverId) return;
    try {
      await api.threads.create({ user1Id: user.id, user2Id: driverId });
      navigate("/messages");
    } catch (e) { console.error(e); navigate("/messages"); }
  };

  const handleAddRoute = () => {
    if (!driverAppLoaded) return;
    if (!isApproved) { setShowApply(true); return; }
    setShowCreate(true);
  };

  const displayed = tab === "all" ? rides : myRides;

  return (
    <div className="mx-auto max-w-lg">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="font-display text-xl font-bold text-foreground">Такси</h1>
            <p className="text-xs text-muted-foreground">Маршруты от проверенных водителей</p>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <button onClick={() => setShowAdmin(true)} className="relative flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90">
                <ShieldCheck className="h-4 w-4" />
                {pendingCount > 0 && <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white px-1">{pendingCount}</span>}
              </button>
            )}
            <button onClick={handleAddRoute} className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-teal-500 px-3 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90">
              <Plus className="h-4 w-4" />
              {isApproved ? "Маршрут" : "Стать водителем"}
            </button>
          </div>
        </div>
        <div className="flex rounded-xl bg-secondary p-1">
          <button onClick={() => setTab("all")} className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition-all ${tab === "all" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>Все маршруты</button>
          <button onClick={() => setTab("mine")} className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition-all ${tab === "mine" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>Мои маршруты</button>
        </div>
      </header>

      {user && tab === "mine" && <DriverStatusCard app={driverApp} onApply={() => setShowApply(true)} />}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : displayed.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4"><Car className="h-8 w-8 text-primary" /></div>
          <h3 className="font-display font-semibold text-foreground">{tab === "all" ? "Маршрутов пока нет" : "У вас нет маршрутов"}</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {tab === "all" ? "Будьте первым водителем" : isApproved ? "Нажмите «Маршрут», чтобы добавить" : "Подайте заявку, чтобы стать водителем"}
          </p>
          {tab === "all" && (
            <button onClick={handleAddRoute} className="mt-4 rounded-xl bg-gradient-to-r from-primary to-teal-500 px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30">
              {isApproved ? "Добавить маршрут" : "Стать водителем"}
            </button>
          )}
        </div>
      ) : (
        <div className="p-4 space-y-4">
          {displayed.map(ride => (
            <RideCard key={ride.id} ride={ride} isOwn={ride.driver?.id === user?.id} onCancel={handleCancel} onChat={handleChat} />
          ))}
        </div>
      )}

      {showCreate && isApproved && <CreateRideModal driverApp={driverApp} onClose={() => setShowCreate(false)} onCreated={handleCreated} />}
      {showApply && <DriverApplyModal existing={driverApp} onClose={() => setShowApply(false)} onSubmitted={(a) => { setDriverApp(a); setTab("mine"); }} />}
      {showAdmin && isAdmin && <AdminApplicationsModal onClose={() => setShowAdmin(false)} onChanged={loadAll} />}
    </div>
  );
};

export default RidesPage;
