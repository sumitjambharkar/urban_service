import { notFound } from "next/navigation";
import { Article } from "@/app/components/ContentView";
import { getPublishedBySlug, listCategories } from "@/libs/content";
import { contentMetadata, articleJsonLd } from "@/libs/seoMeta";
import { getSettings } from "@/libs/settings";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const doc = await getPublishedBySlug("posts", params.slug);
  if (!doc) return {};
  return contentMetadata(doc, `/blog/${doc.slug}`);
}

export default async function Page({ params }) {
  const doc = await getPublishedBySlug("posts", params.slug);
  if (!doc) notFound();
  const [settings, all] = await Promise.all([getSettings(), listCategories("posts")]);
  const categories = all.filter((c) => (doc.categories || []).includes(c.slug));
  return <Article doc={doc} categories={categories} base="/blog" jsonLd={articleJsonLd(settings, doc, `/blog/${doc.slug}`)} />;
}
