import Blog from "@/model/Blog";
import Service from "@/model/Service";
import Page from "@/model/Page";

// type key -> config. Used by the admin API.
export const CONTENT_TYPES = {
  posts: { label: "Posts", singular: "Post", model: () => Blog, base: "/blog", categories: true },
  services: { label: "Service Posts", singular: "Service Post", model: () => Service, base: "/service", categories: true },
  pages: { label: "Pages", singular: "Page", model: () => Page, base: "", categories: false },
};

// Top-level slugs already used by real routes; a CMS page can't use them.
export const RESERVED_PAGE_SLUGS = [
  "admin", "api", "login", "about", "contact", "blog", "service", "services", "gallery",
  "sitemap.xml", "robots.txt", "_next", "icon.svg", "favicon.ico",
];
