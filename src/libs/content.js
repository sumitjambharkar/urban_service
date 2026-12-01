import connectDatabase from "@/libs/database";
import Blog from "@/model/Blog";
import Service from "@/model/Service";
import Page from "@/model/Page";
import Category from "@/model/Category";
import { publicFilter } from "@/model/contentFields";

const MODELS = { posts: Blog, services: Service, pages: Page };

const plain = (doc) => (doc ? JSON.parse(JSON.stringify(doc)) : null);

export async function getPublishedBySlug(type, slug) {
  await connectDatabase();
  const doc = await MODELS[type].findOne({ slug, ...publicFilter() }).select("-revisions").lean();
  return plain(doc);
}

export async function listPublished(type, { category, limit = 100 } = {}) {
  await connectDatabase();
  const filter = { ...publicFilter() };
  if (category) filter.categories = category;
  const docs = await MODELS[type]
    .find(filter)
    .select("-content -revisions")
    .sort({ publishAt: -1, createdAt: -1 })
    .limit(limit)
    .lean();
  return plain(docs);
}

export async function listCategories(type) {
  await connectDatabase();
  return plain(await Category.find({ type }).sort({ name: 1 }).lean());
}

export async function getCategory(type, slug) {
  await connectDatabase();
  return plain(await Category.findOne({ type, slug }).lean());
}

export const stripHtml = (html = "") => String(html).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

export const excerptOf = (doc, length = 150) => {
  if (doc.excerpt) return doc.excerpt;
  const text = stripHtml(doc.content || "");
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
};
