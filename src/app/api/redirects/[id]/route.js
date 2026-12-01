import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDatabase from "@/libs/database";
import Redirect from "@/model/Redirect";
import { authorize, fail } from "@/libs/guard";

export const dynamic = "force-dynamic";

const normalize = (p = "") => {
  let v = String(p).trim();
  if (!v) return v;
  if (!/^https?:\/\//i.test(v) && !v.startsWith("/")) v = `/${v}`;
  if (v.length > 1 && v.endsWith("/") && !/^https?:\/\//i.test(v)) v = v.slice(0, -1);
  return v;
};

export async function PUT(request, { params }) {
  const auth = await authorize(request, { admin: true });
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  const body = await request.json();
  const update = {};
  if (body.from !== undefined) {
    update.from = normalize(body.from);
    if (!update.from || update.from.startsWith("http")) return fail("'From' must be a path on this site.");
    if (await Redirect.exists({ from: update.from, _id: { $ne: params.id } })) return fail("Another redirect already uses this path.");
  }
  if (body.to !== undefined) update.to = normalize(body.to);
  if (body.type !== undefined) update.type = body.type === 302 ? 302 : 301;
  if (body.active !== undefined) update.active = !!body.active;
  if (body.note !== undefined) update.note = body.note;
  const doc = await Redirect.findByIdAndUpdate(params.id, update, { new: true });
  if (!doc) return fail("Not found", 404);
  return NextResponse.json({ data: doc });
}

export async function DELETE(request, { params }) {
  const auth = await authorize(request, { admin: true });
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  await Redirect.findByIdAndDelete(params.id);
  return NextResponse.json({ ok: true });
}
