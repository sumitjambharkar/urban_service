import { getGalleryImages } from "@/libs/gallery"
import SectionTitle from "@/app/components/SectionTitle"
import { galleryGridClass, galleryImageCardClass, galleryImageClass, galleryEmptyClass } from "@/app/uiClasses"

import { staticPageMetadata } from "@/libs/seoMeta"

export async function generateMetadata() {
  return staticPageMetadata("gallery", "/gallery")
}

export const revalidate = 60

const page = async () => {
  const images = await getGalleryImages()

  return (
    <div>
      <SectionTitle>Our Gallery</SectionTitle>
      <section className={galleryGridClass}>
        {images.length === 0 && (
          <p className={galleryEmptyClass}>Gallery photos coming soon.</p>
        )}
        {images.map((img) => (
          <div className={galleryImageCardClass} key={img._id}>
            <img src={img.image} alt={img.alt || "Chandelite work"} loading="lazy" className={galleryImageClass} />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-deep/50 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          </div>
        ))}
      </section>
    </div>
  );
};

export default page;
