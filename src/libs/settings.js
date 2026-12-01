import { cache } from "react";
import connectDatabase from "@/libs/database";
import Setting from "@/model/Setting";
import { DEFAULT_SETTINGS } from "@/libs/defaults";

const isObject = (v) => v && typeof v === "object" && !Array.isArray(v);

// Objects merge recursively; arrays and primitives from the DB replace defaults.
export function deepMerge(base, override) {
  if (!isObject(base) || !isObject(override)) return override === undefined ? base : override;
  const out = { ...base };
  for (const key of Object.keys(override)) {
    out[key] = isObject(base[key]) && isObject(override[key]) ? deepMerge(base[key], override[key]) : override[key];
  }
  return out;
}

export async function loadSettings() {
  await connectDatabase();
  const docs = await Setting.find().lean();
  const stored = Object.fromEntries(docs.map((d) => [d.key, d.value]));
  const merged = {};
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    merged[key] = deepMerge(DEFAULT_SETTINGS[key], stored[key] || {});
  }
  return merged;
}

export const getSettings = cache(async () => {
  try {
    return await loadSettings();
  } catch (error) {
    return DEFAULT_SETTINGS;
  }
});

export const telHref = (phone = "") => `tel:${String(phone).replace(/[^\d+]/g, "")}`;

export const absoluteUrl = (settings, path = "") => {
  const base = (settings?.general?.siteUrl || "").replace(/\/+$/, "");
  if (!path) return base;
  if (/^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
};
