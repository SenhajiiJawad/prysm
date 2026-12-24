import AsyncStorage from "@react-native-async-storage/async-storage";

const PROJECT_ID = "jsen-tv";
const BASE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

const CACHE_SETTINGS_KEY = "jsen_settings_cache";
const CACHE_FREE_KEY = "jsen_catalog_free_cache";
const CACHE_VERSION_KEY = "jsen_catalog_version";
const ACTIVATION_KEY_STORAGE = "jsen_activation_key";
const DEVICE_ID_STORAGE = "jsen_device_id";

export interface JsenGroup {
  id: string;
  name: string;
  icon: string;
  tier: "free" | "paid";
  count: number;
}

export interface JsenChannel {
  id: string;
  name: string;
  group: string;
  logo: string;
  flag: string;
  tier: "free" | "paid";
  sdServers: string[];
  hdServers?: string[];
}

export interface JsenSettings {
  currency: string;
  monthlyPrice: number;
  yearlyPrice: number;
  whatsapp: string;
  notice?: string;
  catalogVersion: number;
  groups: JsenGroup[];
}

// تحويل قيم Firestore REST إلى JSON عادي
function parseFirestoreValue(val: any): any {
  if (!val || typeof val !== "object") return null;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("timestampValue" in val) return val.timestampValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) return (val.arrayValue.values || []).map(parseFirestoreValue);
  if ("mapValue" in val) {
    const out: Record<string, any> = {};
    const fields = val.mapValue.fields || {};
    for (const k of Object.keys(fields)) {
      out[k] = parseFirestoreValue(fields[k]);
    }
    return out;
  }
  return null;
}

async function fetchFirestoreDoc(path: string): Promise<Record<string, any> | null> {
  const res = await fetch(`${BASE_URL}/${path}`);
  if (!res.ok) return null;
  const json = await res.json();
  if (!json.fields) return null;
  const out: Record<string, any> = {};
  for (const k of Object.keys(json.fields)) {
    out[k] = parseFirestoreValue(json.fields[k]);
  }
  return out;
}

export async function getOrCreateDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_ID_STORAGE);
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    await AsyncStorage.setItem(DEVICE_ID_STORAGE, id);
  }
  return id;
}

export async function loadJsenSettings(): Promise<JsenSettings | null> {
  try {
    const doc = await fetchFirestoreDoc("public_data/settings");
    if (doc) {
      const settings: JsenSettings = {
        currency: doc.currency || "DH",
        monthlyPrice: Number(doc.monthlyPrice) || 50,
        yearlyPrice: Number(doc.yearlyPrice) || 400,
        whatsapp: doc.whatsapp || "",
        notice: doc.notice || "",
        catalogVersion: Number(doc.catalogVersion) || 1,
        groups: Array.isArray(doc.groups) ? doc.groups : [],
      };
      await AsyncStorage.setItem(CACHE_SETTINGS_KEY, JSON.stringify(settings));
      return settings;
    }
  } catch (e) {
    console.warn("Settings fetch failed, using cache:", e);
  }
  const cached = await AsyncStorage.getItem(CACHE_SETTINGS_KEY);
  return cached ? JSON.parse(cached) : null;
}

// يقرأ كل الأجزاء (Chunks) ويخزنهم محلياً — ما كيعاودش التحميل إلا تبدل catalogVersion
export async function loadJsenFreeChannels(remoteVersion?: number): Promise<JsenChannel[]> {
  try {
    const cachedVer = Number(await AsyncStorage.getItem(CACHE_VERSION_KEY)) || 0;
    const cachedRaw = await AsyncStorage.getItem(CACHE_FREE_KEY);
    if (cachedRaw && remoteVersion && cachedVer === remoteVersion) {
      return JSON.parse(cachedRaw);
    }

    const meta = await fetchFirestoreDoc("public_data/catalog_free_meta");
    let channels: JsenChannel[] = [];
    if (meta && Number(meta.chunkCount) > 0) {
      const count = Number(meta.chunkCount);
      const docs = await Promise.all(
        Array.from({ length: count }, (_, i) => fetchFirestoreDoc(`public_data/catalog_free_${i}`))
      );
      for (const d of docs) {
        if (d && Array.isArray(d.channels)) channels.push(...d.channels);
      }
    } else {
      const single = await fetchFirestoreDoc("public_data/catalog_free");
      if (single && Array.isArray(single.channels)) channels = single.channels;
    }

    if (channels.length > 0) {
      await AsyncStorage.setItem(CACHE_FREE_KEY, JSON.stringify(channels));
      await AsyncStorage.setItem(CACHE_VERSION_KEY, String(remoteVersion || meta?.version || 1));
      return channels;
    }
  } catch (e) {
    console.warn("Catalog fetch failed, using cache:", e);
  }
  const fallback = await AsyncStorage.getItem(CACHE_FREE_KEY);
  return fallback ? JSON.parse(fallback) : [];
}

// فحص مفتاح التفعيل (لجهاز واحد فقط)
export async function verifyActivationKey(rawKey: string): Promise<{
  valid: boolean;
  reason?: string;
  daysLeft?: number;
}> {
  const key = rawKey.trim().toUpperCase();
  if (!key) return { valid: false, reason: "المرجو إدخال مفتاح التفعيل" };
  try {
    const doc = await fetchFirestoreDoc(`keys/${encodeURIComponent(key)}`);
    if (!doc) return { valid: false, reason: "المفتاح غير صحيح" };
    if (!doc.active) return { valid: false, reason: "هذا المفتاح موقوف من الإدارة" };

    const expMs = doc.expiresAt ? new Date(doc.expiresAt).getTime() : 0;
    const daysLeft = Math.max(0, Math.ceil((expMs - Date.now()) / 86400000));
    if (daysLeft <= 0) return { valid: false, reason: "انتهت مدة هذا الاشتراك" };

    const myDeviceId = await getOrCreateDeviceId();
    if (doc.deviceId && doc.deviceId !== myDeviceId) {
      return { valid: false, reason: "هذا المفتاح مربوط بجهاز آخر. تواصل مع الإدارة لتصفير الجهاز." };
    }

    await AsyncStorage.setItem(ACTIVATION_KEY_STORAGE, key);
    return { valid: true, daysLeft };
  } catch {
    return { valid: false, reason: "تعذر الاتصال بالسيرفر، تأكد من الأنترنت" };
  }
}

export async function getSavedActivationKey(): Promise<string> {
  return (await AsyncStorage.getItem(ACTIVATION_KEY_STORAGE)) || "";
}
