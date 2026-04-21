import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";

const router: IRouter = Router();

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || "";
    const base = path.basename(file.originalname, ext);
    const isVoice = base.startsWith("voice-");
    const prefix = isVoice ? "voice-" : "";
    cb(null, `${prefix}${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "image/jpeg", "image/png", "image/gif", "image/webp",
      "video/mp4", "video/webm", "video/quicktime",
      "audio/webm", "audio/ogg", "audio/mpeg", "audio/mp3", "audio/mp4", "audio/wav", "audio/x-m4a",
    ];
    cb(null, allowed.includes(file.mimetype));
  },
});

function detectMediaType(mime: string): "image" | "video" | "audio" {
  if (mime.startsWith("video")) return "video";
  if (mime.startsWith("audio")) return "audio";
  return "image";
}

router.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const mediaType = detectMediaType(req.file.mimetype);
  const url = `/api/uploads/${req.file.filename}`;
  res.json({ url, mediaType, filename: req.file.filename });
});

router.post("/upload-audio", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No audio uploaded" });
  if (!req.file.mimetype.startsWith("audio")) return res.status(400).json({ error: "Not an audio file" });
  const url = `/api/uploads/${req.file.filename}`;
  res.json({ url, mediaType: "audio", filename: req.file.filename });
});

router.get("/uploads/:filename", (req, res) => {
  const filePath = path.join(UPLOAD_DIR, req.params.filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: "File not found" });
  res.sendFile(filePath);
});

export default router;
