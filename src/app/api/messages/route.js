import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Contact from "@/model/Contact";
import { authorize, fail } from "@/libs/guard";

export const dynamic = "force-dynamic";

const NOT_ARCHIVED = { status: { $ne: "archived" } };

export async function GET(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  await connectDatabase();
  const url = new URL(request.url);
  const status = url.searchParams.get("status") || "inbox";
  const q = url.searchParams.get("q")?.trim();
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
  const limit = 20;

  // legacy messages have no status -> treat as "new"
  let filter = NOT_ARCHIVED;
  if (status === "new") filter = { $or: [{ status: "new" }, { status: { $exists: false } }] };
  else if (status === "read") filter = { status: "read" };
  else if (status === "archived") filter = { status: "archived" };
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter = { $and: [filter, { $or: [{ name: rx }, { email: rx }, { message: rx }, { number: rx }] }] };
  }

  const [items, total, unread] = await Promise.all([
    Contact.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Contact.countDocuments(filter),
    Contact.countDocuments({ $or: [{ status: "new" }, { status: { $exists: false } }] }),
  ]);
  return NextResponse.json({ items, total, unread, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

// Bulk: { action: "read" | "new" | "archive" | "delete", ids: [] }
export async function PATCH(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  await connectDatabase();
  const { action, ids } = await request.json();
  if (!Array.isArray(ids) || !ids.length) return fail("Nothing selected.");
  if (action === "delete") {
    await Contact.deleteMany({ _id: { $in: ids } });
  } else if (["read", "new", "archive"].includes(action)) {
    const status = action === "archive" ? "archived" : action;
    await Contact.updateMany({ _id: { $in: ids } }, { $set: { status } });
  } else {
    return fail("Unknown action.");
  }
  return NextResponse.json({ ok: true });
}
