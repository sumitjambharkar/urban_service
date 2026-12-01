// Client-safe description of the content types (mirrors libs/contentTypes.js).
export const CONTENT_CONFIG = {
  posts: { label: "Posts", singular: "Post", base: "/blog", categories: true },
  services: { label: "Service Posts", singular: "Service Post", base: "/service", categories: true },
  pages: { label: "Pages", singular: "Page", base: "", categories: false },
};
