import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDatabase from "@/libs/database";
import Contact from "@/model/Contact";
import { authorize, fail } from "@/libs/guard";

export const dynamic = "force-dynamic";

export async function PUT(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  const { status, note } = await request.json();
  const update = {};
  if (status && ["new", "read", "archived"].includes(status)) update.status = status;
  if (note !== undefined) update.note = note;
  const doc = await Contact.findByIdAndUpdate(params.id, update, { new: true });
  if (!doc) return fail("Not found", 404);
  return NextResponse.json({ data: doc });
}

export async function DELETE(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  await Contact.findByIdAndDelete(params.id);
  return NextResponse.json({ ok: true });
}
