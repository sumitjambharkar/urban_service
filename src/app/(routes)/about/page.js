import About from "@/app/components/About";
import { getSettings } from "@/libs/settings";
import { staticPageMetadata } from "@/libs/seoMeta";

export const revalidate = 60;

export async function generateMetadata() {
  return staticPageMetadata("about", "/about");
}

export default async function Page() {
  const { home } = await getSettings();
  return <About about={home.about} />;
}
