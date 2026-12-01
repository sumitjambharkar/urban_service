import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDatabase from "@/libs/database";
import Media from "@/model/Media";
import cloudinary from "@/libs/cloudinary";
import { authorize, fail } from "@/libs/guard";

export const dynamic = "force-dynamic";

export async function PUT(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  const { title, alt } = await request.json();
  const update = {};
  if (title !== undefined) update.title = title;
  if (alt !== undefined) update.alt = alt;
  const doc = await Media.findByIdAndUpdate(params.id, update, { new: true });
  if (!doc) return fail("Not found", 404);
  return NextResponse.json({ data: doc });
}

export async function DELETE(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  const doc = await Media.findByIdAndDelete(params.id);
  if (!doc) return fail("Not found", 404);
  if (doc.publicId) {
    try {
      await cloudinary.uploader.destroy(doc.publicId);
    } catch (error) {
      console.error("Cloudinary delete failed:", error);
    }
  }
  return NextResponse.json({ ok: true });
}
