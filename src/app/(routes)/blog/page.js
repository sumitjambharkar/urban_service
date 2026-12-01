import { PostGrid } from "@/app/components/ContentView";
import { listPublished, listCategories } from "@/libs/content";
import { staticPageMetadata } from "@/libs/seoMeta";

export const revalidate = 60;

export async function generateMetadata() {
  return staticPageMetadata("blog", "/blog");
}

export default async function Page() {
  const [posts, categories] = await Promise.all([listPublished("posts"), listCategories("posts")]);
  return <PostGrid title="Blogs" posts={posts} base="/blog" categories={categories} />;
}
