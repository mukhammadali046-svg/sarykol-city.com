import {
  initAuthCreds,
  BufferJSON,
  proto,
  type AuthenticationCreds,
  type AuthenticationState,
  type SignalDataTypeMap,
} from "@whiskeysockets/baileys";
import { pool } from "@workspace/db";

async function ensureTable() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS whatsapp_session (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMP DEFAULT NOW()
    )`
  );
}

async function readKey(key: string): Promise<any | null> {
  const r = await pool.query(`SELECT value FROM whatsapp_session WHERE key = $1`, [key]);
  if (!r.rows[0]) return null;
  return JSON.parse(JSON.stringify(r.rows[0].value), BufferJSON.reviver);
}

async function writeKey(key: string, value: any): Promise<void> {
  const json = JSON.parse(JSON.stringify(value, BufferJSON.replacer));
  await pool.query(
    `INSERT INTO whatsapp_session (key, value, updated_at) VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [key, json]
  );
}

async function deleteKey(key: string): Promise<void> {
  await pool.query(`DELETE FROM whatsapp_session WHERE key = $1`, [key]);
}

export async function useDbAuthState(): Promise<{
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
  clearAll: () => Promise<void>;
}> {
  await ensureTable();

  let creds: AuthenticationCreds = (await readKey("creds")) || initAuthCreds();

  const state: AuthenticationState = {
    creds,
    keys: {
      get: async (type, ids) => {
        const data: { [id: string]: SignalDataTypeMap[typeof type] } = {};
        await Promise.all(
          ids.map(async (id) => {
            let value = await readKey(`${type}-${id}`);
            if (type === "app-state-sync-key" && value) {
              value = proto.Message.AppStateSyncKeyData.fromObject(value);
            }
            if (value) data[id] = value;
          })
        );
        return data;
      },
      set: async (data) => {
        const tasks: Promise<void>[] = [];
        for (const category in data) {
          for (const id in (data as any)[category]) {
            const value = (data as any)[category][id];
            const k = `${category}-${id}`;
            tasks.push(value ? writeKey(k, value) : deleteKey(k));
          }
        }
        await Promise.all(tasks);
      },
    },
  };

  return {
    state,
    saveCreds: async () => writeKey("creds", creds),
    clearAll: async () => {
      await pool.query(`DELETE FROM whatsapp_session`);
    },
  };
}
