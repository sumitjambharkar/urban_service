import { notFound } from "next/navigation";
import { PostGrid } from "@/app/components/ContentView";
import { listPublished, listCategories, getCategory } from "@/libs/content";
import { getSettings, absoluteUrl } from "@/libs/settings";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const [cat, settings] = await Promise.all([getCategory("services", params.slug), getSettings()]);
  if (!cat) return {};
  return {
    title: { absolute: cat.seoTitle || `${cat.name} | ${settings.general.siteName}` },
    description: cat.seoDescription || cat.description || undefined,
    alternates: { canonical: absoluteUrl(settings, `/service/category/${cat.slug}`) },
  };
}

export default async function Page({ params }) {
  const cat = await getCategory("services", params.slug);
  if (!cat) notFound();
  const [posts, categories] = await Promise.all([listPublished("services", { category: cat.slug }), listCategories("services")]);
  return <PostGrid title={cat.name} intro={cat.description} posts={posts} base="/service" categories={categories} activeCategory={cat.slug} />;
}
