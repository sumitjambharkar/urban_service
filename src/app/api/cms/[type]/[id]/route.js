import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDatabase from "@/libs/database";
import { authorize, fail } from "@/libs/guard";
import { CONTENT_TYPES, RESERVED_PAGE_SLUGS } from "@/libs/contentTypes";
import { pickContent, uniqueSlug, revalidateSite } from "@/libs/cms";

export const dynamic = "force-dynamic";

const MAX_REVISIONS = 10;

async function load(request, params) {
  const auth = await authorize(request);
  if (auth.error) return { error: auth.error };
  const cfg = CONTENT_TYPES[params.type];
  if (!cfg) return { error: fail("Unknown content type", 404) };
  if (!mongoose.isValidObjectId(params.id)) return { error: fail("Invalid id", 400) };
  await connectDatabase();
  return { Model: cfg.model(), user: auth.user };
}

export async function GET(request, { params }) {
  const r = await load(request, params);
  if (r.error) return r.error;
  const doc = await r.Model.findById(params.id).lean();
  if (!doc) return fail("Not found", 404);
  return NextResponse.json({ data: doc });
}

export async function PUT(request, { params }) {
  const r = await load(request, params);
  if (r.error) return r.error;
  const existing = await r.Model.findById(params.id);
  if (!existing) return fail("Not found", 404);

  const body = await request.json();
  const data = pickContent(body);
  if (data.name !== undefined && !data.name) return fail("Title is required.");
  if ((data.status || existing.status) === "scheduled" && !(data.publishAt || existing.publishAt)) {
    return fail("Choose a publish date for scheduled content.");
  }

  if (body.slug !== undefined) {
    const wanted = String(body.slug).trim() || data.name || existing.name;
    if (params.type === "pages") {
      const root = wanted.toLowerCase().replace(/[^a-z0-9-]/g, "-");
      if (RESERVED_PAGE_SLUGS.includes(root)) return fail(`"${root}" is a reserved address. Choose another slug.`);
    }
    data.slug = await uniqueSlug(r.Model, wanted, existing._id);
  }

  // Keep a revision of the previous content when the title/body changed.
  const bodyChanged =
    (data.content !== undefined && data.content !== existing.content) ||
    (data.name !== undefined && data.name !== existing.name);
  const update = { $set: data };
  if (bodyChanged && (existing.content || existing.name)) {
    update.$push = {
      revisions: {
        $each: [
          { name: existing.name, content: existing.content, savedAt: existing.updatedAt || new Date(), savedBy: r.user.name || r.user.email },
        ],
        $slice: -MAX_REVISIONS,
      },
    };
  }

  const doc = await r.Model.findByIdAndUpdate(params.id, update, { new: true });
  revalidateSite();
  return NextResponse.json({ data: doc });
}

// DELETE moves to trash; DELETE ?force=1 (on trashed items) removes permanently.
export async function DELETE(request, { params }) {
  const r = await load(request, params);
  if (r.error) return r.error;
  const force = new URL(request.url).searchParams.get("force") === "1";
  const doc = await r.Model.findById(params.id);
  if (!doc) return fail("Not found", 404);
  if (force || doc.status === "trash") {
    await doc.deleteOne();
  } else {
    doc.status = "trash";
    await doc.save();
  }
  revalidateSite();
  return NextResponse.json({ ok: true });
}
