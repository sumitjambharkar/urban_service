import { getGalleryImages } from "@/libs/gallery"
import SectionTitle, { SECTION_BG } from "./SectionTitle"
import { getSettings } from "@/libs/settings"
import {
  galleryGridClass,
  galleryImageCardClass,
  galleryImageClass,
  galleryEmptyClass,
} from "../uiClasses"

const Gallery = async ({ title = "Our Gallery", count = 8 }) => {
  const images = await getGalleryImages({ limit: count })
  const { appearance } = await getSettings()
  const opt = appearance.sections.gallery

  return (
    <div className={SECTION_BG[opt.bg] || SECTION_BG.white}>
      <SectionTitle align={opt.align}>{title}</SectionTitle>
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
  )
}

export default Gallery
