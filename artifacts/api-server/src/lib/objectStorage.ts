import { Storage } from "@google-cloud/storage";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: { type: "json", subject_token_field_name: "access_token" },
    },
    universe_domain: "googleapis.com",
  } as any,
  projectId: "",
});

const PRIVATE_DIR = (process.env.PRIVATE_OBJECT_DIR || "").replace(/^\/+|\/+$/g, "");
export const objectStorageReady = !!PRIVATE_DIR;

function parsePath(): { bucket: string; prefix: string } {
  const parts = PRIVATE_DIR.split("/").filter(Boolean);
  const bucket = parts[0] || "";
  const prefix = parts.slice(1).join("/");
  return { bucket, prefix };
}

function objectName(filename: string): string {
  const { prefix } = parsePath();
  return prefix ? `${prefix}/uploads/${filename}` : `uploads/${filename}`;
}

export async function uploadBufferToStorage(buffer: Buffer, filename: string, contentType: string): Promise<void> {
  const { bucket } = parsePath();
  const file = objectStorageClient.bucket(bucket).file(objectName(filename));
  await file.save(buffer, { contentType, resumable: false, metadata: { contentType } });
}

export async function streamObjectToResponse(filename: string, res: any): Promise<boolean> {
  const { bucket } = parsePath();
  const file = objectStorageClient.bucket(bucket).file(objectName(filename));
  try {
    const [exists] = await file.exists();
    if (!exists) return false;
    const [meta] = await file.getMetadata();
    if (meta.contentType) res.setHeader("Content-Type", meta.contentType);
    if (meta.size) res.setHeader("Content-Length", meta.size);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    file.createReadStream().on("error", (err) => {
      console.error("[storage] stream error:", err);
      if (!res.headersSent) res.status(500).end();
    }).pipe(res);
    return true;
  } catch (err) {
    console.error("[storage] error:", err);
    return false;
  }
}
