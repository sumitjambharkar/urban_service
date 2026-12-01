import Slider from "./components/Slider";
import About from "./components/About";
import Service from "./components/Service";
import Contact from "./components/Contact";
import Gallery from "./components/Gallery";
import { getSettings } from "@/libs/settings";
import { staticPageMetadata } from "@/libs/seoMeta";

export const revalidate = 60;

export async function generateMetadata() {
  return staticPageMetadata("home", "/");
}

export default async function Home() {
  const { home, general } = await getSettings();
  const sections = {
    hero: <Slider key="hero" hero={home.hero} />,
    services: <Service key="services" title={home.servicesTitle} />,
    about: <About key="about" about={home.about} />,
    gallery: <Gallery key="gallery" title={home.galleryTitle} count={home.galleryCount} />,
    contact: <Contact key="contact" contact={home.contact} general={general} />,
  };
  const order = home.sectionOrder.filter((k) => sections[k] && !home.hidden.includes(k));
  return <>{order.map((key) => sections[key])}</>;
}
