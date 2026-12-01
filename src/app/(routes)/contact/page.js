import Contact from "@/app/components/Contact";
import { getSettings } from "@/libs/settings";
import { staticPageMetadata } from "@/libs/seoMeta";

export const revalidate = 60;

export async function generateMetadata() {
  return staticPageMetadata("contact", "/contact");
}

export default async function Page() {
  const { home, general } = await getSettings();
  return <Contact contact={home.contact} general={general} />;
}
