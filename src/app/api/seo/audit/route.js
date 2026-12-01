import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Blog from "@/model/Blog";
import Service from "@/model/Service";
import Page from "@/model/Page";
import { authorize } from "@/libs/guard";

export const dynamic = "force-dynamic";

const stripHtml = (html = "") => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

function audit(doc, type) {
  const issues = [];
  const title = doc.seoTitle || doc.name || "";
  const desc = doc.seoDescription || "";
  if (!doc.seoTitle) issues.push({ level: "warn", text: "No SEO title (using the post title)" });
  else if (doc.seoTitle.length > 60) issues.push({ level: "warn", text: `SEO title is ${doc.seoTitle.length} chars (aim for ≤ 60)` });
  else if (doc.seoTitle.length < 30) issues.push({ level: "info", text: "SEO title is short (< 30 chars)" });
  if (!desc) issues.push({ level: "error", text: "Missing meta description" });
  else if (desc.length > 160) issues.push({ level: "warn", text: `Meta description is ${desc.length} chars (aim for ≤ 160)` });
  else if (desc.length < 70) issues.push({ level: "info", text: "Meta description is short (< 70 chars)" });
  if (!doc.image && !doc.ogImage) issues.push({ level: "warn", text: "No featured / social image" });
  if (doc.image && !doc.imageAlt) issues.push({ level: "info", text: "Featured image has no alt text" });
  const words = stripHtml(doc.content || "").split(" ").filter(Boolean).length;
  if (words < 300) issues.push({ level: "info", text: `Thin content (${words} words)` });
  if (doc.focusKeyword) {
    const kw = doc.focusKeyword.toLowerCase();
    if (!title.toLowerCase().includes(kw)) issues.push({ level: "warn", text: "Focus keyword not in SEO title" });
    if (!desc.toLowerCase().includes(kw)) issues.push({ level: "info", text: "Focus keyword not in meta description" });
  }
  if (doc.noindex) issues.push({ level: "info", text: "Set to noindex (hidden from search engines)" });
  return { _id: doc._id, type, name: doc.name, slug: doc.slug, status: doc.status || "published", issues };
}

export async function GET(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  await connectDatabase();
  const filter = { status: { $ne: "trash" } };
  const select = "name slug status seoTitle seoDescription image imageAlt ogImage content focusKeyword noindex";
  const [posts, services, pages] = await Promise.all([
    Blog.find(filter).select(select).lean(),
    Service.find(filter).select(select).lean(),
    Page.find(filter).select(select).lean(),
  ]);
  const rows = [
    ...posts.map((d) => audit(d, "posts")),
    ...services.map((d) => audit(d, "services")),
    ...pages.map((d) => audit(d, "pages")),
  ];
  return NextResponse.json(rows);
}
