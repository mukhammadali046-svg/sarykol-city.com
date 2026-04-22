import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { uploadBufferToStorage, streamObjectToResponse, objectStorageReady } from "../lib/objectStorage";

const router: IRouter = Router();

const LEGACY_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(LEGACY_DIR)) fs.mkdirSync(LEGACY_DIR, { recursive: true });

const memoryStorage = multer.memoryStorage();
const upload = multer({
  storage: memoryStorage,
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const mt = (file.mimetype || "").toLowerCase();
    const ok =
      mt.startsWith("image/") ||
      mt.startsWith("video/") ||
      mt.startsWith("audio/") ||
      mt === "application/octet-stream";
    if (!ok) console.log("[upload] REJECTED mimetype:", mt, "name:", file.originalname);
    cb(null, ok);
  },
});

function detectMediaType(mime: string): "image" | "video" | "audio" {
  if (mime.startsWith("video")) return "video";
  if (mime.startsWith("audio")) return "audio";
  return "image";
}

function buildFilename(originalName: string): string {
  const ext = path.extname(originalName) || "";
  const base = path.basename(originalName, ext);
  const isVoice = base.startsWith("voice-");
  const prefix = isVoice ? "voice-" : "";
  return `${prefix}${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
}

async function handleUpload(req: any, res: any) {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const filename = buildFilename(req.file.originalname);
  const contentType = req.file.mimetype || "application/octet-stream";

  if (objectStorageReady) {
    try {
      await uploadBufferToStorage(req.file.buffer, filename, contentType);
      console.log("[upload→gcs] OK", req.file.originalname, "→", filename, `(${(req.file.size / 1024).toFixed(0)} KB)`);
    } catch (err) {
      console.error("[upload→gcs] error:", err);
      return res.status(500).json({ error: "Storage upload failed" });
    }
  } else {
    fs.writeFileSync(path.join(LEGACY_DIR, filename), req.file.buffer);
    console.log("[upload→disk] OK", filename);
  }

  const mediaType = detectMediaType(contentType);
  res.json({ url: `/api/uploads/${filename}`, mediaType, filename });
}

router.post("/upload", (req, res) => {
  upload.single("file")(req, res, (err: any) => {
    if (err) {
      console.error("[upload] multer error:", err.code || err.message);
      return res.status(400).json({ error: err.message || "Upload error" });
    }
    return handleUpload(req, res);
  });
});

router.post("/upload-audio", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No audio uploaded" });
  if (!req.file.mimetype.startsWith("audio")) return res.status(400).json({ error: "Not an audio file" });
  return handleUpload(req, res);
});

router.get("/uploads/:filename", async (req, res) => {
  const filename = req.params.filename;

  if (objectStorageReady) {
    const ok = await streamObjectToResponse(filename, res);
    if (ok) return;
  }

  const localPath = path.join(LEGACY_DIR, filename);
  if (fs.existsSync(localPath)) return res.sendFile(localPath);

  return res.status(404).json({ error: "File not found" });
});

export default router;
