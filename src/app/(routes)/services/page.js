import Service from "@/app/components/Service";
import { getSettings } from "@/libs/settings";
import { staticPageMetadata } from "@/libs/seoMeta";

export const revalidate = 60;

export async function generateMetadata() {
  return staticPageMetadata("services", "/services");
}

export default async function Page() {
  const { home } = await getSettings();
  return <Service title={home.servicesTitle} />;
}
