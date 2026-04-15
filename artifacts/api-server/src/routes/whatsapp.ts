import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { profilesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { getWhatsAppState, getQRImage, connectWhatsApp } from "../services/whatsapp";

const router: IRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || "pamir-connect-jwt-secret-2026";
const ADMIN_PHONE = "+992007669480";

function getUser(req: any): string | null {
  try {
    const auth = req.headers.authorization;
    if (!auth) return null;
    const token = auth.split(" ")[1];
    const payload = jwt.verify(token, JWT_SECRET) as any;
    return payload.sub || null;
  } catch { return null; }
}

router.get("/whatsapp/status", async (req, res) => {
  const uid = getUser(req);
  if (!uid) return res.status(401).json({ error: "Не авторизован" });
  try {
    const [me] = await db.select().from(profilesTable).where(eq(profilesTable.id, uid));
    if (!me || me.phone !== ADMIN_PHONE) return res.status(403).json({ error: "Нет доступа" });
    return res.json(getWhatsAppState());
  } catch { return res.status(500).json({ error: "Ошибка" }); }
});

router.get("/whatsapp/qr", async (req, res) => {
  const uid = getUser(req);
  if (!uid) return res.status(401).json({ error: "Не авторизован" });
  try {
    const [me] = await db.select().from(profilesTable).where(eq(profilesTable.id, uid));
    if (!me || me.phone !== ADMIN_PHONE) return res.status(403).json({ error: "Нет доступа" });
    const qrImage = getQRImage();
    if (!qrImage) return res.status(404).json({ error: "QR недоступен", state: getWhatsAppState().state });
    return res.json({ qr: qrImage, state: getWhatsAppState().state });
  } catch { return res.status(500).json({ error: "Ошибка" }); }
});

router.post("/whatsapp/reconnect", async (req, res) => {
  const uid = getUser(req);
  if (!uid) return res.status(401).json({ error: "Не авторизован" });
  try {
    const [me] = await db.select().from(profilesTable).where(eq(profilesTable.id, uid));
    if (!me || me.phone !== ADMIN_PHONE) return res.status(403).json({ error: "Нет доступа" });
    connectWhatsApp();
    return res.json({ message: "Подключение запущено" });
  } catch { return res.status(500).json({ error: "Ошибка" }); }
});

export default router;
