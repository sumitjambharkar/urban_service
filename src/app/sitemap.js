import connectDatabase from "@/libs/database";
import Blog from "@/model/Blog";
import Service from "@/model/Service";
import Page from "@/model/Page";
import Category from "@/model/Category";
import ServiceTile from "@/model/ServiceTile";
import ServicePackage from "@/model/ServicePackage";
import { publicFilter } from "@/model/contentFields";
import { getSettings, absoluteUrl } from "@/libs/settings";

export const revalidate = 3600;

const staticRoutes = [
  { path: "", key: "home", priority: 1, changeFrequency: "weekly" },
  { path: "/about", key: "about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/services", key: "services", priority: 0.9, changeFrequency: "monthly" },
  { path: "/service", key: "service", priority: 0.7, changeFrequency: "weekly" },
  { path: "/blog", key: "blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/gallery", key: "gallery", priority: 0.6, changeFrequency: "monthly" },
  { path: "/contact", key: "contact", priority: 0.6, changeFrequency: "yearly" },
];

export default async function sitemap() {
  const settings = await getSettings();
  const url = (p) => absoluteUrl(settings, p) || p;
  if (settings.seo.siteIndexable === false) return [];

  try {
    await connectDatabase();
    const live = { ...publicFilter(), noindex: { $ne: true } };
    const pick = "slug updatedAt";

    const [blogs, services, pages, cats, tiles, packages] = await Promise.all([
      settings.seo.sitemapPosts ? Blog.find(live).select(pick).lean() : [],
      settings.seo.sitemapServices ? Service.find(live).select(pick).lean() : [],
      settings.seo.sitemapPages ? Page.find(live).select(pick).lean() : [],
      Category.find().select("slug type updatedAt").lean(),
      ServiceTile.find({ status: { $ne: "inactive" } }).select("href updatedAt").lean(),
      ServicePackage.find({ status: { $ne: "inactive" } }).select("serviceTileId slug updatedAt").lean(),
    ]);

    const when = (d) => (d?.updatedAt ? new Date(d.updatedAt) : new Date());

    const staticEntries = staticRoutes
      .filter((r) => !settings.seo.pages?.[r.key]?.noindex)
      .map(({ path, priority, changeFrequency }) => ({ url: url(path) || url("/"), lastModified: new Date(), changeFrequency, priority }));

    const mk = (docs, base, priority) =>
      docs.filter((d) => d.slug).map((d) => ({ url: url(`${base}/${d.slug}`), lastModified: when(d), changeFrequency: "monthly", priority }));

    const catEntries = cats
      .filter((c) => (c.type === "services" ? settings.seo.sitemapServices : settings.seo.sitemapPosts))
      .map((c) => ({ url: url(`${c.type === "services" ? "/service" : "/blog"}/category/${c.slug}`), lastModified: when(c), changeFrequency: "weekly", priority: 0.4 }));

    const tilesById = new Map(tiles.map((t) => [t._id.toString(), t]));
    const tileEntries = tiles
      .filter((t) => t.href)
      .map((t) => ({ url: url(`/${t.href}`), lastModified: when(t), changeFrequency: "monthly", priority: 0.8 }));
    const packageEntries = packages
      .filter((p) => p.slug && tilesById.has(p.serviceTileId.toString()))
      .map((p) => ({ url: url(`/${tilesById.get(p.serviceTileId.toString()).href}/${p.slug}`), lastModified: when(p), changeFrequency: "monthly", priority: 0.7 }));

    return [
      ...staticEntries,
      ...mk(pages, "", 0.7),
      ...mk(blogs, "/blog", 0.6),
      ...mk(services, "/service", 0.6),
      ...catEntries,
      ...tileEntries,
      ...packageEntries,
    ];
  } catch (error) {
    console.error("Error generating sitemap:", error);
    return [{ url: url("/"), lastModified: new Date() }];
  }
}
