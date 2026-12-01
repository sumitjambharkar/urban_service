import Link from "next/link"
import { notFound } from "next/navigation"
import { getServiceTileByHref, getServiceTiles } from "@/libs/serviceTiles"
import { getServicePackages } from "@/libs/servicePackages"
import { getPublishedBySlug } from "@/libs/content"
import { contentMetadata } from "@/libs/seoMeta"
import { Article } from "@/app/components/ContentView"
import {
  sectionTitleClass,
  blogSectionClass,
  blogRowClass,
  postImageCardClass,
  postImageHeaderClass,
  postImageClass,
  postBodyClass,
  postBodyLinkClass,
  galleryEmptyClass,
  priceBadgeClass,
  blogActionsClass,
  blogActionLinkClass,
  sectionIntroClass,
} from "@/app/uiClasses"

export const revalidate = 60

export async function generateStaticParams() {
  const tiles = await getServiceTiles()
  return tiles.map((tile) => ({ categorySlug: tile.href }))
}

export async function generateMetadata({ params }) {
  const tile = await getServiceTileByHref(params.categorySlug)
  if (!tile) {
    const page = await getPublishedBySlug("pages", params.categorySlug)
    return page ? contentMetadata(page, `/${page.slug}`) : {}
  }

  return {
    title: tile.seo?.metaTitle || `${tile.title} | Chandelite`,
    description: tile.seo?.metaDescription || tile.description,
  }
}

const CategoryPage = async ({ params }) => {
  const tile = await getServiceTileByHref(params.categorySlug)
  if (!tile) {
    // Not a service category: try a CMS page at /<slug>
    const page = await getPublishedBySlug("pages", params.categorySlug)
    if (!page) notFound()
    return <Article doc={page} base="" showMeta={false} fullWidth={page.template === "full-width"} />
  }

  const packages = await getServicePackages(tile._id)

  return (
    <div className={blogSectionClass}>
      <h1 className={sectionTitleClass}>{tile.title}</h1>
      <p className={sectionIntroClass}>{tile.description}</p>

      {packages.length === 0 ? (
        <p className={galleryEmptyClass}>Packages coming soon.</p>
      ) : (
        <div className={blogRowClass}>
          {packages.map((pkg) => (
            <Link key={pkg._id} href={`/${tile.href}/${pkg.slug}`} className={`${postImageCardClass} no-underline`}>
              <div className={postImageHeaderClass}>
                <img src={pkg.image} alt={pkg.title} className={postImageClass} />
                {pkg.price && <span className={priceBadgeClass}>{pkg.price}</span>}
              </div>
              <div className={postBodyClass}>
                <p className={postBodyLinkClass}>{pkg.title}</p>
                {pkg.description && <p className="line-clamp-2">{pkg.description}</p>}
              </div>
              <div className={blogActionsClass}>
                <span className={blogActionLinkClass}>View details <span aria-hidden>→</span></span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default CategoryPage
