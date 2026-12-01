import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Blog from "@/model/Blog";
import Service from "@/model/Service";
import Page from "@/model/Page";
import Media from "@/model/Media";
import Contact from "@/model/Contact";
import Gallery from "@/model/Gallery";
import ServiceTile from "@/model/ServiceTile";
import User from "@/model/User";
import { authorize } from "@/libs/guard";

export const dynamic = "force-dynamic";

const NEW_MSG = { $or: [{ status: "new" }, { status: { $exists: false } }] };
const LIVE = { status: { $ne: "trash" } };

export async function GET(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  await connectDatabase();

  const recent = (Model, type) =>
    Model.find(LIVE).select("name slug status updatedAt author").sort({ updatedAt: -1 }).limit(5).lean()
      .then((rows) => rows.map((r) => ({ ...r, type })));

  const [posts, services, pages, drafts, media, unread, gallery, tiles, users, messages, rp, rs, rg] = await Promise.all([
    Blog.countDocuments(LIVE),
    Service.countDocuments(LIVE),
    Page.countDocuments(LIVE),
    Promise.all([Blog, Service, Page].map((M) => M.countDocuments({ status: "draft" }))).then((a) => a.reduce((x, y) => x + y, 0)),
    Media.countDocuments(),
    Contact.countDocuments(NEW_MSG),
    Gallery.countDocuments(),
    ServiceTile.countDocuments(),
    User.countDocuments(),
    Contact.find({ status: { $ne: "archived" } }).sort({ createdAt: -1 }).limit(5).lean(),
    recent(Blog, "posts"),
    recent(Service, "services"),
    recent(Page, "pages"),
  ]);

  const recentContent = [...rp, ...rs, ...rg]
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 8);

  return NextResponse.json({
    counts: { posts, services, pages, drafts, media, unread, gallery, tiles, users },
    messages,
    recentContent,
  });
}
