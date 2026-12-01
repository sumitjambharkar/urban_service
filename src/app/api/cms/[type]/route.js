import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import { authorize, fail } from "@/libs/guard";
import { CONTENT_TYPES, RESERVED_PAGE_SLUGS } from "@/libs/contentTypes";
import { pickContent, uniqueSlug, revalidateSite } from "@/libs/cms";

export const dynamic = "force-dynamic";

const PUBLISHED = { $or: [{ status: "published" }, { status: { $exists: false } }] };

const statusFilter = (status) => {
  if (status === "published") return PUBLISHED;
  if (status === "draft" || status === "scheduled" || status === "trash") return { status };
  return { status: { $ne: "trash" } }; // "all" hides trash like WordPress
};

export async function GET(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const cfg = CONTENT_TYPES[params.type];
  if (!cfg) return fail("Unknown content type", 404);
  await connectDatabase();
  const Model = cfg.model();

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status") || "all";
  const category = url.searchParams.get("category");
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20", 10)));

  const filter = { ...statusFilter(status) };
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$and = [{ $or: [{ name: rx }, { slug: rx }] }];
  }
  if (category) filter.categories = category;

  const [items, total, all, published, draft, scheduled, trash] = await Promise.all([
    Model.find(filter)
      .select("-content -revisions")
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Model.countDocuments(filter),
    Model.countDocuments({ status: { $ne: "trash" } }),
    Model.countDocuments(PUBLISHED),
    Model.countDocuments({ status: "draft" }),
    Model.countDocuments({ status: "scheduled" }),
    Model.countDocuments({ status: "trash" }),
  ]);

  return NextResponse.json({
    items,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    counts: { all, published, draft, scheduled, trash },
  });
}

export async function POST(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const cfg = CONTENT_TYPES[params.type];
  if (!cfg) return fail("Unknown content type", 404);
  await connectDatabase();
  const Model = cfg.model();

  const body = await request.json();
  const data = pickContent(body);
  if (!data.name) return fail("Title is required.");
  if (data.status === "scheduled" && !data.publishAt) return fail("Choose a publish date for scheduled content.");

  const wanted = body.slug?.trim() || data.name;
  if (params.type === "pages") {
    const root = String(wanted).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (RESERVED_PAGE_SLUGS.includes(root)) return fail(`"${root}" is a reserved address. Choose another slug.`);
  }
  data.slug = await uniqueSlug(Model, wanted);
  data.author = data.author || auth.user.name || auth.user.email;
  if (!data.status) data.status = "draft";

  const doc = await Model.create(data);
  revalidateSite();
  return NextResponse.json({ data: doc });
}

// Bulk actions: { action: "trash" | "restore" | "publish" | "draft" | "delete", ids: [] }
export async function PATCH(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const cfg = CONTENT_TYPES[params.type];
  if (!cfg) return fail("Unknown content type", 404);
  await connectDatabase();
  const Model = cfg.model();

  const { action, ids } = await request.json();
  if (!Array.isArray(ids) || !ids.length) return fail("Nothing selected.");

  if (action === "delete") {
    await Model.deleteMany({ _id: { $in: ids }, status: "trash" });
  } else if (["trash", "draft", "publish", "restore"].includes(action)) {
    const status = action === "publish" ? "published" : action === "restore" ? "draft" : action;
    await Model.updateMany({ _id: { $in: ids } }, { $set: { status } });
  } else {
    return fail("Unknown action.");
  }
  revalidateSite();
  return NextResponse.json({ ok: true });
}
