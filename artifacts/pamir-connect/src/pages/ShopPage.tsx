import { useState } from "react";
import { ShoppingBag, CheckCircle2, Loader2, ChevronDown } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

const CATEGORIES = [
  "Продукты питания",
  "Одежда и аксессуары",
  "Электроника и техника",
  "Мебель и интерьер",
  "Красота и здоровье",
  "Услуги и ремонт",
  "Транспорт и авто",
  "Животные",
  "Недвижимость",
  "Детские товары",
  "Спорт и отдых",
  "Другое",
];

export default function ShopPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    productName: "",
    category: "",
    description: "",
    price: "",
    contactPhone: user?.phone || "",
    contactName: user?.name || "",
    city: user?.city || "",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const set = (field: string, val: string) =>
    setForm((f) => ({ ...f, [field]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.productName.trim() || !form.category || !form.description.trim()) {
      setError("Пожалуйста, заполните все обязательные поля");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.shop.apply(form);
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || "Ошибка отправки заявки");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-5">
          <CheckCircle2 className="h-10 w-10 text-primary" />
        </div>
        <h2 className="font-display text-2xl font-bold text-foreground mb-2">Заявка принята!</h2>
        <p className="text-muted-foreground text-sm max-w-xs leading-relaxed mb-6">
          Ваша заявка отправлена администратору. Мы свяжемся с вами для подтверждения размещения.
        </p>
        <div className="rounded-2xl border border-border bg-card p-4 text-left w-full max-w-xs">
          <p className="text-xs text-muted-foreground mb-1">Контакт для связи</p>
          <p className="font-semibold text-sm">Mukhammad-Ali</p>
          <p className="text-sm text-muted-foreground">+992 007 669 480</p>
        </div>
        <button
          onClick={() => {
            setSubmitted(false);
            setForm({
              productName: "",
              category: "",
              description: "",
              price: "",
              contactPhone: user?.phone || "",
              contactName: user?.name || "",
              city: user?.city || "",
            });
          }}
          className="mt-5 rounded-xl border border-border px-6 py-2.5 text-sm font-medium text-muted-foreground hover:bg-secondary transition-colors"
        >
          Подать ещё одну заявку
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 pt-5 pb-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-2xl bg-primary flex items-center justify-center flex-shrink-0">
          <ShoppingBag className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold text-foreground">Sarykol Shop</h1>
          <p className="text-xs text-muted-foreground">Реклама и объявления в сообществе</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 mb-5">
        <p className="text-sm text-muted-foreground leading-relaxed">
          Хотите продать товар или прорекламировать услугу? Заполните заявку — администратор
          <span className="font-semibold text-foreground"> Mukhammad-Ali </span>
          рассмотрит её и свяжется с вами.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
          <h2 className="font-display font-semibold text-sm text-foreground">О товаре / услуге</h2>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">
              Название <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              value={form.productName}
              onChange={(e) => set("productName", e.target.value)}
              placeholder="Например: Домашний мёд, Ремонт телефонов..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">
              Категория <span className="text-destructive">*</span>
            </label>
            <div className="relative">
              <select
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-primary/30 pr-8"
              >
                <option value="">Выберите категорию</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">
              Описание <span className="text-destructive">*</span>
            </label>
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Расскажите подробнее о товаре или услуге..."
              rows={4}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">
              Цена (необязательно)
            </label>
            <input
              type="text"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              placeholder="Например: 500 сомони, Договорная..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 space-y-4">
          <h2 className="font-display font-semibold text-sm text-foreground">Контактные данные</h2>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Ваше имя</label>
            <input
              type="text"
              value={form.contactName}
              onChange={(e) => set("contactName", e.target.value)}
              placeholder="Как к вам обращаться?"
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Номер телефона</label>
            <input
              type="tel"
              value={form.contactPhone}
              onChange={(e) => set("contactPhone", e.target.value)}
              placeholder="+992..."
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Город / район</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => set("city", e.target.value)}
              placeholder="Откуда вы?"
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-primary py-3.5 font-display font-semibold text-primary-foreground disabled:opacity-60 flex items-center justify-center gap-2 text-sm"
        >
          {loading ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Отправка...</>
          ) : (
            <><ShoppingBag className="h-4 w-4" /> Отправить заявку</>
          )}
        </button>

        <p className="text-center text-xs text-muted-foreground">
          Заявка будет рассмотрена в течение 24 часов
        </p>
      </form>
    </div>
  );
}
