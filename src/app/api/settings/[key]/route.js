import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Setting from "@/model/Setting";
import { authorize, fail } from "@/libs/guard";
import { SETTING_KEYS, DEFAULT_SETTINGS } from "@/libs/defaults";
import { deepMerge } from "@/libs/settings";
import { revalidateSite } from "@/libs/cms";

export const dynamic = "force-dynamic";

// Editors may change page content (home, menus); site-wide config is admin only.
const EDITOR_KEYS = ["home", "menus"];

async function check(request, key) {
  if (!SETTING_KEYS.includes(key)) return { error: fail("Unknown settings group", 404) };
  return authorize(request, { admin: !EDITOR_KEYS.includes(key) });
}

export async function GET(request, { params }) {
  const auth = await check(request, params.key);
  if (auth.error) return auth.error;
  await connectDatabase();
  const doc = await Setting.findOne({ key: params.key }).lean();
  return NextResponse.json({ data: deepMerge(DEFAULT_SETTINGS[params.key], doc?.value || {}) });
}

export async function PUT(request, { params }) {
  const auth = await check(request, params.key);
  if (auth.error) return auth.error;
  await connectDatabase();
  const { value } = await request.json();
  if (!value || typeof value !== "object") return fail("Invalid settings payload.");
  await Setting.findOneAndUpdate({ key: params.key }, { key: params.key, value }, { upsert: true, new: true });
  revalidateSite();
  return NextResponse.json({ ok: true });
}
