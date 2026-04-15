import { useState, useEffect, useRef } from "react";
import {
  ShoppingBag, Plus, Search, X, Loader2, ChevronDown,
  Store, CheckCircle2, Clock, XCircle, Trash2, Phone,
  MapPin, Tag, Users, AlertCircle, ImageIcon,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

const CATEGORIES = [
  "Все", "Продукты питания", "Одежда и аксессуары", "Электроника",
  "Мебель и интерьер", "Красота и здоровье", "Услуги и ремонт",
  "Транспорт и авто", "Животные", "Недвижимость", "Детские товары",
  "Спорт и отдых", "Другое",
];
const ADMIN_PHONE = "+992007669480";

/* ────────────────────────────────────────────────────
   SELLER APPLICATION MODAL
──────────────────────────────────────────────────── */
function SellerApplyModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: (s: any) => void }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ businessName: "", category: "", description: "", phone: "", city: user?.city || "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.businessName || !form.category || !form.description) {
      setError("Заполните все обязательные поля"); return;
    }
    setLoading(true); setError("");
    try {
      const res = await api.shop.applyAsSeller(form);
      onSuccess(res);
    } catch (err: any) { setError(err.message || "Ошибка отправки"); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 px-0">
      <div className="w-full max-w-lg rounded-t-3xl bg-card p-5 pb-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-bold">Стать продавцом</h2>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-secondary"><X className="h-5 w-5" /></button>
        </div>
        <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
          Заполните заявку. Администратор рассмотрит её и вы получите уведомление.
        </p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Название магазина / бизнеса <span className="text-destructive">*</span></label>
            <input type="text" value={form.businessName} onChange={e => set("businessName", e.target.value)}
              placeholder="Например: Ферма Алишера, Ателье Нилуфар..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Категория <span className="text-destructive">*</span></label>
            <div className="relative">
              <select value={form.category} onChange={e => set("category", e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-primary/30 pr-8">
                <option value="">Выберите категорию</option>
                {CATEGORIES.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Описание <span className="text-destructive">*</span></label>
            <textarea value={form.description} onChange={e => set("description", e.target.value)}
              placeholder="Что вы продаёте? Расскажите о себе..."
              rows={3} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Телефон</label>
              <input type="tel" value={form.phone} onChange={e => set("phone", e.target.value)}
                placeholder="+992..."
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Город</label>
              <input type="text" value={form.city} onChange={e => set("city", e.target.value)}
                placeholder="Ваш город"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          </div>
          {error && <div className="rounded-xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full rounded-xl bg-primary py-3 font-display font-semibold text-primary-foreground disabled:opacity-60 flex items-center justify-center gap-2 text-sm">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Отправка...</> : <><Store className="h-4 w-4" /> Отправить заявку</>}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────
   ADD LISTING MODAL
──────────────────────────────────────────────────── */
function AddListingModal({ sellerCategory, onClose, onSuccess }: { sellerCategory: string; onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ title: "", description: "", price: "", category: sellerCategory || "", mediaUrl: "" });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleFile = (f: File) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.category) { setError("Заполните обязательные поля"); return; }
    setLoading(true); setError("");
    try {
      let mediaUrl = form.mediaUrl;
      if (file) {
        const up = await api.upload(file);
        mediaUrl = up.url;
      }
      await api.shop.addListing({ ...form, mediaUrl: mediaUrl || null });
      onSuccess();
    } catch (err: any) { setError(err.message || "Ошибка"); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50">
      <div className="w-full max-w-lg rounded-t-3xl bg-card p-5 pb-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-bold">Добавить объявление</h2>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-secondary"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Фото</label>
            <input ref={fileRef} type="file" accept="image/*" className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
            {preview ? (
              <div className="relative rounded-xl overflow-hidden">
                <img src={preview} alt="" className="w-full h-40 object-cover" />
                <button type="button" onClick={() => { setFile(null); setPreview(""); }}
                  className="absolute top-2 right-2 rounded-full bg-black/50 p-1"><X className="h-4 w-4 text-white" /></button>
              </div>
            ) : (
              <button type="button" onClick={() => fileRef.current?.click()}
                className="w-full h-32 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/40 hover:bg-primary/5 transition-colors">
                <ImageIcon className="h-6 w-6" />
                <span className="text-xs">Добавить фото</span>
              </button>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Название <span className="text-destructive">*</span></label>
            <input type="text" value={form.title} onChange={e => set("title", e.target.value)}
              placeholder="Название товара или услуги"
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Категория <span className="text-destructive">*</span></label>
            <div className="relative">
              <select value={form.category} onChange={e => set("category", e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-primary/30 pr-8">
                <option value="">Выберите категорию</option>
                {CATEGORIES.slice(1).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Описание <span className="text-destructive">*</span></label>
            <textarea value={form.description} onChange={e => set("description", e.target.value)}
              placeholder="Опишите товар подробнее..."
              rows={3} className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Цена</label>
            <input type="text" value={form.price} onChange={e => set("price", e.target.value)}
              placeholder="Например: 150 сомони, Договорная..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          {error && <div className="rounded-xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full rounded-xl bg-primary py-3 font-display font-semibold text-primary-foreground disabled:opacity-60 flex items-center justify-center gap-2 text-sm">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Публикация...</> : <><Plus className="h-4 w-4" /> Опубликовать</>}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────
   LISTING CARD
──────────────────────────────────────────────────── */
function ListingCard({ listing, isOwner, onDelete }: { listing: any; isOwner: boolean; onDelete: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const handleDelete = async () => {
    if (!confirm("Удалить объявление?")) return;
    setDeleting(true);
    try { await api.shop.deleteListing(listing.id); onDelete(); } catch {}
    finally { setDeleting(false); }
  };

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {listing.mediaUrl && (
        <img src={listing.mediaUrl} alt={listing.title} className="w-full h-44 object-cover" />
      )}
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-semibold text-sm text-foreground leading-tight">{listing.title}</h3>
            {listing.price && (
              <p className="text-primary font-bold text-base mt-0.5">{listing.price}</p>
            )}
          </div>
          {isOwner && (
            <button onClick={handleDelete} disabled={deleting}
              className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex-shrink-0 transition-colors">
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            </button>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">{listing.description}</p>
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          <div className="flex items-center gap-2">
            <img
              src={listing.ownerAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${listing.ownerName}`}
              alt={listing.ownerName} className="h-6 w-6 rounded-full object-cover bg-muted" />
            <span className="text-xs font-medium text-foreground">{listing.businessName}</span>
            {listing.sellerCity && (
              <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                <MapPin className="h-3 w-3" />{listing.sellerCity}
              </span>
            )}
          </div>
          {listing.sellerPhone && (
            <a href={`tel:${listing.sellerPhone}`}
              className="flex items-center gap-1 text-xs text-primary font-medium">
              <Phone className="h-3 w-3" /> Позвонить
            </a>
          )}
        </div>
        <div className="mt-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
            <Tag className="h-2.5 w-2.5" />{listing.category}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────
   ADMIN PANEL
──────────────────────────────────────────────────── */
function AdminPanel() {
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);

  useEffect(() => {
    api.shop.adminSellers().then(setSellers).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handle = async (id: string, action: "approve" | "reject") => {
    setActing(id);
    try {
      const updated = await api.shop.adminAction(id, action);
      setSellers(s => s.map(x => x.id === id ? { ...x, status: updated.status } : x));
    } catch {}
    finally { setActing(null); }
  };

  const pending = sellers.filter(s => s.status === "pending");
  const rest = sellers.filter(s => s.status !== "pending");

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4">
      {pending.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> Ожидают подтверждения ({pending.length})
          </p>
          <div className="space-y-3">
            {pending.map(s => (
              <div key={s.id} className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <img src={s.userAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.userName}`}
                    alt={s.userName} className="h-10 w-10 rounded-full object-cover bg-muted flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-foreground">{s.businessName}</p>
                    <p className="text-xs text-muted-foreground">от {s.userName} · {s.category}</p>
                    {s.city && <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5"><MapPin className="h-3 w-3" />{s.city}</p>}
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{s.description}</p>
                    {s.phone && <p className="text-xs text-primary mt-1 flex items-center gap-1"><Phone className="h-3 w-3" />{s.phone}</p>}
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => handle(s.id, "approve")} disabled={acting === s.id}
                    className="flex-1 rounded-xl bg-primary py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60 flex items-center justify-center gap-1.5">
                    {acting === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} Одобрить
                  </button>
                  <button onClick={() => handle(s.id, "reject")} disabled={acting === s.id}
                    className="flex-1 rounded-xl bg-destructive/10 py-2 text-sm font-semibold text-destructive disabled:opacity-60 flex items-center justify-center gap-1.5">
                    <XCircle className="h-3.5 w-3.5" /> Отклонить
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {rest.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Обработанные заявки</p>
          <div className="space-y-2">
            {rest.map(s => (
              <div key={s.id} className="rounded-xl border border-border bg-card p-3 flex items-center gap-3">
                <img src={s.userAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.userName}`}
                  alt={s.userName} className="h-8 w-8 rounded-full object-cover bg-muted flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-foreground">{s.businessName}</p>
                  <p className="text-xs text-muted-foreground">{s.userName} · {s.category}</p>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${s.status === "approved" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  {s.status === "approved" ? "Одобрен" : "Отклонён"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {sellers.length === 0 && (
        <div className="text-center py-12">
          <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Заявок пока нет</p>
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────
   MAIN PAGE
──────────────────────────────────────────────────── */
export default function ShopPage() {
  const { user } = useAuth();
  const isAdmin = (user as any)?.phone === ADMIN_PHONE;

  const [tab, setTab] = useState<"listings" | "mine" | "admin">("listings");
  const [listings, setListings] = useState<any[]>([]);
  const [myListings, setMyListings] = useState<any[]>([]);
  const [seller, setSeller] = useState<any>(undefined);
  const [loadingMain, setLoadingMain] = useState(true);
  const [category, setCategory] = useState("Все");
  const [search, setSearch] = useState("");
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  const loadData = async () => {
    setLoadingMain(true);
    try {
      const [list, sellerData] = await Promise.all([
        api.shop.listings(),
        api.shop.sellerMe().catch(() => null),
      ]);
      setListings(list);
      setSeller(sellerData);
      if (sellerData?.status === "approved") {
        const mine = await api.shop.myListings();
        setMyListings(mine);
      }
    } catch {}
    finally { setLoadingMain(false); }
  };

  useEffect(() => { loadData(); }, []);

  const filtered = listings.filter(l => {
    const matchCat = category === "Все" || l.category === category;
    const matchSearch = !search || l.title.toLowerCase().includes(search.toLowerCase()) || l.businessName.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const isApprovedSeller = seller?.status === "approved";
  const isPendingSeller = seller?.status === "pending";
  const isRejectedSeller = seller?.status === "rejected";

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <ShoppingBag className="h-4.5 w-4.5 text-primary-foreground" style={{ height: 18, width: 18 }} />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-foreground leading-tight">Sarykol Shop</h1>
            <p className="text-[10px] text-muted-foreground">Маркетплейс сообщества</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isApprovedSeller && (
            <button onClick={() => { setTab("mine"); setShowAddModal(true); }}
              className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">
              <Plus className="h-3.5 w-3.5" /> Добавить
            </button>
          )}
          {!seller && !loadingMain && (
            <button onClick={() => setShowApplyModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-primary text-primary px-3 py-2 text-xs font-semibold hover:bg-primary/5 transition-colors">
              <Store className="h-3.5 w-3.5" /> Стать продавцом
            </button>
          )}
          {isAdmin && (
            <button onClick={() => setTab("admin")}
              className={`rounded-xl px-3 py-2 text-xs font-semibold border transition-colors ${tab === "admin" ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:bg-secondary"}`}>
              Заявки
            </button>
          )}
        </div>
      </div>

      {/* Seller status banner */}
      {isPendingSeller && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-3 mb-4">
          <Clock className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Заявка на рассмотрении</p>
            <p className="text-xs text-amber-700 mt-0.5">«{seller.businessName}» — ожидайте подтверждения от администратора.</p>
          </div>
        </div>
      )}
      {isRejectedSeller && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-3 mb-4">
          <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-800">Заявка отклонена</p>
            <p className="text-xs text-red-700 mt-0.5">Свяжитесь с администратором: {ADMIN_PHONE}</p>
          </div>
        </div>
      )}
      {isApprovedSeller && (
        <div className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 flex items-start gap-3 mb-4">
          <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-green-800">{seller.businessName} — активный продавец</p>
            <p className="text-xs text-green-700 mt-0.5">Нажмите «Добавить» чтобы разместить новое объявление.</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-secondary rounded-xl p-1">
        <button onClick={() => setTab("listings")}
          className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${tab === "listings" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>
          Объявления
        </button>
        {isApprovedSeller && (
          <button onClick={() => setTab("mine")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${tab === "mine" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>
            Мои товары
          </button>
        )}
        {isAdmin && (
          <button onClick={() => setTab("admin")}
            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${tab === "admin" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"}`}>
            Управление
          </button>
        )}
      </div>

      {/* Admin tab */}
      {tab === "admin" && isAdmin && <AdminPanel />}

      {/* My listings tab */}
      {tab === "mine" && isApprovedSeller && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-foreground">Мои объявления ({myListings.length})</p>
            <button onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
              <Plus className="h-3.5 w-3.5" /> Добавить
            </button>
          </div>
          {myListings.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingBag className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">У вас пока нет объявлений</p>
              <button onClick={() => setShowAddModal(true)}
                className="mt-3 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                Добавить первое
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {myListings.map(l => (
                <ListingCard key={l.id} listing={{ ...l, businessName: seller.businessName, sellerCity: seller.city, sellerPhone: seller.phone, ownerName: user?.name, ownerAvatar: (user as any)?.avatarUrl }}
                  isOwner onDelete={() => { setMyListings(ms => ms.filter(m => m.id !== l.id)); loadData(); }} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Listings tab */}
      {tab === "listings" && (
        <>
          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Поиск товаров и услуг..."
              className="w-full rounded-xl border border-border bg-background pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>

          {/* Category pills */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-none">
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setCategory(c)}
                className={`flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${category === c ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:bg-secondary/80"}`}>
                {c}
              </button>
            ))}
          </div>

          {/* Listings */}
          {loadingMain ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="font-display font-semibold text-foreground mb-1">
                {listings.length === 0 ? "Объявлений пока нет" : "Ничего не найдено"}
              </p>
              <p className="text-sm text-muted-foreground">
                {listings.length === 0
                  ? "Станьте первым продавцом в сообществе!"
                  : "Попробуйте изменить фильтры"}
              </p>
              {listings.length === 0 && !seller && (
                <button onClick={() => setShowApplyModal(true)}
                  className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
                  Стать продавцом
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(l => (
                <ListingCard key={l.id} listing={l}
                  isOwner={l.sellerUserId === user?.id}
                  onDelete={() => { setListings(ls => ls.filter(x => x.id !== l.id)); }} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {showApplyModal && (
        <SellerApplyModal
          onClose={() => setShowApplyModal(false)}
          onSuccess={(s) => { setSeller(s); setShowApplyModal(false); }}
        />
      )}
      {showAddModal && isApprovedSeller && (
        <AddListingModal
          sellerCategory={seller.category}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            setTab("mine");
            loadData();
          }}
        />
      )}
    </div>
  );
}
