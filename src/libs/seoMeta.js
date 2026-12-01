import { absoluteUrl, getSettings } from "@/libs/settings";
import { excerptOf } from "@/libs/content";

const robotsFor = (settings, { noindex, nofollow } = {}) => {
  const siteOff = settings.seo.siteIndexable === false;
  return {
    index: !(siteOff || noindex),
    follow: !(siteOff || nofollow),
  };
};

// Metadata for a content document (post / service post / page).
export async function contentMetadata(doc, path) {
  const settings = await getSettings();
  const title = doc.seoTitle || doc.name;
  const description = doc.seoDescription || excerptOf(doc, 160) || settings.seo.defaultDescription;
  const image = absoluteUrl(settings, doc.ogImage || doc.image || settings.seo.ogImage);
  const canonical = doc.canonical || absoluteUrl(settings, path);
  const isArticle = path.startsWith("/blog") || path.startsWith("/service");

  return {
    title: { absolute: title },
    description,
    keywords: doc.focusKeyword ? [doc.focusKeyword, ...(doc.tags || [])] : doc.tags?.length ? doc.tags : undefined,
    alternates: { canonical },
    robots: robotsFor(settings, doc),
    openGraph: {
      title: doc.ogTitle || title,
      description: doc.ogDescription || description,
      url: canonical,
      siteName: settings.general.siteName,
      type: isArticle ? "article" : "website",
      images: image ? [{ url: image, alt: doc.imageAlt || doc.name }] : undefined,
      ...(isArticle && {
        publishedTime: (doc.publishAt || doc.createdAt) && new Date(doc.publishAt || doc.createdAt).toISOString(),
        modifiedTime: doc.updatedAt && new Date(doc.updatedAt).toISOString(),
      }),
    },
    twitter: {
      card: "summary_large_image",
      title: doc.ogTitle || title,
      description: doc.ogDescription || description,
      images: image ? [image] : undefined,
      site: settings.seo.twitterHandle || undefined,
    },
  };
}

// Metadata for built-in pages (home, about, blog...) from SEO settings.
export async function staticPageMetadata(key, path) {
  const settings = await getSettings();
  const page = settings.seo.pages?.[key] || {};
  const title = page.title || settings.seo.defaultTitle;
  const description = page.description || settings.seo.defaultDescription;
  const image = absoluteUrl(settings, page.ogImage || settings.seo.ogImage);
  const url = absoluteUrl(settings, path);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: robotsFor(settings, page),
    openGraph: {
      title,
      description,
      url,
      siteName: settings.general.siteName,
      type: "website",
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  };
}

// JSON-LD for an article-like document.
export function articleJsonLd(settings, doc, path) {
  const url = absoluteUrl(settings, path);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: doc.seoTitle || doc.name,
    description: doc.seoDescription || excerptOf(doc, 160),
    image: doc.ogImage || doc.image ? [absoluteUrl(settings, doc.ogImage || doc.image)] : undefined,
    datePublished: new Date(doc.publishAt || doc.createdAt).toISOString(),
    dateModified: new Date(doc.updatedAt || doc.createdAt).toISOString(),
    author: { "@type": "Person", name: doc.author || settings.general.siteName },
    publisher: { "@type": "Organization", name: settings.general.siteName },
    mainEntityOfPage: url,
  };
}
