import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Media from "@/model/Media";
import cloudinary from "@/libs/cloudinary";
import { authorize, fail } from "@/libs/guard";

export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;

export async function GET(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  await connectDatabase();
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
  const limit = Math.min(100, parseInt(url.searchParams.get("limit") || "30", 10));
  const filter = q
    ? { $or: ["filename", "title", "alt"].map((f) => ({ [f]: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") })) }
    : {};
  const [items, total] = await Promise.all([
    Media.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Media.countDocuments(filter),
  ]);
  return NextResponse.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

const uploadBuffer = (buffer, options) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(options, (err, result) => (err ? reject(err) : resolve(result))).end(buffer);
  });

// multipart: one or more "file" fields (+ optional "alt")
export async function POST(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  await connectDatabase();

  const formData = await request.formData();
  const files = formData.getAll("file").filter((f) => typeof f !== "string");
  const alt = formData.get("alt") || "";
  if (!files.length) return fail("Choose at least one file.");

  const saved = [];
  const errors = [];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      errors.push(`${file.name}: larger than 10 MB`);
      continue;
    }
    if (!file.type.startsWith("image/")) {
      errors.push(`${file.name}: only image files are supported`);
      continue;
    }
    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await uploadBuffer(buffer, { folder: "media", resource_type: "image" });
      const doc = await Media.create({
        url: result.secure_url,
        publicId: result.public_id,
        filename: file.name,
        title: file.name.replace(/\.[^.]+$/, ""),
        alt,
        mime: file.type,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        uploadedBy: auth.user.email,
      });
      saved.push(doc);
    } catch (error) {
      console.error("Media upload failed:", error);
      errors.push(`${file.name}: upload failed`);
    }
  }
  if (!saved.length) return fail(errors.join("; ") || "Upload failed.", 400);
  return NextResponse.json({ data: saved, errors });
}
