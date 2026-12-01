import { notFound } from "next/navigation";
import { Article } from "@/app/components/ContentView";
import { getPublishedBySlug, listCategories } from "@/libs/content";
import { contentMetadata, articleJsonLd } from "@/libs/seoMeta";
import { getSettings } from "@/libs/settings";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const doc = await getPublishedBySlug("services", params.slug);
  if (!doc) return {};
  return contentMetadata(doc, `/service/${doc.slug}`);
}

export default async function Page({ params }) {
  const doc = await getPublishedBySlug("services", params.slug);
  if (!doc) notFound();
  const [settings, all] = await Promise.all([getSettings(), listCategories("services")]);
  const categories = all.filter((c) => (doc.categories || []).includes(c.slug));
  return <Article doc={doc} categories={categories} base="/service" jsonLd={articleJsonLd(settings, doc, `/service/${doc.slug}`)} />;
}
