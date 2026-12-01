import { notFound } from "next/navigation";
import { PostGrid } from "@/app/components/ContentView";
import { listPublished, listCategories, getCategory } from "@/libs/content";
import { getSettings, absoluteUrl } from "@/libs/settings";

export const revalidate = 60;

export async function generateMetadata({ params }) {
  const [cat, settings] = await Promise.all([getCategory("posts", params.slug), getSettings()]);
  if (!cat) return {};
  return {
    title: { absolute: cat.seoTitle || `${cat.name} | ${settings.general.siteName}` },
    description: cat.seoDescription || cat.description || undefined,
    alternates: { canonical: absoluteUrl(settings, `/blog/category/${cat.slug}`) },
  };
}

export default async function Page({ params }) {
  const cat = await getCategory("posts", params.slug);
  if (!cat) notFound();
  const [posts, categories] = await Promise.all([listPublished("posts", { category: cat.slug }), listCategories("posts")]);
  return <PostGrid title={cat.name} intro={cat.description} posts={posts} base="/blog" categories={categories} activeCategory={cat.slug} />;
}
