import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { api } from "../lib/api";
import { useAuth } from "@/contexts/AuthContext";

const ADMIN_PHONE = "+992007669480";

export default function WhatsAppSetupPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [status, setStatus] = useState<{ state: string; hasQR: boolean } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const isAdmin = user?.phone === ADMIN_PHONE;

  useEffect(() => {
    if (!user) return;
    if (!isAdmin) {
      navigate("/");
      return;
    }
    let cancelled = false;
    const tick = async () => {
      try {
        const s = await api.whatsapp.status();
        if (cancelled) return;
        setStatus(s);
        if (s.hasQR) {
          try {
            const q = await api.whatsapp.qr();
            if (!cancelled) setQr(q.qr);
          } catch {}
        } else {
          setQr(null);
        }
      } catch {}
      setLoading(false);
    };
    tick();
    const id = setInterval(tick, 3000);
    return () => { cancelled = true; clearInterval(id); };
  }, [user, isAdmin, navigate]);

  const reconnect = async () => {
    setLoading(true);
    try { await api.whatsapp.reconnect(); } catch {}
    setTimeout(() => setLoading(false), 1500);
  };

  if (!user || !isAdmin) return null;

  const stateLabel: Record<string, { text: string; color: string; icon: string }> = {
    disconnected: { text: "Отключено", color: "bg-gray-100 text-gray-700", icon: "○" },
    connecting: { text: "Подключение...", color: "bg-amber-100 text-amber-800", icon: "⟳" },
    qr_ready: { text: "Ожидает сканирования QR", color: "bg-blue-100 text-blue-800", icon: "▣" },
    connected: { text: "Подключено", color: "bg-emerald-100 text-emerald-800", icon: "✓" },
  };
  const s = status ? stateLabel[status.state] || stateLabel.disconnected : stateLabel.disconnected;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 pb-24">
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white px-4 py-6 shadow-lg">
        <button onClick={() => navigate("/profile")} className="text-emerald-100 hover:text-white mb-3 text-sm flex items-center gap-1">
          ← Назад в профиль
        </button>
        <h1 className="text-2xl font-bold">WhatsApp подключение</h1>
        <p className="text-emerald-100 text-sm mt-1">Отправка кодов через ваш WhatsApp</p>
      </div>

      <div className="max-w-md mx-auto px-4 mt-6 space-y-4">
        <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm text-gray-600">Статус</div>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${s.color}`}>
              {s.icon} {s.text}
            </span>
          </div>
          <div className="text-xs text-gray-500">
            Номер отправителя: <span className="font-mono text-gray-800">{ADMIN_PHONE}</span>
          </div>
        </div>

        {status?.state === "connected" && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center">
            <div className="text-4xl mb-2">✓</div>
            <h3 className="font-bold text-emerald-900 mb-1">WhatsApp активен</h3>
            <p className="text-sm text-emerald-700">
              Все коды подтверждения отправляются пользователям через ваш WhatsApp автоматически.
            </p>
          </div>
        )}

        {qr && status?.state === "qr_ready" && (
          <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-5">
            <h3 className="font-bold text-gray-900 mb-3">Сканируйте QR код</h3>
            <ol className="text-sm text-gray-700 space-y-1.5 mb-4 list-decimal list-inside">
              <li>Откройте WhatsApp на телефоне</li>
              <li>Меню → <b>Связанные устройства</b></li>
              <li>Нажмите <b>Привязать устройство</b></li>
              <li>Наведите камеру на QR код ниже</li>
            </ol>
            <div className="flex justify-center bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-4">
              <img src={qr} alt="WhatsApp QR" className="rounded-lg" />
            </div>
            <p className="text-xs text-center text-gray-500 mt-3">
              QR обновляется автоматически. Не закрывайте страницу.
            </p>
          </div>
        )}

        {status?.state === "connecting" && !qr && (
          <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-8 text-center">
            <div className="inline-block animate-spin h-10 w-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full mb-3"></div>
            <p className="text-gray-700">Подключение к WhatsApp...</p>
          </div>
        )}

        {status?.state === "disconnected" && (
          <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-5 text-center">
            <p className="text-gray-700 mb-4">WhatsApp отключён.</p>
            <button
              onClick={reconnect}
              disabled={loading}
              className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 disabled:opacity-50"
            >
              Подключить заново
            </button>
          </div>
        )}

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
          <div className="font-semibold mb-1">⚠ Важно</div>
          <ul className="space-y-1 text-xs list-disc list-inside">
            <li>Используйте отдельный или второй номер WhatsApp</li>
            <li>Не выходите из WhatsApp Web после подключения</li>
            <li>Сессия сохраняется автоматически</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
