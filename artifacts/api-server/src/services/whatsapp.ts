import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  proto,
  WASocket,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import path from "path";
import QRCode from "qrcode";

const noop = () => {};
const silentLogger: any = {
  level: "silent",
  trace: noop, debug: noop, info: noop, warn: noop, error: noop, fatal: noop,
  child: () => silentLogger,
};

const AUTH_DIR = path.join(process.cwd(), "whatsapp-auth");

type State = "disconnected" | "connecting" | "qr_ready" | "connected";

let sock: WASocket | null = null;
let currentQR: string | null = null;
let currentQRImage: string | null = null;
let state: State = "disconnected";
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

export function getWhatsAppState() {
  return { state, hasQR: !!currentQRImage };
}

export function getQRImage(): string | null {
  return currentQRImage;
}

export async function sendWhatsAppMessage(phone: string, message: string): Promise<boolean> {
  if (!sock || state !== "connected") {
    console.log("[WA] not connected, state:", state);
    return false;
  }
  try {
    const number = phone.replace(/[^0-9]/g, "");
    const jid = number + "@s.whatsapp.net";

    const ownNumber = sock.user?.id?.split(":")[0]?.split("@")[0];
    if (ownNumber && ownNumber === number) {
      console.log("[WA] cannot send to self (admin number):", number);
      return false;
    }

    const [exists] = await sock.onWhatsApp(jid).catch(() => [null] as any);
    if (!exists?.exists) {
      console.log("[WA] number not on WhatsApp:", number);
      return false;
    }

    await sock.sendMessage(exists.jid || jid, { text: message });
    console.log("[WA] sent to", number);
    return true;
  } catch (err) {
    console.error("[WA] send error:", err);
    return false;
  }
}

export async function connectWhatsApp() {
  if (state === "connecting" || state === "connected") return;
  state = "connecting";
  currentQR = null;
  currentQRImage = null;

  try {
    const { state: authState, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      version,
      auth: {
        creds: authState.creds,
        keys: makeCacheableSignalKeyStore(authState.keys, silentLogger),
      },
      logger: silentLogger,
      printQRInTerminal: false,
      markOnlineOnConnect: false,
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 30000,
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
      if (qr) {
        currentQR = qr;
        state = "qr_ready";
        try {
          currentQRImage = await QRCode.toDataURL(qr, { width: 280, margin: 2, color: { dark: "#0f766e", light: "#ffffff" } });
        } catch {}
        console.log("[WA] QR code ready — scan via admin panel");
      }

      if (connection === "open") {
        state = "connected";
        currentQR = null;
        currentQRImage = null;
        console.log("[WA] WhatsApp connected ✓");
      }

      if (connection === "close") {
        const code = (lastDisconnect?.error as Boom)?.output?.statusCode;
        const shouldReconnect = code !== DisconnectReason.loggedOut;
        console.log("[WA] Connection closed, code:", code, "reconnect:", shouldReconnect);
        sock = null;
        state = "disconnected";

        if (shouldReconnect) {
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(() => connectWhatsApp(), 5000);
        }
      }
    });
  } catch (err) {
    console.error("[WA] connect error:", err);
    state = "disconnected";
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => connectWhatsApp(), 10000);
  }
}

connectWhatsApp();
