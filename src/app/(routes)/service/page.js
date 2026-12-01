import { PostGrid } from "@/app/components/ContentView";
import { listPublished, listCategories } from "@/libs/content";
import { staticPageMetadata } from "@/libs/seoMeta";

export const revalidate = 60;

export async function generateMetadata() {
  return staticPageMetadata("service", "/service");
}

export default async function Page() {
  const [posts, categories] = await Promise.all([listPublished("services"), listCategories("services")]);
  return <PostGrid title="Service" posts={posts} base="/service" categories={categories} />;
}
